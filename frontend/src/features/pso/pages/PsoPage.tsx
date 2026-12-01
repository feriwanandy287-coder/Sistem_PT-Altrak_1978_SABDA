"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { keepPreviousData } from "@tanstack/query-core";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import { apiClient } from "@/lib/api-client";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useLanguage } from "@/context/LanguageContext";
import { useToast } from "@/context/ToastContext";
import { PSODocument } from "@/types/pso";
import { PsoTable } from "@/features/pso/components/PsoTable";
import { 
  Layers, 
  Search, 
  FileDown, 
  FileUp,
  RefreshCw,
  AlertTriangle,
  X,
  Printer,
  ChevronRight,
  TrendingUp,
  Clock,
  DollarSign,
  Users,
  Calendar,
  Filter,
  Download
} from "lucide-react";

export default function PSOMonitoringPage() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const psoQuery = useQuery<PSODocument[], Error>({
    queryKey: ["psoDocuments"],
    queryFn: async (): Promise<PSODocument[]> => {
      const res = await apiClient("/api/pso?limit=10000");
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.message ?? "Gagal memuat data PO Outstanding");
      }
      const payload = await res.json().catch(() => ({} as any));
      return payload.data ?? [];
    },
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    refetchOnMount: false,
  });
  const documents: PSODocument[] = psoQuery.data ?? [];
  const isLoading = psoQuery.isFetching;
  const isError = psoQuery.isError;
  const queryError = psoQuery.error;
  const refetch = psoQuery.refetch;
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [cutoffDate, setCutoffDate] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const fetchDocuments = useCallback(() => refetch(), [refetch]);
  const [isImporting, setIsImporting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<PSODocument>>({});
  const [showVerified, setShowVerified] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    setCutoffDate(new Date().toISOString().split('T')[0]);
    fetchDocuments();
  }, [fetchDocuments]);

  const calculateDays = useCallback((dateStr: string) => {
    if (!dateStr) return 0;
    const psoDate = new Date(dateStr);
    const cutoff = new Date(cutoffDate);
    const diffTime = cutoff.getTime() - psoDate.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }, [cutoffDate]);

  const filteredDocs = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return documents.filter((doc) => {
      if (!showVerified && doc.is_verified) return false;
      return (
        doc.pso_no?.toLowerCase().includes(query) ||
        doc.customer_name?.toLowerCase().includes(query) ||
        doc.po_no?.toLowerCase().includes(query)
      );
    });
  }, [documents, searchQuery, showVerified]);

  // Statistics Calculation
  const stats = useMemo(() => {
    const active = documents.filter(d => !d.is_verified);
    const totalAmount = active.reduce((sum, doc) => sum + doc.amount, 0);
    const overdue = active.filter(doc => calculateDays(doc.pso_date) > 30);
    const critical = active.filter(doc => calculateDays(doc.pso_date) > 90);
    const uniqueCustomers = new Set(active.map(d => d.customer_name)).size;

    return {
      totalAmount,
      overdueCount: overdue.length,
      criticalCount: critical.length,
      customerCount: uniqueCustomers,
      avgAging: active.length > 0 
        ? Math.round(active.reduce((sum, d) => sum + calculateDays(d.pso_date), 0) / active.length) 
        : 0
    };
  }, [documents, calculateDays]);

  if (!mounted) return null;

  // ── Handler: Import file PSO Outstanding ──────────────────────────────────
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validasi ekstensi sisi client (sebelum upload)
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const allowedExts = ["xlsx", "xls", "pdf"];
    if (!allowedExts.includes(ext)) {
      toast(`❌ ${t.pso.formatNotSupported}: .${ext}\n${t.pso.useAllowedFormat}`, "error");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // Validasi ukuran maksimum: 25 MB
    const maxSizeMB = 25;
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast(
        `❌ ${t.pso.fileTooLarge} (${(file.size / 1024 / 1024).toFixed(1)} MB).\n` +
        `${t.pso.maxFileLimit} ${maxSizeMB} MB.`,
        "error"
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setIsImporting(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await apiClient("/api/import/po-status", {
        method: "POST",
        body: formData,
      });

      // Coba parse JSON body (selalu, berapapun status code-nya)
      const resData = await res.json().catch(() => ({}));

      if (res.ok) {
        // Tampilkan ringkasan hasil import dari server
        const d = resData?.data ?? {};
        const processed  = d.processed  ?? 0;
        const inserted   = d.inserted   ?? 0;
        const updated    = d.updated    ?? 0;
        const skipped    = d.skipped    ?? 0;
        toast(
          `✅ ${t.pso.importSuccess}\n\n` +
          `• ${t.pso.totalProcessed}  : ${processed}\n` +
          `• ${t.pso.newData}       : ${inserted}\n` +
          `• ${t.pso.updatedData} : ${updated}\n` +
          `• ${t.pso.skippedData}   : ${skipped}\n\n` +
          (resData?.message ?? ""),
          "success"
        );
        queryClient.invalidateQueries({ queryKey: ["psoDocuments"] });

      } else if (res.status === 400) {
        // File tidak valid / format tidak didukung — pesan dari server jelas
        toast(
          `❌ ${t.pso.cannotProcess}:\n\n${resData?.message ?? t.pso.formatNotSupported}\n\n` +
          `${t.pso.suggestionTemplate}`,
          "error"
        );

      } else if (res.status === 403) {
        // CSRF atau akses ditolak
        toast(`⛔ ${t.pso.accessDenied}: ${resData?.message ?? "CSRF token tidak valid atau sesi habis."}`, "error");

      } else if (res.status === 500) {
        // Server error — tampilkan detail tanpa crash
        toast(
          `⚠️ ${t.pso.serverIssue}.\n\n` +
          `Pesan: ${resData?.message ?? t.pso.serverError}\n\n` +
          `${t.pso.suggestionDesc}`,
          "error"
        );

      } else {
        toast(
          `${t.pso.importFailed} (${res.status}):\n${resData?.message ?? res.statusText ?? t.pso.serverError}`,
          "error"
        );
      }
    } catch (error: any) {
      console.error("[pso/page] Import network error:", error);
      toast(
        `${t.pso.connectFailed}:\n${error?.message ?? "Unknown Network Error"}\n\n` +
        `${t.pso.checkServer}`,
        "error"
      );
    } finally {
      setIsImporting(false);
      // Reset input agar file yang sama bisa di-upload ulang
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleVerify = async (id: number) => {
    try {
      const res = await apiClient(`/api/pso/${id}/verify`, { method: "POST" });
      if (res.ok) {
        toast("PO Outstanding berhasil diverifikasi ke Daily Report", "success");
        queryClient.invalidateQueries({ queryKey: ["psoDocuments"] });
      } else {
        const err = await res.json().catch(() => ({}));
        toast(`Gagal memverifikasi PO: ${err.message || "Unknown error"}`, "error");
      }
    } catch (error: any) {
      console.error("Verify error:", error);
      toast("Gagal melakukan verifikasi: Masalah jaringan ke server", "error");
    }
  };

  const handleBulkVerify = async () => {
    if (selectedIds.length === 0) return;
    try {
      const res = await apiClient("/api/pso/bulk-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (res.ok) {
        toast(`${selectedIds.length} PO Outstanding berhasil dimigrasikan`, "success");
        setSelectedIds([]);
        queryClient.invalidateQueries({ queryKey: ["psoDocuments"] });
      } else {
        const err = await res.json().catch(() => ({}));
        toast(`Gagal melakukan migrasi masal: ${err.message || "Unknown error"}`, "error");
      }
    } catch (error: any) {
      console.error("Bulk verify error:", error);
      toast("Gagal melakukan migrasi masal: Masalah jaringan ke server", "error");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t.pso.confirmDelete)) return;
    try {
      const res = await apiClient(`/api/pso/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast("Data PO Outstanding berhasil dihapus", "success");
        queryClient.invalidateQueries({ queryKey: ["psoDocuments"] });
      } else {
        const err = await res.json().catch(() => ({}));
        toast(`Gagal menghapus data: ${err.message || "Unknown error"}`, "error");
      }
    } catch (error) {
      console.error("Delete error:", error);
      toast("Gagal menghapus data: Masalah koneksi", "error");
    }
  };

  const handleQuickSaveRemark = async (id: number, remark: string) => {
    try {
      const res = await apiClient(`/api/docs/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remark }),
      });
      if (res.ok) {
        queryClient.setQueryData<PSODocument[]>(["psoDocuments"], (old) =>
          old ? old.map((doc) => (doc.id === id ? { ...doc, remark } : doc)) : old
        );
        toast("Catatan berhasil diperbarui", "success");
      } else {
        const err = await res.json().catch(() => ({}));
        toast(`Gagal menyimpan catatan: ${err.message || "Unknown error"}`, "error");
        queryClient.invalidateQueries({ queryKey: ["psoDocuments"] });
      }
    } catch (error) {
      console.error("Failed to save remark:", error);
      toast("Gagal menyimpan catatan: Masalah koneksi", "error");
      queryClient.invalidateQueries({ queryKey: ["psoDocuments"] });
    }
  };

  const handleExportExcel = async () => {
    try {
      const res = await apiClient(`/api/export/po/excel?search=${encodeURIComponent(searchQuery)}&cutoff=${cutoffDate}`);
      if (!res.ok) throw new Error(t.pso.exportExcelFailed);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PSO_Outstanding_${cutoffDate}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast(t.common.errorLoad, "error");
    }
  };

  const handlePrintPdf = async () => {
    try {
      const res = await apiClient(`/api/export/po/pdf?search=${encodeURIComponent(searchQuery)}&cutoff=${cutoffDate}&inline=1`);
      if (!res.ok) throw new Error(t.pso.generatePdfFailed);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      toast(t.common.errorLoad, "error");
    }
  };

  return (
    <div className={`min-h-screen relative font-inter overflow-x-hidden transition-colors duration-500 ${
      theme === 'dark' ? 'bg-[#020617] text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      <Sidebar />
      
      <div className={`flex flex-col transition-all duration-500 min-h-screen relative ${
        isSidebarCollapsed ? "sm:ml-20" : "sm:ml-72"
      }`}>
        <div className="sticky top-0 z-[40]"><Navbar /></div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-4 animate-card-enter">
          <div className="flex flex-col space-y-4">
            
            {/* Aging Alert Overlay - Removed as requested by user */}

            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
              <div className="flex items-center space-x-4 shrink-0 w-full xl:w-auto">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <Layers size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-black tracking-tight leading-none mb-1 uppercase">{t.pso.title}</h2>
                  <div className="flex items-center">
                    <div className={`inline-flex items-center px-2 py-0.5 rounded-full border ${theme === 'dark' ? 'bg-blue-500/10 border-blue-500/20' : 'bg-blue-50 border-blue-100'}`}>
                      <span className="w-1 h-1 rounded-full bg-blue-500 mr-1.5 animate-pulse"></span>
                      <span className={`text-[8px] font-black uppercase tracking-widest ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>{t.pso.subtitle}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full xl:w-auto justify-end">
                 <Button variant="outline" onClick={() => fileInputRef.current?.click()} isLoading={isImporting} className={theme === 'dark' ? 'bg-white/5 border-white/5 text-white hover:bg-white/10' : ''}>
                   <FileDown size={18} className="mr-3 text-blue-500" /> {t.pso.import}
                 </Button>
                 <input id="field-bktw7" name="field-bktw7" type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".xls,.xlsx,.pdf" />
                 
                 <Button variant="ghost" onClick={handlePrintPdf} className={theme === 'dark' ? 'bg-white/5 text-white hover:bg-white/10' : 'bg-white border border-slate-200'}>
                   <Printer size={18} className="mr-3 text-blue-500" /> {t.pso.print}
                 </Button>
                 
                 <Button variant="primary" onClick={handleExportExcel} className="shadow-lg shadow-blue-500/20">
                   <FileUp size={18} className="mr-3 text-white" /> {t.pso.export}
                 </Button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: t.pso.totalOutstanding, value: `IDR ${(stats.totalAmount/1000000).toFixed(1)}M`, sub: t.pso.totalOutstandingSub, icon: DollarSign, color: 'blue' },
                { label: t.pso.overdue30, value: stats.overdueCount, sub: t.pso.overdueSub, icon: Clock, color: 'orange' },
                { label: t.pso.activeCustomers, value: stats.customerCount, sub: t.pso.activeCustomersSub, icon: Users, color: 'purple' },
                { label: t.pso.avgAging, value: `${stats.avgAging} ${t.pso.days}`, sub: t.pso.avgAgingSub, icon: TrendingUp, color: 'teal' },
              ].map((kpi, i) => (
                <Card key={i} className={`p-4 border-b-2 ${
                  kpi.color === 'blue' ? 'border-blue-600' : 
                  kpi.color === 'orange' ? 'border-orange-500' : 
                  kpi.color === 'purple' ? 'border-purple-600' : 'border-teal-500'
                } relative overflow-hidden group`}>
                  <div className={`absolute -right-2 -top-2 w-16 h-16 rounded-full opacity-5 group-hover:scale-110 transition-transform ${
                    kpi.color === 'blue' ? 'bg-blue-600' : 
                    kpi.color === 'orange' ? 'bg-orange-500' : 
                    kpi.color === 'purple' ? 'bg-purple-600' : 'bg-teal-500'
                  }`} />
                  <div className="flex flex-col h-full justify-between relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <div className={`p-2 rounded-lg ${
                        kpi.color === 'blue' ? 'bg-blue-600/10 text-blue-600' : 
                        kpi.color === 'orange' ? 'bg-orange-500/10 text-orange-500' : 
                        kpi.color === 'purple' ? 'bg-purple-600/10 text-purple-600' : 'bg-teal-500/10 text-teal-500'
                      }`}>
                        <kpi.icon size={16} />
                      </div>
                      <Badge variant="outline" className="text-[8px] font-black uppercase opacity-40 tracking-tighter">{t.pso.live}</Badge>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{kpi.label}</p>
                      <p className={`text-lg font-black tracking-tight ${
                        kpi.color === 'orange' ? (stats.criticalCount > 0 ? 'text-rose-600 animate-pulse' : stats.overdueCount > 0 ? 'text-orange-500' : '') : ''
                      }`}>{kpi.value}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Main Data Cluster */}
            <Card className={`border-b-8 border-blue-600 relative overflow-hidden ${
              theme === 'dark' ? 'bg-white/5 border-white/5 shadow-2xl' : 'p-8'
            }`}>
                <div className={`flex flex-col space-y-4 ${theme === 'dark' ? 'p-4' : 'p-4'}`}>
                  <div className="flex flex-col items-start">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] mb-3 text-slate-400">{t.pso.reportRegistry}</h3>
                    
                    <div className="w-full flex flex-col md:flex-row items-center justify-between gap-3">
                      
                      <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
                        {/* Search Bar relocated to above table */}
                        <div className="relative group w-full md:w-80">
                          <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                          <input id="search-table" name="search-table" 
                             type="text" 
                             value={searchQuery}
                             onChange={(e) => setSearchQuery(e.target.value)}
                             placeholder={t.pso.searchRegistry} 
                             className={`w-full pl-10 pr-10 py-2.5 rounded-xl text-[11px] font-bold outline-none shadow-sm focus:ring-4 focus:ring-blue-500/10 transition-all ${
                               theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600' : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300'
                             }`}
                          />
                          {searchQuery && (
                            <button 
                              onClick={() => setSearchQuery("")}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-slate-200 dark:hover:bg-white/10 text-slate-400 transition-all"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>

                        {/* Toggle Show Verified */}
                        <label htmlFor="toggle-show-verified" className="flex items-center space-x-2 cursor-pointer shrink-0">
                          <div className="relative">
                            <input
                              id="toggle-show-verified"
                              name="showVerified"
                              type="checkbox" 
                              className="sr-only" 
                              checked={showVerified} 
                              onChange={(e) => setShowVerified(e.target.checked)} 
                            />
                            <div className={`block w-10 h-6 rounded-full transition-colors ${showVerified ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}></div>
                            <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${showVerified ? 'transform translate-x-4' : ''}`}></div>
                          </div>
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t.pso.dataVerified}</span>
                        </label>
                      </div>

                      <div className={`flex items-center space-x-4 py-2 px-4 rounded-xl border ${
                        theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100'
                      }`}>
                         <div className="flex items-center">
                            <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest mr-3">{t.pso.cutoff}</span> 
                            <div className="flex items-center space-x-2">
                              <div className="relative group">
                                <Calendar size={12} className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input id="field-fuk5l" name="field-fuk5l" 
                                   type="date" 
                                   value={cutoffDate} 
                                   onChange={(e) => setCutoffDate(e.target.value)}
                                   className="bg-transparent border-none pl-5 text-[11px] font-black outline-none cursor-pointer"
                                />
                              </div>
                              <button 
                                onClick={() => setCutoffDate(new Date().toISOString().split('T')[0])}
                                className="text-[8px] font-black uppercase text-blue-600 hover:text-blue-700 bg-blue-50 dark:bg-blue-500/10 px-1.5 py-0.5 rounded transition-colors"
                              >
                                {t.pso.today}
                              </button>
                            </div>
                         </div>
                         <div className="w-px h-3 bg-slate-200/20"></div>
                         <div className="flex items-center">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mr-2">{t.pso.nodes}:</span>
                            <span className="text-[11px] font-black">{filteredDocs.length}</span>
                         </div>
                      </div>
                    </div>
                  </div>

                  {/* Bulk Action Ribbon */}
                  {selectedIds.length > 0 && (
                    <div className="p-5 bg-slate-900 rounded-[1.5rem] flex items-center justify-between text-white shadow-2xl shadow-slate-900/40 animate-in slide-in-from-top-4 duration-500 border-b-4 border-blue-600">
                      <div className="flex items-center space-x-5">
                        <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center font-black text-lg shadow-lg">
                          {selectedIds.length}
                        </div>
                        <div>
                          <p className="text-xs font-black uppercase tracking-widest leading-none mb-1">{t.pso.authSelected}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.pso.readyMigration}</p>
                        </div>
                      </div>
                      <div className="flex space-x-3">
                        <Button variant="ghost" className="text-white hover:bg-white/10" onClick={() => setSelectedIds([])}>{t.pso.cancelSelection}</Button>
                        <Button variant="secondary" onClick={handleBulkVerify} className="shadow-lg shadow-blue-500/20">
                          {t.pso.confirmMigrate} <ChevronRight size={16} className="ml-2" />
                        </Button>
                      </div>
                    </div>
                  )}

                  {isError ? (
                    <div className={`p-8 text-center rounded-[2.5rem] border flex flex-col items-center justify-center space-y-4 ${
                      theme === 'dark' ? 'bg-rose-500/10 border-rose-500/20 text-rose-200' : 'bg-rose-50 border-rose-100 text-rose-900 shadow-sm'
                    }`}>
                      <AlertTriangle size={40} className="text-rose-500 animate-bounce" />
                      <div className="space-y-1">
                        <h4 className="text-sm font-black uppercase tracking-widest">Gagal Memuat Data PO Outstanding</h4>
                        <p className="text-xs opacity-75 font-semibold">{queryError?.message || "Terjadi kesalahan koneksi ke server."}</p>
                      </div>
                      <Button variant="outline" onClick={() => refetch()} className="px-6 py-2 border-rose-500/30 text-rose-500 hover:bg-rose-500/10">
                        <RefreshCw size={14} className="mr-2" /> Coba Lagi
                      </Button>
                    </div>
                  ) : (
                    <PsoTable 
                      documents={filteredDocs}
                      isLoading={isLoading}
                      selectedIds={selectedIds}
                      onToggleSelect={(id) => {
                        if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter(i => i !== id));
                        else setSelectedIds([...selectedIds, id]);
                      }}
                      onSelectAll={(all) => setSelectedIds(all ? filteredDocs.filter(d => !d.is_verified).map(d => d.id) : [])}
                      onVerify={handleVerify}
                      onDelete={handleDelete}
                      editingId={editingId}
                      onStartEdit={(doc) => { setEditingId(doc.id); setEditData({...doc}); }}
                      onCancelEdit={() => setEditingId(null)}
                      onSaveEdit={async () => {
                        if (!editingId) return;
                        const res = await apiClient(`/api/pso/${editingId}`, {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(editData),
                        });
                        if (res.ok) {
                          setEditingId(null);
                          queryClient.invalidateQueries({ queryKey: ["psoDocuments"] });
                        }
                      }}
                      editData={editData}
                      setEditData={setEditData}
                      calculateDays={calculateDays}
                      onQuickSaveRemark={handleQuickSaveRemark}
                    />
                  )}
               </div>
            </Card>

          </div>
        </main>
      </div>
    </div>
  );
}
