package utils

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"runtime"
	"strings"
	"time"

	"github.com/chromedp/cdproto/page"
	"github.com/chromedp/chromedp"
	"go.uber.org/zap"
)

func resolveBrowserExecPath() (string, error) {
	var candidates []string
	for _, envName := range []string{"CHROME_PATH", "EDGE_PATH", "CHROMIUM_PATH", "BROWSER_PATH"} {
		if value := strings.TrimSpace(os.Getenv(envName)); value != "" {
			candidates = append(candidates, value)
		}
	}

	for _, binaryName := range []string{"chrome", "chromium", "chromium-browser", "google-chrome", "google-chrome-stable", "msedge"} {
		if path, err := exec.LookPath(binaryName); err == nil {
			return path, nil
		}
	}

	switch runtime.GOOS {
	case "windows":
		candidates = append(candidates,
			`C:\Program Files\Google\Chrome\Application\chrome.exe`,
			`C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`,
			`C:\Program Files\Microsoft\Edge\Application\msedge.exe`,
			`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
		)
	case "darwin":
		candidates = append(candidates,
			"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
			"/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
			"/Applications/Chromium.app/Contents/MacOS/Chromium",
		)
	default:
		candidates = append(candidates,
			"/usr/bin/google-chrome",
			"/usr/bin/google-chrome-stable",
			"/usr/bin/chromium",
			"/usr/bin/chromium-browser",
			"/usr/bin/microsoft-edge",
			"/snap/bin/chromium",
		)
	}

	seen := map[string]struct{}{}
	for _, candidate := range candidates {
		candidate = strings.TrimSpace(candidate)
		if candidate == "" {
			continue
		}
		if _, ok := seen[candidate]; ok {
			continue
		}
		seen[candidate] = struct{}{}
		if info, err := os.Stat(candidate); err == nil && !info.IsDir() {
			return candidate, nil
		}
	}

	return "", fmt.Errorf("browser executable not found; install Chrome/Edge or set CHROME_PATH/EDGE_PATH")
}

// ensureAllocator initializes or reuses the persistent browser allocator.
// Uses lazy initialization: the browser process is only started on the first
// PDF request. If the browser process has crashed or been cancelled, it
// automatically recreates the allocator for the next request.
// pingBrowser memeriksa apakah allocator browser saat ini masih responsif
func (s *PdfGenerator) pingBrowser(allocCtx context.Context) bool {
	ctx, cancel := chromedp.NewContext(allocCtx)
	defer cancel()

	ctx, timeoutCancel := context.WithTimeout(ctx, 2*time.Second)
	defer timeoutCancel()

	err := chromedp.Run(ctx, chromedp.Navigate("about:blank"))
	return err == nil
}

func (s *PdfGenerator) ensureAllocator() (context.Context, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	// Reuse existing allocator if still valid
	if s.allocCtx != nil && s.allocCtx.Err() == nil {
		// Proactive Health Check: pastikan browser responsif
		if s.pingBrowser(s.allocCtx) {
			return s.allocCtx, nil
		}
		Warn("PDF Engine: Browser tidak responsif selama health check, memulai ulang browser...")
	}

	// Clean up previous allocator if it exists but is no longer valid
	if s.allocCancel != nil {
		s.allocCancel()
		s.allocCancel = nil
		s.allocCtx = nil
	}

	// Resolve browser executable path once and cache it
	if s.browserPath == "" {
		path, err := resolveBrowserExecPath()
		if err != nil {
			return nil, err
		}
		s.browserPath = path
	}

	opts := append(chromedp.DefaultExecAllocatorOptions[:],
		chromedp.ExecPath(s.browserPath),
		chromedp.Flag("disable-local-file-access", true),
	)
	s.allocCtx, s.allocCancel = chromedp.NewExecAllocator(context.Background(), opts...)
	return s.allocCtx, nil
}

// resetAllocatorOnError invalidates the persistent allocator when the browser
// process is lost (e.g. OOM kill, crash), so the next request will
// transparently spawn a fresh browser process.
func (s *PdfGenerator) resetAllocatorOnError(err error) {
	if err == nil {
		return
	}
	errMsg := err.Error()
	if strings.Contains(errMsg, "lost connection") ||
		strings.Contains(errMsg, "not started") ||
		strings.Contains(errMsg, "use of closed network connection") {
		s.mu.Lock()
		defer s.mu.Unlock()
		if s.allocCancel != nil {
			s.allocCancel()
		}
		s.allocCtx = nil
		s.allocCancel = nil
	}
}

// renderWithChromedp executes the given chromedp actions inside a temporary
// browser tab and prints the result to PDF. The browser process itself is
// persistent (managed by ensureAllocator) — only a lightweight tab context
// is created and destroyed per request.
func (s *PdfGenerator) renderWithChromedp(opts PdfOptions, actions ...chromedp.Action) ([]byte, error) {
	startTime := time.Now()
	Info("PDF Engine: Request PDF masuk antrean semaphore", zap.Int("limit", cap(s.pool)))
	
	s.pool <- struct{}{}
	defer func() { <-s.pool }()
	
	waitDuration := time.Since(startTime)
	Info("PDF Engine: Request PDF keluar antrean semaphore", zap.Duration("wait_duration", waitDuration))

	if err := s.validateOptions(&opts); err != nil {
		Error("PDF Engine: Opsi PDF tidak valid", zap.Error(err))
		return nil, fmt.Errorf("invalid PDF options: %w", err)
	}

	allocCtx, err := s.ensureAllocator()
	if err != nil {
		Error("PDF Engine: Gagal mendapatkan allocator browser", zap.Error(err))
		return nil, err
	}

	// Create a new browser tab (NOT a new browser process)
	ctx, cancel := chromedp.NewContext(allocCtx)
	defer cancel()

	ctx, timeoutCancel := context.WithTimeout(ctx, time.Duration(opts.Timeout)*time.Second)
	defer timeoutCancel()

	var buf []byte
	actions = append(actions, chromedp.ActionFunc(func(ctx context.Context) error {
		var err error
		printParams := page.PrintToPDF().
			WithPrintBackground(opts.PrintBackground).
			WithPaperWidth(opts.PaperWidth).
			WithPaperHeight(opts.PaperHeight).
			WithMarginTop(opts.MarginTop).
			WithMarginBottom(opts.MarginBottom).
			WithMarginLeft(opts.MarginLeft).
			WithMarginRight(opts.MarginRight).
			WithLandscape(opts.Landscape).
			WithScale(opts.Scale)

		buf, _, err = printParams.Do(ctx)
		return err
	}))

	renderStartTime := time.Now()
	if err := chromedp.Run(ctx, actions...); err != nil {
		// If the browser process crashed, reset allocator so next request recovers
		s.resetAllocatorOnError(err)
		Error("PDF Engine: Gagal melakukan rendering dengan chromedp", zap.Error(err))
		return nil, fmt.Errorf("chromedp error: %w", err)
	}

	Info("PDF Engine: Sukses merender PDF", zap.Duration("render_duration", time.Since(renderStartTime)), zap.Int("bytes_size", len(buf)))
	return buf, nil
}
