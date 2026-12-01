/**
 * api-client.ts
 * Wrapper terpusat untuk semua request ke backend API.
 *
 * Fitur:
 *  - CSRF token auto-fetch & rotation
 *  - Retry otomatis satu kali jika CSRF expired/invalid (403)
 *  - Redirect ke login jika sesi expired (401)
 *  - Logging detail untuk kemudahan debugging
 *  - Penanganan error 500 yang lebih informatif (tidak crash app)
 */

let cachedCsrfToken: string | null = null;
let csrfRefreshPromise: Promise<string | null> | null = null;
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.trim() || "";

function resolveApiUrl(url: string): string {
  const isApiPath = /^\/api(\/|$)/i.test(url);

  // In development we prefer relative API paths so Next.js dev server proxy can
  // preserve same-site cookies for auth and CSRF.
  const useRelativePath =
    isApiPath && process.env.NODE_ENV !== "production" && typeof window !== "undefined";
  if (useRelativePath) {
    return url;
  }

  if (isApiPath && !API_BASE_URL) {
    throw new Error(
      'NEXT_PUBLIC_API_URL tidak diset. Tidak dapat mengirim API request ke backend. ' +
      'Pastikan NEXT_PUBLIC_API_URL tersedia saat build dan deploy aplikasi statis.'
    );
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  try {
    return new URL(url, API_BASE_URL).toString();
  } catch {
    return url;
  }
}

export function isUnauthorizedApiError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const candidate = error as {
    name?: string;
    message?: string;
    status?: number;
    code?: string;
  };

  return (
    candidate.status === 401 ||
    candidate.code === "UNAUTHORIZED" ||
    candidate.name === "UnauthorizedError" ||
    candidate.message === "Unauthorized" ||
    candidate.message?.includes("Unauthorized (401)") === true
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Mengambil CSRF token baru dari server dan menyimpannya di cache.
 */
async function fetchNewCsrfToken(): Promise<string | null> {
  if (csrfRefreshPromise) {
    return csrfRefreshPromise;
  }

  csrfRefreshPromise = (async () => {
    try {
      const res = await fetch(resolveApiUrl("/api/csrf-token"), {
        method: "GET",
        credentials: "include",
      });

      if (res.ok) {
        const newToken = res.headers.get("X-CSRF-Token");
        if (newToken) {
          cachedCsrfToken = newToken;
          return cachedCsrfToken;
        }
        const data = await res.json().catch(() => ({}));
        cachedCsrfToken = data.token ?? data.data?.token ?? null;
        return cachedCsrfToken;
      }

      console.warn("[api-client] Gagal mengambil CSRF token:", res.status);
    } catch (err) {
      console.error("[api-client] CSRF Synchronization Failed:", err);
    } finally {
      csrfRefreshPromise = null;
    }
    return null;
  })();

  return csrfRefreshPromise;
}

/**
 * Memeriksa apakah response adalah error CSRF (403 + pesan CSRF).
 */
async function isCsrfError(response: Response): Promise<boolean> {
  try {
    const cloned = response.clone();
    const data = await cloned.json();
    const msg: string = data?.message ?? "";
    return msg.toLowerCase().includes("csrf");
  } catch {
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// apiClient — Fungsi utama
// ─────────────────────────────────────────────────────────────────────────────

export async function apiClient(
  url: string,
  options: RequestInit = {},
  _isRetry = false
): Promise<Response> {

  const method = (options.method ?? "GET").toUpperCase();
  const isStateChanging = ["POST", "PUT", "DELETE", "PATCH"].includes(method);

  // Pastikan CSRF token tersedia sebelum request state-changing
  if (isStateChanging && !cachedCsrfToken) {
    await fetchNewCsrfToken();
  }

  // Bangun headers akhir
  const baseHeaders: Record<string, string> = {
    Accept: "application/json",
  };

  // Tambahkan Content-Type jika mengirim data
  if (isStateChanging && !(options.body instanceof FormData)) {
    baseHeaders["Content-Type"] = "application/json";
  }

  // Sisipkan CSRF token jika tersedia
  if (isStateChanging && cachedCsrfToken) {
    baseHeaders["X-CSRF-Token"] = cachedCsrfToken;
  }

  // Jangan timpa Content-Type jika caller sudah set (mis. FormData upload)
  const callerHeaders = options.headers as Record<string, string> | undefined;
  const mergedHeaders: Record<string, string> = {
    ...baseHeaders,
    ...(callerHeaders ?? {}),
  };

  const finalOptions: RequestInit = {
    credentials: "include",
    ...options,
    headers: mergedHeaders,
  };

  let response: Response;

  try {
    response = await fetch(resolveApiUrl(url), finalOptions);
  } catch (networkError: any) {
    // Network error murni (server mati, CORS, dsb.)
    console.error("[api-client] Network error:", {
      url,
      method,
      error: networkError?.message ?? networkError,
    });
    return Promise.reject(networkError);
  }

  // ── Rotasi CSRF token dari header respons ──────────────────────────────────
  const newToken = response.headers.get("X-CSRF-Token");
  if (newToken) {
    cachedCsrfToken = newToken;
  }

  // ── 401 Unauthorized: sesi habis → redirect ke login ──────────────────────
  if (response.status === 401) {
    let serverMessage = "Unauthorized";

    try {
      const cloned = response.clone();
      const contentType = response.headers.get("content-type");

      if (contentType && contentType.includes("application/json")) {
        const data = await cloned.json().catch(() => ({}));
        serverMessage = data?.message ?? data?.error ?? serverMessage;
      } else {
        const text = await cloned.text().catch(() => "");
        if (text) {
          serverMessage = text.slice(0, 200);
        }
      }
    } catch {
      // Keep the fallback message below.
    }

    const unauthorizedError = new Error(serverMessage) as Error & {
      status?: number;
      code?: string;
    };
    unauthorizedError.name = "UnauthorizedError";
    unauthorizedError.status = 401;
    unauthorizedError.code = "UNAUTHORIZED";

    if (typeof window !== "undefined") {
      if (!url.includes("/api/session")) {
        console.warn("[api-client] 401 Unauthorized detected at:", url);
      }
      window.dispatchEvent(new CustomEvent("unauthorized_api_error"));
    }
    return Promise.reject(unauthorizedError);
  }

  // ── Penanganan Redirect (3xx) yang tertangkap fetch (jarang terjadi jika redirect: follow) ──
  if (response.status >= 300 && response.status < 400) {
    console.warn("[api-client] Unexpected redirect status:", response.status, "for URL:", url);
  }

  // ── 403 CSRF: retry sekali dengan token baru ───────────────────────────────
  if (response.status === 403 && isStateChanging && !_isRetry) {
    const csrfFailed = await isCsrfError(response);
    if (csrfFailed) {
      console.warn("[api-client] CSRF token tidak valid. Mencoba refresh otomatis...");
      const refreshed = await fetchNewCsrfToken();
      if (refreshed) {
        // Rekursif retry SEKALI dengan token baru
        return apiClient(url, options, true);
      }
    }
    // Kembalikan response asli jika bukan CSRF atau refresh gagal
    return response;
  }

  // ── 500 Internal Server Error: log detail ─────────────────────────────────
  if (response.status === 500) {
    const cloned = response.clone();
    let serverMessage = "(tidak ada pesan dari server)";
    let serverCode = "";

    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      try {
        const errBody = await cloned.json();
        serverMessage = errBody?.message ?? serverMessage;
        serverCode = errBody?.code ?? "";
      } catch (e) {
        // Fallback to text if JSON parsing fails
        const text = await cloned.text().catch(() => "");
        if (text) serverMessage = text.slice(0, 200);
      }
    } else {
      const text = await cloned.text().catch(() => "");
      if (text) serverMessage = text.slice(0, 200);
    }

    console.error("[api-client] 500 Internal Server Error:", {
      url,
      method,
      serverMessage,
      serverCode,
    });
    // Tetap return response agar halaman pemanggil bisa menampilkan pesan error
    return response;
  }

  return response;
}

// -----------------------------------------------------------------------------
// Convenience helpers
// -----------------------------------------------------------------------------
export async function logout(): Promise<void> {
  try {
    await apiClient("/api/logout", { method: "POST" });
  } catch (err) {
    console.warn("[api-client] logout failed:", err);
  } finally {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }
}

export function clearCachedCsrfToken(): void {
  cachedCsrfToken = null;
}

