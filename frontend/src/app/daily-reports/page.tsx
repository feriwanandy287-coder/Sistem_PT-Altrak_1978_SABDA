"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { keepPreviousData } from "@tanstack/query-core";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { ReportMatrix } from "@/features/daily-reports/components/ReportMatrix";
import { useLanguage } from "@/context/LanguageContext";
import { 
  ClipboardCheck, 
  Search, 
  RefreshCw, 
  Calendar, 
  Printer,
  FileUp,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Users,
  Clock,
  Filter,
  Zap,
  MousePointer2,
  AlertTriangle
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useToast } from "@/context/ToastContext";

interface DailyReportDoc {
  id: number;
  pso_no: string;
  pso_date: string;
  po_no: string;
  customer_name: string;
  top?: number;
  discount?: number;
  currency?: string;
  amount?: number;
  verified_at?: string;
}

type SortMode = "verified_at" | "customer_name";

export default function DailyReportPage() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("verified_at");
  const [mounted, setMounted] = useState(false);
  const [todayStr, setTodayStr] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const dailyReportsQuery = useQuery<DailyReportDoc[], Error>({
    queryKey: ["dailyReports", dateFrom, dateTo, searchQuery],
    queryFn: async (): Promise<DailyReportDoc[]> => {
      const queryParams = new URLSearchParams();
      if (dateFrom) queryParams.append("from", dateFrom);
      if (dateTo) queryParams.append("to", dateTo);
      if (searchQuery) queryParams.append("search", searchQuery);
      const res = await apiClient(`/api/history?${queryParams.toString()}`);
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message ?? "Gagal memuat Daily Report");
      }
      const json = await res.json().catch(() => ({} as any));
      return json.data ?? [];
    },
    enabled: dateFrom !== "" && dateTo !== "",
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    refetchOnMount: false,
  });
  const documents: DailyReportDoc[] = dailyReportsQuery.data ?? [];
  const isLoading = dailyReportsQuery.isFetching;
  const isError = dailyReportsQuery.isError;
  const queryError = dailyReportsQuery.error;
  const refetch = dailyReportsQuery.refetch;
  
  // Selection state for selective export
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const fetchDocuments = useCallback(() => refetch(), [refetch]);

  useEffect(() => {
    setMounted(true);
    setTodayStr(new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }));

    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    setDateFrom(firstDay.toISOString().split('T')[0]);
    setDateTo(now.toISOString().split('T')[0]);
  }, []);

  // Group and sort docs: Grouped by customer, ordered by time of confirmation
  const { groupedDocs, sortedDocs } = useMemo(() => {
    // Sort all documents by verified_at first (ascending so it matches physical sequential order)
    const timeSorted = [...documents].sort((a, b) => {
      const timeA = new Date(a.verified_at || 0).getTime();
      const timeB = new Date(b.verified_at || 0).getTime();
      return timeA - timeB;
    });

    const groups: Record<string, DailyReportDoc[]> = {};
    timeSorted.forEach(doc => {
      const key = doc.customer_name || 'Unknown';
      if (!groups[key]) groups[key] = [];
      groups[key].push(doc);
    });

    return { groupedDocs: groups, sortedDocs: timeSorted };
  }, [documents]);

  // Dynamically sort customer names based on sortMode
  const sortedCustomerNames = useMemo(() => {
    if (sortMode === "customer_name") {
      return Object.keys(groupedDocs).sort((a, b) => a.localeCompare(b));
    } else {
      // By Time: Sort customers by their earliest document's verified_at time
      return Object.keys(groupedDocs).sort((a, b) => {
        const docsA = groupedDocs[a] || [];
        const docsB = groupedDocs[b] || [];
        
        const earliestA = Math.min(...docsA.map(d => new Date(d.verified_at || 0).getTime()));
        const earliestB = Math.min(...docsB.map(d => new Date(d.verified_at || 0).getTime()));
        
        return earliestA - earliestB;
      });
    }
  }, [groupedDocs, sortMode]);

  // Sort docs specifically in the requested order for export
  const sortedDocsForExport = useMemo(() => {
    if (sortMode === "customer_name") {
      return [...documents].sort((a, b) => {
        const comp = (a.customer_name || "").localeCompare(b.customer_name || "");
        if (comp !== 0) return comp;
        
        // If same customer, sort by verified_at
        const timeA = new Date(a.verified_at || 0).getTime();
        const timeB = new Date(b.verified_at || 0).getTime();
        return timeA - timeB;
      });
    } else {
      return [...documents].sort((a, b) => {
        const timeA = new Date(a.verified_at || 0).getTime();
        const timeB = new Date(b.verified_at || 0).getTime();
        return timeA - timeB;
      });
    }
  }, [documents, sortMode]);

  const stats = useMemo(() => {
    const totalAmount = sortedDocs.reduce((acc, doc) => acc + (doc.amount || 0), 0);
    const uniqueCustomers = Object.keys(groupedDocs).length;
    
    // Find top customer
    let topCustomer = "-";
    let maxCustomerAmount = 0;
    Object.entries(groupedDocs).forEach(([customer, docs]) => {
      const amount = docs.reduce((sum, d) => sum + (d.amount || 0), 0);
      if (amount > maxCustomerAmount) {
        maxCustomerAmount = amount;
        topCustomer = customer;
      }
    });

    return {
      totalAmount,
      customerCount: uniqueCustomers,
      docCount: sortedDocs.length,
      topCustomer,
      maxCustomerAmount
    };
  }, [sortedDocs, groupedDocs]);

  // Quick Date Range Functions
  const setRange = (type: 'today' | 'yesterday' | 'month') => {
    const now = new Date();
    const formatDate = (d: Date) => d.toISOString().split('T')[0];
    
    if (type === 'today') {
      setDateFrom(formatDate(now));
      setDateTo(formatDate(now));
    } else if (type === 'yesterday') {
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      setDateFrom(formatDate(yesterday));
      setDateTo(formatDate(yesterday));
    } else if (type === 'month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setDateFrom(formatDate(firstDay));
      setDateTo(formatDate(now));
    }
  };

  const handleExport = async () => {
    const dataToExport = selectedIds.length > 0 
      ? sortedDocsForExport.filter(d => selectedIds.includes(d.id))
      : sortedDocsForExport;

    if (dataToExport.length === 0) return toast(t.dailyReport.noDataExport, "error");

    try {
      const queryParams = new URLSearchParams();
      if (dateFrom) queryParams.append("from_verify", dateFrom);
      if (dateTo) queryParams.append("to_verify", dateTo);
      if (searchQuery) queryParams.append("search", searchQuery);
      queryParams.append("sort", sortMode === "customer_name" ? "customer" : "time");
      if (selectedIds.length > 0) {
        queryParams.append("ids", selectedIds.join(","));
      }

      const res = await apiClient(`/api/export/verified/excel?${queryParams.toString()}`);
      if (!res.ok) {
        throw new Error("Gagal mengunduh spreadsheet Excel");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `SAS_DailyReport_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      const idsToMark = dataToExport.map(d => d.id);
      const markRes = await apiClient('/api/history/mark-exported', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: idsToMark }),
      });

      if (markRes.ok) {
        queryClient.invalidateQueries({ queryKey: ["dailyReports"] });
        setSelectedIds([]);
        toast("Laporan Harian berhasil diekspor dan diarsipkan", "success");
      } else {
        toast("Gagal menandai status ekspor di server", "error");
      }
    } catch (err: any) {
      console.error('Failed to export daily report:', err);
      toast(err.message || "Gagal mengekspor laporan harian", "error");
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const selectGroup = (customer: string, isSelected: boolean) => {
    const ids = groupedDocs[customer].map(d => d.id);
    if (isSelected) {
      setSelectedIds(prev => Array.from(new Set([...prev, ...ids])));
    } else {
      setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
    }
  };

  // Batalkan Confirm: revert verification, data kembali ke PSO Outstanding
  const handleRevertVerification = async (id: number) => {
    if (!confirm(t.dailyReport.confirmRevert)) return;
    try {
      const res = await apiClient(`/api/unverify/${id}`, {
        method: 'PUT',
      });
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: ["dailyReports"] });
        setSelectedIds(prev => prev.filter(i => i !== id));
        toast("Verifikasi laporan berhasil dibatalkan", "success");
      } else {
        toast(t.dailyReport.revertFailed, "error");
      }
    } catch (err) {
      console.error('Revert verification error:', err);
      toast(t.dailyReport.networkError, "error");
    }
  };


  if (!mounted) return null;

  return (
    <div className={`min-h-screen flex relative font-inter overflow-x-hidden transition-colors duration-500 ${
      theme === 'dark' ? 'bg-[#020617] text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      <Sidebar />
      
      <div className={`flex-1 flex flex-col transition-all duration-500 min-h-screen relative print:ml-0 ${
        isSidebarCollapsed ? "sm:ml-20" : "sm:ml-72"
      }`}>
        <div className="sticky top-0 z-[40] print:hidden">
          <Navbar />
        </div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-4 animate-card-enter print:p-0 print:bg-white">
          <div className="flex flex-col space-y-4 print:space-y-0">
            
            {/* Header Section */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 print:hidden">
              <div className="flex items-center space-x-4 shrink-0 w-full xl:w-auto">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-2xl shadow-emerald-600/20 group hover:rotate-6 transition-all duration-500">
                  <ClipboardCheck size={20} />
                </div>
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <button onClick={() => window.location.href='/'} className="text-[9px] font-black text-slate-400 hover:text-emerald-500 transition-colors uppercase tracking-widest">{t.common.home}</button>
                    <ArrowRight size={8} className="text-slate-500" />
                    <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">{t.dailyReport.operationsRegistry}</span>
                  </div>
                  <h2 className={`text-xl font-black tracking-tight leading-none mb-1 ${
                    theme === "dark" ? "text-white" : "text-slate-900"
                  }`}>{t.dailyReport.title}</h2>
                  <div className="flex items-center">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full border ${theme === 'dark' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-100'}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>
                      <span className={`text-[9px] font-black uppercase tracking-widest ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>{t.dailyReport.ledgerMatrix}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                <button onClick={fetchDocuments} className="p-2.5 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 text-slate-500 rounded-xl border border-slate-200 dark:border-white/5 transition-all active:scale-95 shadow-sm">
                  <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                </button>

                <div className={`flex p-1 rounded-xl border ${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-white border-slate-200 shadow-sm'}`}>
                   <button 
                    onClick={() => setSortMode("verified_at")}
                    className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${sortMode === 'verified_at' ? (theme === 'dark' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white') : 'text-slate-500 hover:text-slate-700'}`}
                   >
                     {t.dailyReport.byTime}
                   </button>
                   <button 
                    onClick={() => setSortMode("customer_name")}
                    className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${sortMode === 'customer_name' ? (theme === 'dark' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white') : 'text-slate-500 hover:text-slate-700'}`}
                   >
                     {t.dailyReport.byName}
                   </button>
                </div>

                <div className="flex items-center gap-3">
                  <Button
                    variant="ghost"
                    onClick={() => window.print()}
                    disabled={documents.length === 0}
                    className="flex items-center px-4 py-3 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 text-slate-500 rounded-xl border border-slate-200 dark:border-white/5 transition-all active:scale-95 shadow-sm"
                  >
                    <Printer size={18} className="mr-3 text-emerald-500" /> {t.dailyReport.printDocument}
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleExport}
                    disabled={documents.length === 0}
                    className="flex items-center px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
                  >
                    <FileUp size={18} className="mr-3 text-white" /> {t.dailyReport.exportExcel}
                  </Button>
                </div>
              </div>
            </div>

            {/* KPI Cards (Swipeable on Mobile) */}
            <div className="flex overflow-x-auto pb-4 snap-x snap-mandatory md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 print:hidden custom-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
              {[
                { label: t.dailyReport.totalConfirmed, value: `IDR ${(stats.totalAmount/1000000).toFixed(1)}M`, sub: t.dailyReport.totalConfirmedSub, icon: DollarSign, color: 'emerald', chart: [40, 60, 50, 80, 70, 90] },
                { label: t.dailyReport.totalCustomers, value: stats.customerCount, sub: t.dailyReport.totalCustomersSub, icon: Users, color: 'purple', chart: [10, 15, 12, 18, 16, 22] },
                { label: t.dailyReport.topCustomer, value: stats.topCustomer.length > 15 ? stats.topCustomer.substring(0, 15) + '...' : stats.topCustomer, sub: `IDR ${(stats.maxCustomerAmount/1000000).toFixed(1)}M`, icon: TrendingUp, color: 'teal', chart: [90, 95, 92, 98, 96, 100] },
                { label: t.dailyReport.totalDocuments, value: stats.docCount, sub: t.dailyReport.totalDocumentsSub, icon: ClipboardCheck, color: 'blue', chart: [20, 30, 25, 45, 40, 55] },
              ].map((kpi, i) => (
                <Card key={i} className={`p-4 border-b-2 shrink-0 w-[85vw] sm:w-[300px] md:w-auto snap-center ${
                  kpi.color === 'emerald' ? 'border-emerald-600' : 
                  kpi.color === 'blue' ? 'border-blue-600' : 
                  kpi.color === 'purple' ? 'border-purple-600' : 'border-teal-500'
                } relative overflow-hidden group transition-all duration-300 ${theme === 'dark' ? 'bg-white/5 border-white/5' : ''}`}>
                  
                  {/* Mini Chart Background */}
                  <div className="absolute bottom-0 left-0 w-full h-8 opacity-10 flex items-end">
                    {kpi.chart.map((h, j) => (
                      <div key={j} className={`flex-1 ${kpi.color === 'emerald' ? 'bg-emerald-600' : kpi.color === 'blue' ? 'bg-blue-600' : 'bg-purple-600'}`} style={{ height: `${h}%` }}></div>
                    ))}
                  </div>

                  <div className="flex flex-col h-full justify-between relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <div className={`p-2 rounded-lg ${
                        kpi.color === 'emerald' ? 'bg-emerald-600/10 text-emerald-600' : 
                        kpi.color === 'blue' ? 'bg-blue-600/10 text-blue-600' : 
                        kpi.color === 'purple' ? 'bg-purple-600/10 text-purple-600' : 'bg-teal-500/10 text-teal-500'
                      }`}>
                        <kpi.icon size={16} />
                      </div>
                      <Badge variant="outline" className="text-[8px] font-black uppercase opacity-40">Live</Badge>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{kpi.label}</p>
                      <p className="text-lg font-black tracking-tight">{kpi.value}</p>
                      <p className="text-[8px] font-bold text-slate-400 mt-1 italic hidden sm:block">{kpi.sub}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Filter Hub */}
            <Card className={`p-4 border-b-2 border-emerald-500 print:hidden ${
              theme === 'dark' ? 'bg-white/5 border-white/5' : ''
            }`}>
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center">
                        <Calendar size={10} className="mr-2 text-emerald-500" /> {t.dailyReport.timelineFrom}
                      </label>
                      <div className="flex gap-1">
                        <button onClick={() => setRange('today')} className="text-[8px] font-black px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded hover:bg-emerald-500/20 transition-all">TODAY</button>
                        <button onClick={() => setRange('month')} className="text-[8px] font-black px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded hover:bg-emerald-500/20 transition-all">MONTH</button>
                      </div>
                    </div>
                    <input id="field-kid6i" name="field-kid6i" 
                      type="date" 
                      value={dateFrom} 
                      onChange={e => setDateFrom(e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-xl text-[11px] font-bold outline-none border transition-all ${
                        theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100 text-slate-700 focus:border-emerald-500/50'
                      }`}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center">
                      <Calendar size={10} className="mr-2 text-emerald-500" /> {t.dailyReport.timelineTo}
                    </label>
                    <input id="field-4amtl" name="field-4amtl" 
                      type="date" 
                      value={dateTo} 
                      onChange={e => setDateTo(e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-xl text-[11px] font-bold outline-none border transition-all ${
                        theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700 focus:border-emerald-500/50'
                      }`}
                    />
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center">
                      <Search size={10} className="mr-2 text-emerald-500" /> {t.dailyReport.registrySearch}
                    </label>
                    <div className="relative group">
                      <input id="field-0zxat" name="field-0zxat" 
                        ref={searchRef}
                        placeholder={t.dailyReport.searchPlaceholder}
                        value={searchQuery} 
                        onChange={e => setSearchQuery(e.target.value)}
                        className={`w-full px-4 py-2.5 rounded-xl text-[11px] font-bold outline-none border transition-all ${
                          theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700 group-focus-within:border-emerald-500/50'
                        }`}
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center space-x-2">
                        <Badge variant="outline" className="text-[8px] font-black border-none bg-emerald-500/10 text-emerald-600 hidden sm:block">CTRL + K</Badge>
                        <RefreshCw size={12} className={`text-slate-400 cursor-pointer hover:text-emerald-500 transition-all ${isLoading ? 'animate-spin' : ''}`} onClick={fetchDocuments} />
                      </div>
                    </div>
                  </div>
               </div>
            </Card>

            {/* A4 Report Matrix */}
            <div className="relative">
              {isLoading && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50 backdrop-blur-sm rounded-[2.5rem]">
                  <div className="flex flex-col items-center">
                    <RefreshCw size={32} className="animate-spin text-emerald-600 mb-4" />
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-800">{t.dailyReport.refreshingLedger}</p>
                  </div>
                </div>
              )}
              {isError ? (
                <div className={`p-8 text-center rounded-[2.5rem] border flex flex-col items-center justify-center space-y-4 ${
                  theme === 'dark' ? 'bg-rose-500/10 border-rose-500/20 text-rose-200' : 'bg-rose-50 border-rose-100 text-rose-900 shadow-sm'
                }`}>
                  <AlertTriangle size={40} className="text-rose-500 animate-bounce" />
                  <div className="space-y-1">
                    <h4 className="text-sm font-black uppercase tracking-widest">Gagal Memuat Laporan Harian</h4>
                    <p className="text-xs opacity-75 font-semibold">{queryError?.message || "Terjadi kesalahan koneksi ke server."}</p>
                  </div>
                  <Button variant="outline" onClick={() => refetch()} className="px-6 py-2 border-rose-500/30 text-rose-500 hover:bg-rose-500/10">
                    <RefreshCw size={14} className="mr-2" /> Coba Lagi
                  </Button>
                </div>
              ) : (
                <ReportMatrix 
                  groupedDocs={groupedDocs}
                  sortedCustomers={sortedCustomerNames}
                  isLoading={isLoading}
                  totalAmount={stats.totalAmount}
                  todayStr={todayStr}
                  selectedIds={selectedIds}
                  onToggleSelect={toggleSelect}
                  onSelectGroup={selectGroup}
                  onRevertVerification={handleRevertVerification}
                />
              )}
            </div>

            {/* Empty State Footer (Non-Print) */}
            {sortedDocs.length === 0 && !isLoading && (
              <div className="py-16 flex flex-col items-center print:hidden animate-in slide-in-from-bottom-4 duration-1000">
                <div className="w-20 h-20 rounded-[2.5rem] bg-emerald-500/5 flex items-center justify-center mb-6 relative">
                   <div className="absolute inset-0 bg-emerald-500/10 rounded-[2.5rem] animate-ping duration-[3000ms]"></div>
                   <Zap size={32} className="text-emerald-500 relative z-10" />
                </div>
                <h4 className={`text-[10px] font-black uppercase tracking-[0.4em] mb-2 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>{t.dailyReport.readySync}</h4>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{t.dailyReport.syncDesc}</p>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
