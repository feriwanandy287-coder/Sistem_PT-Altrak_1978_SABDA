"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error("Global Error Boundary caught:", error);
  }, [error]);

  return (
    <div className="flex h-full min-h-[60vh] w-full flex-col items-center justify-center p-6 text-center">
      <div className="rounded-2xl border border-red-500/10 bg-red-500/5 p-8 shadow-2xl backdrop-blur-sm max-w-md w-full">
        <div className="mb-6 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10 text-red-500">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          </div>
        </div>
        <h2 className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
          Sistem Menemukan Masalah
        </h2>
        <p className="mb-6 text-sm text-slate-600 dark:text-slate-400">
          Maaf, terjadi kesalahan saat memuat komponen ini. Kami telah mencatat log kesalahan ini secara internal.
        </p>
        <div className="mb-6 rounded-lg bg-slate-900/5 dark:bg-slate-900/50 p-4 text-left">
          <p className="font-mono text-xs text-red-600 dark:text-red-400 break-all">
            {error.message || "Unknown Runtime Error"}
          </p>
        </div>
        <div className="flex justify-center gap-4">
          <Button onClick={() => reset()} variant="primary">
            Coba Lagi
          </Button>
          <Button onClick={() => window.location.href = '/'} variant="outline">
            Ke Beranda
          </Button>
        </div>
      </div>
    </div>
  );
}
