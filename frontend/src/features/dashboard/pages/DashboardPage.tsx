"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { DashboardHero } from "@/features/dashboard/components/DashboardHero";
import { DashboardStats } from "@/features/dashboard/components/DashboardStats";
import { DashboardCharts } from "@/features/dashboard/components/DashboardCharts";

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

interface DashboardStats {
  active_customers: number;
  pending_docs: number;
  verified_docs: number;
  total_docs: number;
  po_overview: TopCustomer[];
  activity_trend: TrendPoint[];
}

import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient, isUnauthorizedApiError } from "@/lib/api-client";

const defaultDashboardStats: DashboardStats = {
  active_customers: 0,
  pending_docs: 0,
  verified_docs: 0,
  total_docs: 0,
  po_overview: [],
  activity_trend: []
};

function DashboardPageSkeleton() {
  return (
    <div className="min-h-screen relative overflow-x-hidden bg-slate-50 text-slate-900">
      <div className="flex min-h-screen">
        <div className="hidden sm:block w-72 border-r border-slate-200 bg-white/90">
          <div className="h-24 border-b border-slate-100 px-8 flex items-center">
            <div className="h-10 w-40 rounded-2xl bg-slate-200 animate-pulse" />
          </div>
          <div className="px-6 pt-6 space-y-3">
            <div className="h-4 w-24 rounded-full bg-slate-200 animate-pulse" />
            <div className="h-10 rounded-2xl bg-slate-100 animate-pulse" />
            <div className="h-10 rounded-2xl bg-slate-100 animate-pulse" />
            <div className="h-10 rounded-2xl bg-slate-100 animate-pulse" />
          </div>
        </div>

        <div className="flex-1 sm:ml-72">
          <div className="h-20 border-b border-slate-200 bg-white/90 backdrop-blur-sm px-6 flex items-center justify-between">
            <div className="h-5 w-40 rounded-full bg-slate-200 animate-pulse" />
            <div className="h-10 w-10 rounded-2xl bg-slate-200 animate-pulse" />
          </div>

          <main className="px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col space-y-6">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
                <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                  <div className="flex-1 space-y-4 w-full">
                    <div className="h-6 w-56 rounded-full bg-slate-200 animate-pulse" />
                    <div className="h-10 w-4/5 rounded-full bg-slate-100 animate-pulse" />
                    <div className="h-4 w-full max-w-xl rounded-full bg-slate-100 animate-pulse" />
                    <div className="flex gap-3 pt-2">
                      <div className="h-11 w-40 rounded-2xl bg-slate-200 animate-pulse" />
                      <div className="h-11 w-36 rounded-2xl bg-slate-200 animate-pulse" />
                    </div>
                  </div>
                  <div className="w-full lg:w-72 space-y-3">
                    <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
                    <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-40 rounded-2xl bg-white border border-slate-200 shadow-sm animate-pulse" />
                <div className="h-40 rounded-2xl bg-white border border-slate-200 shadow-sm animate-pulse" />
                <div className="h-40 rounded-2xl bg-white border border-slate-200 shadow-sm animate-pulse" />
                <div className="h-40 rounded-2xl bg-white border border-slate-200 shadow-sm animate-pulse" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pb-8">
                <div className="lg:col-span-2 h-80 rounded-3xl bg-white border border-slate-200 shadow-sm animate-pulse" />
                <div className="h-80 rounded-3xl bg-white border border-slate-200 shadow-sm animate-pulse" />
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);

  const {
    data: statsData,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery<DashboardStats, Error>({
    queryKey: ["dashboardStats"],
    queryFn: async () => {
      const res = await apiClient("/api/dashboard/stats");
      if (!res.ok) {
        const defaultMessage = `${t.dashboard.errorLoadData} (${res.status})`;
        let errorMessage = defaultMessage;
        try {
          const body = await res.json();
          errorMessage = body?.message || body?.error || defaultMessage;
        } catch {
          // Fallback to default
        }
        throw new Error(errorMessage);
      }
      const responseData = await res.json().catch(() => ({}));
      return responseData.data ?? defaultDashboardStats;
    },
  });

  const stats = statsData ?? defaultDashboardStats;
  const error = queryError && !isUnauthorizedApiError(queryError)
    ? (queryError.message || t.common.errorSystem)
    : null;

  useEffect(() => {
    setMounted(true);
  }, []);

  const activityTrend = stats?.activity_trend || [];
  const poOverview = stats?.po_overview || [];

  if (!mounted) return <DashboardPageSkeleton />;

  return (
    <div className={`min-h-screen relative transition-all duration-500 font-inter overflow-x-hidden ${theme === "dark" ? "bg-[#0f172a] text-slate-200" : "bg-slate-50 text-slate-900"
      }`}>
      <Sidebar />

      <div className={`flex flex-col transition-all duration-500 min-h-screen relative ${isSidebarCollapsed ? "sm:ml-24" : "sm:ml-72"
        }`}>
        {/* Background Decorative Glows */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-600/5 rounded-full blur-[150px] -mr-60 -mt-60 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[120px] -ml-40 -mb-40 pointer-events-none"></div>

        <div className="sticky top-0 z-[40]">
          <Navbar />
        </div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 animate-card-enter">
          <div className="flex flex-col space-y-6">

            {/* Premium Hero Section */}
            <DashboardHero
              theme={theme}
              isLoading={isLoading}
              fetchStats={async () => { await refetch(); }}
            />

            {error && (
              <div className="rounded-3xl border border-rose-300 bg-rose-50/80 text-rose-700 p-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="text-sm font-black uppercase tracking-[0.2em]">{t.common.errorLoad}</p>
                    <p className="mt-1 text-sm leading-relaxed">{error}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="inline-flex items-center justify-center px-4 py-2 bg-rose-600 text-white rounded-2xl font-semibold text-xs uppercase tracking-[0.2em] hover:bg-rose-500 transition-colors"
                  >
                    {t.common.retry}
                  </button>
                </div>
              </div>
            )}

            {/* Stats Pulse Matrix */}
            <DashboardStats
              theme={theme}
              stats={stats}
              isLoading={isLoading}
              hasError={Boolean(error)}
            />

            {/* Analytics & Insights */}
            <DashboardCharts
              theme={theme}
              isLoading={isLoading}
              activityTrend={activityTrend}
              poOverview={poOverview}
              errorMessage={error}
              onRetry={() => { void refetch(); }}
            />

          </div>
        </main>
      </div>

      <style jsx global>{`
        @keyframes gradient-x {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-x {
          background-size: 200% 200%;
          animation: gradient-x 5s ease infinite;
        }
      `}</style>
    </div>
  );
}
