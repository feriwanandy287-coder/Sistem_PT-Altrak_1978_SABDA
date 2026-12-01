"use client";

import React from "react";
import Link from "next/link";
import { BarChart3, RefreshCw, LineChart, Layers, ExternalLink, PieChart as PieChartIcon } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie
} from "recharts";
import { useLanguage } from "@/context/LanguageContext";

interface TrendPoint {
  date: string;
  label: string;
  documents: number;
  verified: number;
}

interface TopCustomer {
  customer_name: string;
  count: number;
}

interface DashboardChartsProps {
  theme: string;
  isLoading: boolean;
  activityTrend: TrendPoint[];
  poOverview: TopCustomer[];
  errorMessage?: string | null;
  onRetry?: () => void;
}

export function DashboardCharts({ theme, isLoading, activityTrend, poOverview, errorMessage, onRetry }: DashboardChartsProps) {
  const { t, language } = useLanguage();

  // Native ResizeObserver for responsive width calculations without buggy ResponsiveContainer
  const areaContainerRef = React.useRef<HTMLDivElement>(null);
  const pieContainerRef = React.useRef<HTMLDivElement>(null);
  const [areaWidth, setAreaWidth] = React.useState(0);
  const [pieWidth, setPieWidth] = React.useState(0);
  const hasError = Boolean(errorMessage);

  React.useEffect(() => {
    if (!areaContainerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (entries && entries[0]) {
        setAreaWidth(entries[0].contentRect.width);
      }
    });
    observer.observe(areaContainerRef.current);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (!pieContainerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (entries && entries[0]) {
        setPieWidth(entries[0].contentRect.width);
      }
    });
    observer.observe(pieContainerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pb-8">
      {/* Area Chart: Document Activity Trend */}
      <div className={`lg:col-span-2 backdrop-blur-xl border rounded-3xl p-6 relative overflow-hidden transition-all duration-500 ${theme === "dark"
          ? "bg-slate-900/40 border-white/5"
          : "bg-white/80 border-slate-200/50 shadow-sm"
        }`}>
        <div className="absolute top-0 right-0 p-6 opacity-5">
          <BarChart3 size={100} className={`${theme === "dark" ? "text-white" : "text-slate-900"}`} />
        </div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div className="relative z-10">
            <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{t.charts.documentActivityTrend}</h3>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mt-1">{t.charts.documentActivityTrendSub}</p>
          </div>
          <div className={`flex items-center space-x-6 px-4 py-2 rounded-2xl border transition-all duration-500 shadow-inner ${theme === "dark" ? "bg-white/5 border-white/5" : "bg-slate-100/50 border-slate-100"
            }`}>
            <div className="flex items-center space-x-2">
              <div className={`w-2.5 h-2.5 rounded-full ${theme === "dark" ? "bg-slate-700" : "bg-slate-300"}`}></div>
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{t.charts.documents}</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{t.charts.verified}</span>
            </div>
          </div>
        </div>

        <div ref={areaContainerRef} className="h-64 mt-6 min-w-0 relative">
          {hasError ? (
            <div className="w-full h-full flex flex-col items-center justify-center space-y-4 text-center px-4">
              <p className="text-[10px] font-black uppercase tracking-[0.35em] text-rose-500">{t.common.errorLoad}</p>
              <p className="max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">{errorMessage}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-[10px] font-black uppercase tracking-[0.2em] hover:bg-rose-500 transition-colors"
                >
                  {t.common.retry}
                </button>
              )}
            </div>
          ) : isLoading || areaWidth === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center space-y-4">
              <RefreshCw size={32} className="text-blue-500/50 animate-spin" />
              <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest">{t.common.loading}</p>
            </div>
          ) : activityTrend.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
              <LineChart size={48} className={theme === "dark" ? "text-slate-700" : "text-slate-200"} />
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">{t.charts.noData}</p>
            </div>
          ) : (
            <AreaChart width={areaWidth} height={256} data={activityTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorDocs" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={theme === 'dark' ? '#94a3b8' : '#cbd5e1'} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={theme === 'dark' ? '#94a3b8' : '#cbd5e1'} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorVerified" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: theme === 'dark' ? '#64748b' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: theme === 'dark' ? '#64748b' : '#94a3b8', fontSize: 10, fontWeight: 700 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                  borderColor: theme === 'dark' ? 'rgba(255,255,255,0.1)' : '#f1f5f9',
                  borderRadius: '12px',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                }}
                itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                labelStyle={{ color: theme === 'dark' ? '#60a5fa' : '#2563eb', fontWeight: 900, marginBottom: '4px' }}
              />
              <Area type="monotone" dataKey="documents" name={language === "ID" ? "Dokumen" : "Documents"} stroke={theme === 'dark' ? '#94a3b8' : '#94a3b8'} fillOpacity={1} fill="url(#colorDocs)" />
              <Area type="monotone" dataKey="verified" name={language === "ID" ? "Terverifikasi" : "Verified"} stroke="#3b82f6" fillOpacity={1} fill="url(#colorVerified)" />
            </AreaChart>
          )}
        </div>
      </div>

      {/* Pie Chart: Market Exposure / Top Customers */}
      <div className={`backdrop-blur-xl border rounded-3xl p-6 flex flex-col relative overflow-hidden transition-all duration-500 ${theme === "dark"
          ? "bg-slate-900/40 border-white/5"
          : "bg-white/80 border-slate-200/50 shadow-sm"
        }`}>
        <div className="absolute bottom-0 right-0 p-6 opacity-5">
          <Layers size={80} className={`${theme === "dark" ? "text-white" : "text-slate-900"}`} />
        </div>

        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{t.charts.topCustomerPo}</h3>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mt-1">{t.charts.topCustomerPoSub}</p>
          </div>
          <Link
            href="/po-outstanding"
            title={language === "ID" ? "Lihat PO Tertunggak" : "View Outstanding PO"}
            aria-label={language === "ID" ? "Lihat PO Tertunggak" : "View Outstanding PO"}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${theme === "dark" ? "bg-white/5 border-white/10 text-slate-400 hover:text-blue-400" : "bg-slate-50 border-slate-100 text-slate-400 hover:text-blue-600"
              }`}
          >
            <ExternalLink size={16} />
          </Link>
        </div>

        <div ref={pieContainerRef} className="space-y-4 flex-1 mt-4 relative z-10">
          {hasError ? (
            <div className="w-full h-48 flex flex-col items-center justify-center space-y-4 text-center px-4">
              <p className="text-[10px] font-black uppercase tracking-[0.35em] text-rose-500">{t.common.errorLoad}</p>
              <p className="max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">{errorMessage}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-[10px] font-black uppercase tracking-[0.2em] hover:bg-rose-500 transition-colors"
                >
                  {t.common.retry}
                </button>
              )}
            </div>
          ) : isLoading || pieWidth === 0 ? (
            <div className="w-full h-48 flex items-center justify-center">
              <RefreshCw size={24} className="text-slate-400 animate-spin" />
            </div>
          ) : poOverview.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10">
              <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mb-6 transition-colors ${theme === "dark" ? "bg-white/5 text-slate-600" : "bg-slate-50 text-slate-300"
                }`}>
                <PieChartIcon size={40} className="stroke-[1.5]" />
              </div>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-8">{t.charts.noData}</p>
            </div>
          ) : (
            <div className="w-full h-64 min-w-0 relative">
              <PieChart width={pieWidth} height={256}>
                <Pie
                  data={poOverview}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="count"
                  nameKey="customer_name"
                >
                  {poOverview.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#3b82f6', '#6366f1', '#14b8a6', '#f59e0b', '#ec4899'][index % 5]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                    borderColor: theme === 'dark' ? 'rgba(255,255,255,0.1)' : '#f1f5f9',
                    borderRadius: '8px'
                  }}
                  itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                />
              </PieChart>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled
          aria-disabled="true"
          title={language === "ID" ? "Segera Hadir" : "Coming Soon"}
          className="mt-8 w-full py-4 bg-slate-300/60 dark:bg-white/5 text-slate-500 dark:text-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] transition-all cursor-not-allowed opacity-80"
        >
          {language === "ID" ? "Segera Hadir" : "Coming Soon"}
        </button>
      </div>
    </div>
  );
}
