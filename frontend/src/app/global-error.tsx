"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Critical Global Layout Error caught:", error);
  }, [error]);

  return (
    <html lang="id">
      <body style={{ backgroundColor: "#020617", color: "#f8fafc", fontFamily: "sans-serif", display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", maxWidth: "600px", padding: "2rem", backgroundColor: "rgba(30, 41, 59, 0.5)", borderRadius: "1rem", border: "1px solid rgba(255,255,255,0.1)" }}>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem", color: "#f87171" }}>Sistem Mengalami Kegagalan Fatal</h1>
          <p style={{ marginBottom: "1.5rem", color: "#94a3b8" }}>
            Maaf, terjadi kesalahan fundamental pada kerangka aplikasi yang mencegah pemuatan halaman.
          </p>
          <div style={{ backgroundColor: "rgba(0,0,0,0.3)", padding: "1rem", borderRadius: "0.5rem", marginBottom: "2rem", textAlign: "left", overflowX: "auto" }}>
            <code style={{ color: "#fca5a5", fontSize: "0.875rem" }}>{error.message || "Unknown Application Error"}</code>
          </div>
          <button 
            onClick={() => reset()}
            style={{ padding: "0.75rem 1.5rem", backgroundColor: "#6366f1", color: "white", border: "none", borderRadius: "0.5rem", fontWeight: "bold", cursor: "pointer", fontSize: "1rem" }}
          >
            Muat Ulang Aplikasi
          </button>
        </div>
      </body>
    </html>
  );
}
