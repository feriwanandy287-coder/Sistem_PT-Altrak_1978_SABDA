"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiClient, clearCachedCsrfToken } from "@/lib/api-client";
import {
  ShieldCheck,
  Lock,
  Hourglass,
  User,
  CheckCircle2,
  EyeOff,
  Eye,
  ArrowRight,
  Headset,
} from "lucide-react";

interface LoginFormProps {
  onSuccessStart: () => void;
}

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 900; // seconds (15 minutes to match backend lockout window)

export default function LoginForm({ onSuccessStart }: LoginFormProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [lockoutTimer, setLockoutTimer] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);

  const [usernameTouched, setUsernameTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      usernameRef.current?.focus();
    }, 600);

    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get("session_expired")) {
      setErrorMsg("Sesi anda telah berakhir. Silahkan login kembali untuk keamanan.");
    }

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLockedOut) {
      interval = setInterval(() => {
        setLockoutTimer((prev) => {
          if (prev <= 1) {
            setIsLockedOut(false);
            setFailedAttempts(0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isLockedOut]);

  const formatLockoutTimer = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs.toString().padStart(2, "0")}s`;
  };

  const isFormValid = username.length >= 3 && password.length >= 4;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isLockedOut) return;
    if (!isFormValid) {
      setUsernameTouched(true);
      setPasswordTouched(true);
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const res = await apiClient("/api/login", {
        method: "POST",
        body: JSON.stringify({
          username,
          password,
          remember_me: remember,
        }),
      });

      const contentType = res.headers.get("content-type");
      let data: any = {};

      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const errorText = await res.text();
        throw new Error(errorText || `Server Error (${res.status})`);
      }

      if (!res.ok) {
        throw new Error(data.message || "Gagal melakukan login");
      }

      clearCachedCsrfToken();
      onSuccessStart();
      setFailedAttempts(0);
      setTimeout(() => {
        router.push("/");
      }, 100);
    } catch (err: any) {
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);

      if (newAttempts >= MAX_ATTEMPTS) {
        setIsLockedOut(true);
        setLockoutTimer(LOCKOUT_DURATION);
        setErrorMsg(`Terlalu banyak percobaan gagal. Coba lagi dalam ${LOCKOUT_DURATION} detik.`);
      } else {
        setErrorMsg(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4 text-left">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-[10px] uppercase tracking-[0.35em] text-indigo-200">
          <ShieldCheck size={12} className="text-indigo-300" />
          <span>SECURE ACCESS TERMINAL</span>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-black tracking-tight text-white">Masuk Sistem</h3>
          <p className="max-w-[34rem] text-[11px] leading-relaxed text-slate-400">
            Silahkan masukkan kredensial anda untuk melanjutkan.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-3 text-white shadow-lg shadow-rose-500/10">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
              <Lock size={15} />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-rose-400">Akses Ditolak</p>
              <p className="mt-0.5 text-xs font-semibold leading-snug">{errorMsg}</p>
            </div>
          </div>
        </div>
      )}

      {isLockedOut && (
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3 text-white shadow-lg shadow-amber-500/10">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <Hourglass size={15} />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-amber-300">Akun Terkunci</p>
              <p className="mt-0.5 text-xs font-semibold">Coba lagi dalam <span className="text-amber-300 font-black">{formatLockoutTimer(lockoutTimer)}</span></p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleLogin} method="POST" className="space-y-3.5">
        <div className="space-y-1.5">
          <label htmlFor="username-field" className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-400">
            Username
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
              <User size={16} />
            </div>
            <input
              ref={usernameRef}
              type="text"
              id="username-field"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onBlur={() => setUsernameTouched(true)}
              className="w-full rounded-xl border border-slate-700/50 bg-transparent py-2.5 pl-10 pr-4 text-xs font-semibold text-white outline-none transition-all duration-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
              placeholder="Username"
              autoComplete="username"
              required
              disabled={isLockedOut}
            />
            {username.length >= 3 && (
              <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-emerald-400">
                <CheckCircle2 size={14} />
              </div>
            )}
          </div>
          {usernameTouched && username.length < 3 && (
            <p className="text-[10px] text-rose-400">Username minimal 3 karakter.</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password-field" className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-400">
              Password
            </label>
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
              <Lock size={16} />
            </div>
            <input
              ref={passwordRef}
              type={showPassword ? "text" : "password"}
              id="password-field"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setPasswordTouched(true)}
              className="w-full rounded-xl border border-slate-700/50 bg-transparent py-2.5 pl-10 pr-10 text-xs font-semibold text-white outline-none transition-all duration-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
              placeholder="••••••••"
              autoComplete="current-password"
              required
              disabled={isLockedOut}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-white transition-colors"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {passwordTouched && password.length < 4 && (
            <p className="text-[10px] text-rose-400">Password minimal 4 karakter.</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 py-0.5">
          <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-300">
            <div className="relative">
              <input
                type="checkbox"
                id="remember-session"
                name="remember_session"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="sr-only peer"
              />
              <div className="h-4 w-4 rounded border border-slate-700 bg-slate-950 transition-all duration-300 peer-checked:border-indigo-500 peer-checked:bg-indigo-600"></div>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-white scale-0 peer-checked:scale-100 transition-transform duration-300">
                <CheckCircle2 size={10} />
              </div>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.35em] text-slate-400">INGAT SESI SAYA</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isLoading || isLockedOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-[10px] font-black uppercase tracking-[0.4em] text-white transition-all duration-300 hover:shadow-[0_0_30px_rgba(99,102,241,0.35)] hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 disabled:hover:shadow-none"
        >
          {isLoading ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <>
              <span>OTORISASI AKSES</span>
              <ArrowRight size={15} />
            </>
          )}
        </button>
      </form>

      <div className="flex justify-center pt-0.5">
        <p className="text-[9px] font-black uppercase tracking-[0.4em] text-slate-500 opacity-50">Protected Enterprise Terminal</p>
      </div>
    </div>
  );
}
