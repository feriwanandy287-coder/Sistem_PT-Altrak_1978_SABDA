"use client";

import { useState } from "react";
import { Server } from "lucide-react";
import LoginForm from "@/features/login/components/LoginForm";

export default function LoginPage() {
  const [isSuccess, setIsSuccess] = useState(false);

  return (
    <div className={`min-h-screen flex items-center justify-center relative overflow-hidden bg-[#020617] px-4 py-6 sm:px-6 lg:px-8 ${isSuccess ? "opacity-0 scale-105" : "opacity-100 scale-100"}`}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.22),transparent_18%),radial-gradient(circle_at_bottom_right,rgba(139,92,246,0.14),transparent_20%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:36px_36px] opacity-70" />

      <div className="relative z-10 w-full max-w-[940px] overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/60 shadow-[0_40px_140px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
        <div className="md:grid md:grid-cols-[1fr_0.95fr]">
          <div className="hidden md:flex flex-col justify-between gap-4 border-r border-white/10 bg-[radial-gradient(circle_at_20%_15%,rgba(99,102,241,0.2),transparent_35%),linear-gradient(180deg,#020617_0%,#0f172a_100%)] p-8 relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_35%_25%,rgba(79,70,229,0.18),transparent_25%),radial-gradient(circle_at_80%_80%,rgba(139,92,246,0.12),transparent_20%)]" />
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/70 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.35em] text-slate-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>Server Online</span>
              </div>
              <div className="w-14 h-14 rounded-2xl border border-white/10 bg-white p-2.5 shadow-[0_0_30px_rgba(255,255,255,0.08)]">
                <img
                  src="/assets/img/altrak-logo.png"
                  alt="Altrak"
                  className="object-contain w-full h-full"
                />
              </div>
              <div className="space-y-2">
                <h1 className="text-3xl font-black leading-tight tracking-tight text-white flex flex-col">
                  <span>System</span>
                  <span className="text-indigo-400">Administrasi</span>
                </h1>
                <p className="text-sm font-bold tracking-wide text-slate-200">PT. Altrak 1978</p>
                <p className="max-w-[280px] text-xs leading-relaxed text-slate-400">
                  Enterprise resource planning and operational administration terminal.
                </p>
              </div>
            </div>
            <div className="relative z-10 flex flex-col gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Server size={12} className="text-indigo-400" />
                <p className="font-semibold text-slate-200">Region:</p>
                <span className="text-white">Banjarmasin</span>
              </div>
            </div>
          </div>

          <div className="flex min-h-[420px] items-center justify-center p-4 sm:p-6">
            <div className="w-full max-w-[390px] rounded-[1.5rem] border border-white/10 bg-slate-950/90 p-6 shadow-[0_40px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl">
              <LoginForm onSuccessStart={() => setIsSuccess(true)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
