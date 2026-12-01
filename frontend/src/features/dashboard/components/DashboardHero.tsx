"use client";

import React from "react";
import Link from "next/link";
import { Zap, ArrowRight, RefreshCw, ShieldCheck, CalendarDays } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface DashboardHeroProps {
  theme: string;
  isLoading: boolean;
  fetchStats: () => Promise<void>;
}

export function DashboardHero({ theme, isLoading, fetchStats }: DashboardHeroProps) {
  const { t, language } = useLanguage();

  return (
    <div className={`relative group overflow-hidden border rounded-3xl p-6 md:p-8 shadow-xl transition-all duration-500 ${theme === "dark"
        ? "bg-slate-900/60 border-white/5 backdrop-blur-3xl"
        : "bg-white border-slate-100 shadow-blue-900/5"
      }`}>
      <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.15),transparent_70%)]"></div>

      <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-12">
        <div className="flex-1 space-y-6">
          <div className={`inline-flex items-center px-4 py-1.5 rounded-full border backdrop-blur-xl ${theme === "dark" ? "border-white/5 bg-white/5" : "border-blue-100 bg-blue-50/50"
            }`}>
            <Zap size={14} className={`mr-2 animate-pulse ${theme === "dark" ? "text-blue-400 fill-blue-400" : "text-blue-600 fill-blue-600"}`} />
            <span className={`text-[9px] font-black uppercase tracking-[0.4em] ${theme === "dark" ? "text-blue-400" : "text-blue-600"}`}>{t.hero.integratedNode}</span>
          </div>

          <div className="space-y-4 text-center lg:text-left">
            <h1 className={`text-3xl md:text-4xl font-black leading-[1.1] tracking-tighter transition-colors duration-500 ${theme === "dark" ? "text-white" : "text-slate-900"
              }`}>
              {t.hero.titleLine1} <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-teal-500 dark:from-blue-400 dark:via-indigo-300 dark:to-teal-400 animate-gradient-x">{t.hero.titleLine2}</span>
            </h1>
            <p className={`text-sm md:text-base font-medium leading-relaxed max-w-xl mx-auto lg:mx-0 ${theme === "dark" ? "text-slate-300" : "text-slate-500"
              }`}>
              {t.hero.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
            <Link
              href="/daily-reports"
              className="px-7 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] transition-all shadow-[0_10px_30px_rgba(37,99,235,0.3)] active:scale-95 flex items-center group"
            >
              {t.hero.btnMarketReports} <ArrowRight size={14} className="ml-3 group-hover:translate-x-1 transition-transform" />
            </Link>
            <button
              onClick={fetchStats}
              disabled={isLoading}
              className={`px-7 py-3.5 bg-slate-200/50 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-900 dark:text-white border border-slate-300 dark:border-white/10 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] transition-all backdrop-blur-md active:scale-95 flex items-center ${isLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              <RefreshCw size={14} className={`mr-3 ${isLoading ? 'animate-spin' : ''}`} /> {t.hero.btnSyncData}
            </button>
          </div>
        </div>

        <div className="w-full lg:w-72 shrink-0 grid grid-cols-1 gap-3">
          <div className={`border p-4 rounded-2xl backdrop-blur-xl transition-all duration-500 ${theme === "dark" ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-100"
            }`}>
            <div className="flex items-center space-x-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/20">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{t.hero.securityHealth}</p>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{t.hero.encryptedSession}</p>
              </div>
            </div>
            <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 w-[96%] rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
            </div>
          </div>

          <div className={`border p-4 rounded-2xl backdrop-blur-xl text-center relative overflow-hidden group transition-all duration-500 ${theme === "dark" ? "bg-indigo-600/10 border-indigo-500/20" : "bg-blue-50 border-blue-100"
            }`}>
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
              <CalendarDays size={40} className="text-indigo-400" />
            </div>
            <p className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-1">{t.hero.systemEpoch}</p>
            <p className="text-xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">
              {new Date().toLocaleDateString(language === 'ID' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <div className="flex items-center justify-center space-x-2 mt-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">{t.hero.nodeName}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
