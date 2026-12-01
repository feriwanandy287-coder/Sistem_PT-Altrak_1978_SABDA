package middleware

import (
	"io"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"github.com/gofiber/fiber/v2"
)

func TestConcurrencyLimiterAllowsRequestUnderLimit(t *testing.T) {
	cfg := ConcurrencyLimiterConfig{
		MaxConcurrent: 2,
		WaitTimeout:   500 * time.Millisecond,
		QueueSize:     5,
	}
	cl := NewConcurrencyLimiter(cfg)

	app := fiber.New()
	app.Get("/ok", cl.Middleware(), func(c *fiber.Ctx) error {
		return c.Status(http.StatusOK).JSON(fiber.Map{"result": "ok"})
	})

	req := httptest.NewRequest(http.MethodGet, "/ok", nil)
	resp, err := app.Test(req)
	if err != nil {
		t.Fatalf("request failed: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected status %d, got %d", http.StatusOK, resp.StatusCode)
	}

	body, _ := io.ReadAll(resp.Body)
	if len(body) == 0 {
		t.Fatalf("expected response body, got empty")
	}
}

func TestConcurrencyLimiterRejectsWhenQueueFull(t *testing.T) {
	cfg := ConcurrencyLimiterConfig{
		MaxConcurrent: 1,
		WaitTimeout:   500 * time.Millisecond,
		QueueSize:     1,
	}
	cl := NewConcurrencyLimiter(cfg)

	app := fiber.New()
	block := make(chan struct{})
	started := make(chan struct{})
	var startOnce sync.Once
	app.Post("/test", cl.Middleware(), func(c *fiber.Ctx) error {
		startOnce.Do(func() { close(started) })
		<-block
		return c.Status(http.StatusOK).SendString("done")
	})

	firstReq := httptest.NewRequest(http.MethodPost, "/test", nil)
	var wg sync.WaitGroup
	wg.Add(1)
	go func() {
		defer wg.Done()
		resp, err := app.Test(firstReq)
		if err != nil {
			t.Errorf("first request failed: %v", err)
			return
		}
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			t.Errorf("expected first request status %d, got %d", http.StatusOK, resp.StatusCode)
		}
	}()

	select {
	case <-started:
	case <-time.After(200 * time.Millisecond):
		t.Fatal("first request did not start in time")
	}

	secondReq := httptest.NewRequest(http.MethodPost, "/test", nil)
	wg.Add(1)
	go func() {
		defer wg.Done()
		resp, err := app.Test(secondReq)
		if err != nil {
			t.Errorf("second request failed: %v", err)
			return
		}
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			t.Errorf("expected second request status %d, got %d", http.StatusOK, resp.StatusCode)
		}
	}()

	// Give the second request time to enter the queue.
	time.Sleep(50 * time.Millisecond)

	thirdReq := httptest.NewRequest(http.MethodPost, "/test", nil)
	resp, err := app.Test(thirdReq)
	if err != nil {
		t.Fatalf("third request failed: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusServiceUnavailable {
		t.Fatalf("expected third request status %d, got %d", http.StatusServiceUnavailable, resp.StatusCode)
	}

	close(block)
	wg.Wait()
}
