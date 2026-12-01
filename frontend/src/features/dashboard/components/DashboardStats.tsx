"use client";

import React from "react";
import { Users, Clock, ShieldCheck, Activity } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface DashboardStatsData {
  active_customers: number;
  pending_docs: number;
  verified_docs: number;
  total_docs: number;
}

interface DashboardStatsProps {
  theme: string;
  stats: DashboardStatsData | null;
  isLoading: boolean;
  hasError?: boolean;
}

export function DashboardStats({ theme, stats, isLoading, hasError = false }: DashboardStatsProps) {
  const { t, language } = useLanguage();

  const statsItems = [
    {
      label: t.stats.activeCustomers,
      value: stats?.active_customers,
      icon: Users,
      color: "blue",
      trend: "+12.4%",
      trendColor: "emerald"
    },
    {
      label: t.stats.pendingDocs,
      value: stats?.pending_docs,
      icon: Clock,
      color: "orange",
      trend: language === "ID" ? "Menunggu" : "Pending",
      trendColor: "orange"
    },
    {
      label: t.stats.verifiedDocs,
      value: stats?.verified_docs,
      icon: ShieldCheck,
      color: "emerald",
      trend: language === "ID" ? "Terverifikasi" : "Verified",
      trendColor: "emerald"
    },
    {
      label: language === "ID" ? "Tingkat Keberhasilan" : "Success Rate",
      value: stats?.total_docs === 0 ? "0%" : Math.round((stats?.verified_docs || 0) / (stats?.total_docs || 1) * 100) + "%",
      icon: Activity,
      color: "indigo",
      trend: language === "ID" ? "Stabil" : "Stability",
      trendColor: "blue"
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {statsItems.map((item, i) => {
        const IconComponent = item.icon;

        // CSS class mappings for tailwind color variables to remain perfectly robust
        const colorClasses: Record<string, { bg: string, text: string, border: string, dotBg: string }> = {
          blue: {
            bg: "bg-blue-500/10",
            text: "text-blue-400",
            border: "border-blue-500/20",
            dotBg: "bg-blue-500/10"
          },
          orange: {
            bg: "bg-orange-500/10",
            text: "text-orange-400",
            border: "border-orange-500/20",
            dotBg: "bg-orange-500/10"
          },
          emerald: {
            bg: "bg-emerald-500/10",
            text: "text-emerald-400",
            border: "border-emerald-500/20",
            dotBg: "bg-emerald-500/10"
          },
          indigo: {
            bg: "bg-indigo-500/10",
            text: "text-indigo-400",
            border: "border-indigo-500/20",
            dotBg: "bg-indigo-500/10"
          }
        };

        const trendColorClasses: Record<string, string> = {
          emerald: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
          orange: "text-orange-400 bg-orange-400/10 border-orange-400/20",
          blue: "text-blue-400 bg-blue-400/10 border-blue-400/20"
        };

        const styleColors = colorClasses[item.color] || colorClasses.blue;
        const trendStyle = trendColorClasses[item.trendColor] || trendColorClasses.blue;

        return (
          <div key={i} className={`backdrop-blur-xl border rounded-2xl p-5 transition-all duration-500 group relative overflow-hidden ${theme === "dark"
              ? "bg-slate-900/40 border-white/5 hover:border-white/10 shadow-xl"
              : "bg-white border-slate-50 hover:border-blue-500/20 shadow-sm"
            }`}>
            <div className={`absolute top-0 right-0 w-20 h-20 ${styleColors.dotBg} rounded-full blur-3xl -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-700`}></div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-6">
                <div className={`w-12 h-12 rounded-xl ${styleColors.bg} ${styleColors.text} flex items-center justify-center border ${styleColors.border} group-hover:scale-110 transition-transform duration-500 shadow-lg`}>
                  <IconComponent size={22} />
                </div>
                <span className={`text-[8px] font-black border px-2.5 py-1 rounded-full uppercase tracking-widest ${trendStyle}`}>
                  {item.trend}
                </span>
              </div>
              <p className={`text-[9px] font-black uppercase tracking-[0.2em] mb-1 ${theme === "dark" ? "text-slate-500" : "text-slate-400"
                }`}>{item.label}</p>
              <div className="mt-1">
                {isLoading ? (
                  <div className={`h-8 w-24 animate-pulse rounded-xl ${theme === "dark" ? "bg-slate-800" : "bg-slate-100"}`}></div>
                ) : hasError ? (
                  <div className={`text-2xl font-black tracking-tighter ${theme === "dark" ? "text-rose-300" : "text-rose-600"}`}>—</div>
                ) : (
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">
                    {item.value?.toLocaleString() || "0"}
                  </h3>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
