"use client";

import { useState, useEffect, useMemo } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import { useLanguage } from "@/context/LanguageContext";
import { Card } from "@/components/ui/Card";
import { apiClient } from "@/lib/api-client";
import { useToast } from "@/context/ToastContext";
import { 
  Archive, 
  DatabaseBackup, 
  Calendar, 
  Search, 
  Download, 
  RefreshCw,
  Building2,
  FileText,
  Cpu,
  Layers,
  ClipboardCheck,
  Filter,
  ArrowRight,
  AlertTriangle
} from "lucide-react";

export default function DataVaultPage() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const { t } = useLanguage();
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [activeModule, setActiveModule] = useState("daily_report");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [lastArchived, setLastArchived] = useState<string | null>(null);
  
  // Real Vault Data State
  const [vaultData, setVaultData] = useState<any[]>([]);
  const [isError, setIsError] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setMounted(true);
    fetchMetadata();
  }, []);

  const fetchMetadata = async () => {
    try {
      const res = await apiClient("/api/history/last-archived");
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setLastArchived(json.data.formatted);
        }
      } else {
        toast("Gagal memuat info tanggal arsip terakhir dari server", "error");
      }
    } catch (err) {
      console.error("Failed to fetch archive metadata:", err);
      toast("Gagal sinkronisasi data arsip terakhir", "error");
    }
  };

  const handleYearlySummary = async () => {
    if (activeModule !== "daily_report") return;
    
    setIsLoading(true);
    try {
      const res = await apiClient(`/api/history/yearly-summary?year=${selectedYear}`);
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Yearly_Summary_${selectedYear}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        toast(t.dataVault.yearlySummarySuccess || "Yearly summary download started", "success");
      } else {
        toast(t.dataVault.yearlySummaryFailed, "error");
      }
    } catch (err) {
      console.error("Yearly summary error:", err);
      toast(t.dataVault.yearlySummaryFailed, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const modules = [
    { id: "customer_profile", name: t.sidebar.customerProfile, icon: Building2, color: "teal", type: t.dataVault.yearly },
    { id: "iom", name: t.sidebar.iomManagement, icon: FileText, color: "indigo", type: t.dataVault.yearly },
    { id: "isr", name: t.sidebar.isr, icon: Cpu, color: "purple", type: t.dataVault.yearly },
    { id: "pso", name: t.sidebar.psoOutstanding, icon: Layers, color: "blue", type: t.dataVault.monthly },
    { id: "daily_report", name: t.sidebar.dailyReports, icon: ClipboardCheck, color: "emerald", type: t.dataVault.monthly },
  ];

  const currentMod = modules.find(m => m.id === activeModule)!;

  const handleFetchVault = async () => {
    setIsLoading(true);
    setIsError(false);
    setErrorMsg("");
    try {
      let endpoint = "";
      if (activeModule === "daily_report") {
        endpoint = "/api/history?archived=true";
      } else if (activeModule === "pso") {
        endpoint = "/api/pso?limit=10000";
      } else if (activeModule === "customer_profile") {
        endpoint = "/api/customer?limit=10000";
      } else if (activeModule === "iom") {
        endpoint = "/api/iom?limit=10000";
      } else if (activeModule === "isr") {
        endpoint = "/api/sr?limit=10000";
      }

      if (!endpoint) return;

      const res = await apiClient(endpoint);
      if (!res.ok) {
        throw new Error("Gagal mengambil data dari server");
      }

      const json = await res.json();
      let rawData = json.data ?? [];

      if (activeModule === "pso") {
        rawData = rawData.filter((doc: any) => doc.is_verified);
      } else if (activeModule === "customer_profile") {
        rawData = rawData.filter((doc: any) => doc.status === "locked" || doc.status === "completed");
      } else if (activeModule === "iom") {
        rawData = rawData.filter((doc: any) => doc.status === "archived");
      } else if (activeModule === "isr") {
        rawData = rawData.filter((doc: any) => doc.status === "archived");
      }

      setVaultData(rawData);
    } catch (err: any) {
      console.error("Failed to fetch vault data:", err);
      setIsError(true);
      setErrorMsg(err.message || "Gagal memuat data arsip.");
      toast(err.message || "Gagal memuat data arsip.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handleFetchVault();
  }, [activeModule]);

  // Reactive filtering based on search, year, month
  const filteredVaultData = useMemo(() => {
    let result = [...vaultData];

    result = result.filter((doc: any) => {
      const docDateStr = doc.verified_at || doc.created_at || doc.pso_date || doc.date || doc.UpdatedAt;
      if (!docDateStr) return true;
      const docDate = new Date(docDateStr);
      if (isNaN(docDate.getTime())) return true;

      const docYear = docDate.getFullYear().toString();
      if (docYear !== selectedYear) return false;

      if (currentMod.type === t.dataVault.monthly && selectedMonth !== "ALL") {
        const docMonth = (docDate.getMonth() + 1).toString().padStart(2, '0');
        if (docMonth !== selectedMonth) return false;
      }

      return true;
    });

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((doc: any) => {
        return (
          (doc.customer_name && doc.customer_name.toLowerCase().includes(q)) ||
          (doc.customer && doc.customer.toLowerCase().includes(q)) ||
          (doc.pso_no && doc.pso_no.toLowerCase().includes(q)) ||
          (doc.po_no && doc.po_no.toLowerCase().includes(q)) ||
          (doc.ref && doc.ref.toLowerCase().includes(q)) ||
          (doc.memo_no && doc.memo_no.toLowerCase().includes(q)) ||
          (doc.doc_no && doc.doc_no.toLowerCase().includes(q))
        );
      });
    }

    return result;
  }, [vaultData, selectedYear, selectedMonth, searchQuery, currentMod.type]);

  const handleExportArchive = () => {
    if (filteredVaultData.length === 0) {
      return toast("Tidak ada data untuk diekspor", "error");
    }

    let csvContent = "";
    let headers: string[] = [];
    let rows: any[][] = [];

    if (activeModule === "customer_profile") {
      headers = ["No", "Nama Customer", "NPWP", "Kota Billing", "Kota Shipping", "Wapu Status", "Status"];
      rows = filteredVaultData.map((doc, idx) => [
        idx + 1,
        doc.customer_name || "-",
        doc.npwp || "-",
        doc.city_billing || "-",
        doc.city_shipping || "-",
        doc.wapu_status ? "WAPU" : "NON WAPU",
        "LOCKED"
      ]);
    } else if (activeModule === "iom") {
      headers = ["No", "No Memo", "Tanggal", "Customer", "Jenis Memo", "Nominal", "Status"];
      rows = filteredVaultData.map((doc, idx) => [
        idx + 1,
        doc.memo_no || doc.ref || "-",
        doc.date || doc.created_at || "-",
        doc.customer_name || doc.customer || "-",
        doc.memo_type || "Memo",
        doc.credit_limit || doc.amount || 0,
        "ARCHIVED"
      ]);
    } else if (activeModule === "isr") {
      headers = ["No", "No Dokumen", "Tanggal", "Customer", "Model Unit", "No Seri", "Status"];
      rows = filteredVaultData.map((doc, idx) => [
        idx + 1,
        doc.doc_no || doc.ref || "-",
        doc.date || doc.created_at || "-",
        doc.customer || "Internal",
        doc.unit_model || "-",
        doc.serial_no || "-",
        "ARCHIVED"
      ]);
    } else if (activeModule === "pso" || activeModule === "daily_report") {
      headers = ["No", "No PSO", "Tanggal", "No PO", "Customer", "TOP", "Diskon", "Harga"];
      rows = filteredVaultData.map((doc, idx) => [
        idx + 1,
        doc.pso_no || "-",
        doc.pso_date || doc.date || "-",
        doc.po_no || "-",
        doc.customer_name || "-",
        doc.top || 0,
        doc.discount || 0,
        doc.amount ? doc.amount / 100 : 0
      ]);
    }

    const allLines = [headers, ...rows];
    csvContent = allLines
      .map(r => r.map(v => `"${(v ?? '').toString().replace(/"/g, '""')}"`).join(","))
      .join("\r\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `SAS_Archive_Export_${activeModule}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast("Arsip berhasil diekspor ke CSV", "success");
  };

  const renderHeaders = () => {
    if (activeModule === "customer_profile") {
      return (
        <>
          <th className="p-3 font-black text-left">{t.table.no}</th>
          <th className="p-3 font-black text-left">{t.table.customer}</th>
          <th className="p-3 font-black text-left">NPWP</th>
          <th className="p-3 font-black text-left">Kota Billing</th>
          <th className="p-3 font-black text-left">Kota Shipping</th>
          <th className="p-3 font-black text-center">Wapu</th>
          <th className="p-3 font-black text-center">{t.table.status}</th>
        </>
      );
    }
    if (activeModule === "iom") {
      return (
        <>
          <th className="p-3 font-black text-left">{t.table.no}</th>
          <th className="p-3 font-black text-left">{t.table.docNo}</th>
          <th className="p-3 font-black text-left">{t.table.date}</th>
          <th className="p-3 font-black text-left">{t.table.customer}</th>
          <th className="p-3 font-black text-left">Jenis Memo</th>
          <th className="p-3 font-black text-right">Nominal</th>
          <th className="p-3 font-black text-center">{t.table.status}</th>
        </>
      );
    }
    if (activeModule === "isr") {
      return (
        <>
          <th className="p-3 font-black text-left">{t.table.no}</th>
          <th className="p-3 font-black text-left">{t.table.docNo}</th>
          <th className="p-3 font-black text-left">{t.table.date}</th>
          <th className="p-3 font-black text-left">{t.table.customer}</th>
          <th className="p-3 font-black text-left">Model Unit</th>
          <th className="p-3 font-black text-left">No. Seri</th>
          <th className="p-3 font-black text-center">{t.table.status}</th>
        </>
      );
    }
    if (activeModule === "pso" || activeModule === "daily_report") {
      return (
        <>
          <th className="p-3 font-black text-left">{t.table.no}</th>
          <th className="p-3 font-black text-left">No. PSO</th>
          <th className="p-3 font-black text-left">{t.table.date}</th>
          <th className="p-3 font-black text-left">No. PO</th>
          <th className="p-3 font-black text-left">{t.table.customer}</th>
          <th className="p-3 font-black text-center">TOP</th>
          <th className="p-3 font-black text-right">Diskon</th>
          <th className="p-3 font-black text-right">Amount</th>
        </>
      );
    }
    return null;
  };

  const renderRows = (doc: any, idx: number) => {
    const formatDate = (dateStr: string) => {
      if (!dateStr) return "-";
      return dateStr.split("T")[0];
    };
    const formatCurrency = (val: number) => {
      return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(val);
    };

    if (activeModule === "customer_profile") {
      return (
        <>
          <td className="p-3 text-slate-400 font-semibold">{idx + 1}</td>
          <td className="p-3 font-black">{doc.customer_name}</td>
          <td className="p-3 font-semibold">{doc.npwp || "-"}</td>
          <td className="p-3 font-semibold">{doc.city_billing || "-"}</td>
          <td className="p-3 font-semibold">{doc.city_shipping || "-"}</td>
          <td className="p-3 text-center">
             <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${doc.wapu_status ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-500/10 text-slate-400'}`}>
                {doc.wapu_status ? 'WAPU' : 'NON WAPU'}
             </span>
          </td>
          <td className="p-3 text-center">
             <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-rose-500/10 text-rose-500">
                LOCKED
             </span>
          </td>
        </>
      );
    }
    if (activeModule === "iom") {
      const amount = doc.credit_limit || doc.amount || 0;
      const docNo = doc.memo_no || doc.ref || doc.document_no || "-";
      return (
        <>
          <td className="p-3 text-slate-400 font-semibold">{idx + 1}</td>
          <td className="p-3 font-black text-indigo-500">{docNo}</td>
          <td className="p-3 font-semibold">{formatDate(doc.date || doc.created_at)}</td>
          <td className="p-3 font-semibold">{doc.customer_name || doc.customer || "-"}</td>
          <td className="p-3 font-black text-[9px] uppercase tracking-wider text-slate-400">{doc.memo_type || "Memo"}</td>
          <td className="p-3 text-right font-black">{formatCurrency(amount)}</td>
          <td className="p-3 text-center">
             <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-indigo-500/10 text-indigo-500">
                ARCHIVED
             </span>
          </td>
        </>
      );
    }
    if (activeModule === "isr") {
      const docNo = doc.doc_no || doc.ref || "-";
      return (
        <>
          <td className="p-3 text-slate-400 font-semibold">{idx + 1}</td>
          <td className="p-3 font-black text-purple-500">{docNo}</td>
          <td className="p-3 font-semibold">{formatDate(doc.date || doc.created_at)}</td>
          <td className="p-3 font-semibold">{doc.customer || "Internal"}</td>
          <td className="p-3 font-semibold">{doc.unit_model || "-"}</td>
          <td className="p-3 font-semibold">{doc.serial_no || "-"}</td>
          <td className="p-3 text-center">
             <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-purple-500/10 text-purple-500">
                ARCHIVED
             </span>
          </td>
        </>
      );
    }
    if (activeModule === "pso" || activeModule === "daily_report") {
      const amount = doc.amount ? doc.amount / 100 : 0;
      return (
        <>
          <td className="p-3 text-slate-400 font-semibold">{idx + 1}</td>
          <td className="p-3 font-black text-emerald-500">{doc.pso_no}</td>
          <td className="p-3 font-semibold">{formatDate(doc.pso_date || doc.date)}</td>
          <td className="p-3 font-mono font-semibold">{doc.po_no || "-"}</td>
          <td className="p-3 font-semibold">{doc.customer_name || "-"}</td>
          <td className="p-3 text-center font-bold">{doc.top || 0}d</td>
          <td className="p-3 text-right font-bold">{(doc.discount || 0).toFixed(1)}%</td>
          <td className="p-3 text-right font-black">{formatCurrency(amount)}</td>
        </>
      );
    }
    return null;
  };

  if (!mounted) return null;

  const currentMod = modules.find(m => m.id === activeModule)!;

   const colorMap: Record<string, string> = {
      emerald: "bg-emerald-500 border-emerald-500 text-emerald-500 shadow-emerald-500/20",
      blue: "bg-blue-500 border-blue-500 text-blue-500 shadow-blue-500/20",
      purple: "bg-purple-500 border-purple-500 text-purple-500 shadow-purple-500/20",
      indigo: "bg-indigo-500 border-indigo-500 text-indigo-500 shadow-indigo-500/20",
      teal: "bg-teal-500 border-teal-500 text-teal-500 shadow-teal-500/20",
   };

   const bgMap: Record<string, string> = {
      emerald: "bg-emerald-50 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30",
      blue: "bg-blue-50 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30",
      purple: "bg-purple-50 border-purple-200 dark:bg-purple-500/10 dark:border-purple-500/30",
      indigo: "bg-indigo-50 border-indigo-200 dark:bg-indigo-500/10 dark:border-indigo-500/30",
      teal: "bg-teal-50 border-teal-200 dark:bg-teal-500/10 dark:border-teal-500/30",
   };

   const iconMap: Record<string, string> = {
      emerald: "bg-emerald-500 text-white shadow-md",
      blue: "bg-blue-500 text-white shadow-md",
      purple: "bg-purple-500 text-white shadow-md",
      indigo: "bg-indigo-500 text-white shadow-md",
      teal: "bg-teal-500 text-white shadow-md",
   };

   const textColorMap: Record<string, string> = {
      emerald: "text-emerald-500",
      blue: "text-blue-500",
      purple: "text-purple-500",
      indigo: "text-indigo-500",
      teal: "text-teal-500",
   };

   const headerIconBgMap: Record<string, string> = {
      emerald: "bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-400",
      blue: "bg-blue-500/10 text-blue-500 dark:bg-blue-500/20 dark:text-blue-400",
      purple: "bg-purple-500/10 text-purple-500 dark:bg-purple-500/20 dark:text-purple-400",
      indigo: "bg-indigo-500/10 text-indigo-500 dark:bg-indigo-500/20 dark:text-indigo-400",
      teal: "bg-teal-500/10 text-teal-500 dark:bg-teal-500/20 dark:text-teal-400",
   };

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

            <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 animate-card-enter">
               {/* Header */}
               <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                  <div className="flex items-center space-x-4">
                     <div className="w-12 h-12 rounded-2xl bg-slate-800 dark:bg-slate-700 text-white flex items-center justify-center shadow-lg border border-slate-600 dark:border-white/10 shrink-0">
                        <DatabaseBackup size={20} />
                     </div>
                     <div>
                        <div className="flex items-center space-x-2 mb-1">
                           <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">System & Admin</span>
                           <ArrowRight size={8} className="text-slate-500" />
                           <span className="text-[9px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest">Data Vault</span>
                        </div>
                        <h2 className="text-xl font-black tracking-tight leading-none mb-1">{t.dataVault.title}</h2>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t.dataVault.subtitle}</p>
                     </div>
                  </div>

                  <div className="flex items-center space-x-3 bg-rose-50 dark:bg-rose-500/10 px-4 py-2 rounded-xl border border-rose-100 dark:border-rose-500/20">
                     <Archive size={16} className="text-rose-500" />
                     <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">{t.dataVault.vaultSecured}</span>
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  {/* Left Sidebar: Module Selector */}
                  <div className="lg:col-span-1 space-y-4">
                     <Card className={`p-4 border-none shadow-sm ${theme === "dark" ? "bg-slate-900/50" : "bg-white"}`}>
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-4 px-2">{t.dataVault.selectModule}</h3>
                        <div className="space-y-2">
                           {modules.map((mod) => {
                              const isActive = activeModule === mod.id;
                              return (
                                 <button 
                                    key={mod.id}
                                    onClick={() => setActiveModule(mod.id)}
                                    className={`w-full flex items-center p-3 rounded-xl transition-all duration-300 border ${
                                       isActive 
                                          ? bgMap[mod.color]
                                          : (theme === 'dark' ? 'bg-white/5 border-transparent hover:bg-white/10' : 'bg-slate-50 border-transparent hover:bg-slate-100')
                                    }`}
                                 >
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                       isActive 
                                          ? iconMap[mod.color]
                                          : (theme === 'dark' ? 'bg-slate-800 text-slate-500' : 'bg-white text-slate-400 shadow-sm')
                                    }`}>
                                       <mod.icon size={14} />
                                    </div>
                                    <div className="ml-3 text-left">
                                       <p className={`text-xs font-black truncate leading-tight ${isActive ? (theme === 'dark' ? 'text-white' : 'text-slate-900') : 'text-slate-500'}`}>
                                          {mod.name}
                                       </p>
                                       <p className={`text-[8px] font-bold uppercase tracking-widest mt-0.5 ${isActive ? textColorMap[mod.color] : 'text-slate-400'}`}>
                                          Reset {mod.type as string}
                                       </p>
                                    </div>
                                 </button>
                              );
                           })}
                        </div>
                     </Card>
                  </div>

            {/* Right Panel: Data View */}
            <div className="lg:col-span-3 space-y-4">
               {/* Filters */}
               <Card className={`p-4 border-none shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between ${theme === "dark" ? "bg-slate-900/50" : "bg-white"}`}>
                  <div className="flex flex-wrap gap-4 items-center w-full md:w-auto">
                     <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-slate-400" />
                        <select 
                           id="select-year"
                           name="selectedYear"
                           value={selectedYear}
                           onChange={(e) => setSelectedYear(e.target.value)}
                           className={`px-3 py-1.5 rounded-lg text-xs font-bold outline-none border transition-all cursor-pointer ${
                              theme === 'dark' ? 'bg-slate-800 border-white/10' : 'bg-slate-50 border-slate-200'
                           }`}
                        >
                           {[0, 1, 2].map((offset) => {
                              const yr = (new Date().getFullYear() - offset).toString();
                              return <option key={yr} value={yr}>{t.dataVault.year} {yr}</option>;
                           })}
                        </select>
                     </div>

                     {(currentMod.id === "pso" || currentMod.id === "daily_report") && (
                        <div className="flex items-center gap-2">
                           <Filter size={14} className="text-slate-400" />
                           <select 
                              id="select-month"
                              name="selectedMonth"
                              value={selectedMonth}
                              onChange={(e) => setSelectedMonth(e.target.value)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold outline-none border transition-all cursor-pointer ${
                                 theme === 'dark' ? 'bg-slate-800 border-white/10' : 'bg-slate-50 border-slate-200'
                              }`}
                           >
                              <option value="ALL">{t.dataVault.allMonths}</option>
                              <option value="01">{t.dataVault.jan}</option>
                              <option value="02">{t.dataVault.feb}</option>
                              <option value="03">{t.dataVault.mar}</option>
                              <option value="04">{t.dataVault.apr}</option>
                              <option value="05">{t.dataVault.may}</option>
                              <option value="06">{t.dataVault.jun}</option>
                              <option value="07">{t.dataVault.jul}</option>
                              <option value="08">{t.dataVault.aug}</option>
                              <option value="09">{t.dataVault.sep}</option>
                              <option value="10">{t.dataVault.oct}</option>
                              <option value="11">{t.dataVault.nov}</option>
                              <option value="12">{t.dataVault.dec}</option>
                           </select>
                        </div>
                     )}
                  </div>

                  <div className="relative w-full md:w-64">
                     <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                     <input 
                        id="search-query"
                        name="searchQuery"
                        type="text" 
                        placeholder={t.dataVault.searchPlaceholder} 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={`w-full pl-9 pr-4 py-1.5 rounded-lg text-xs font-bold outline-none border transition-all ${
                           theme === 'dark' ? 'bg-slate-800 border-white/10 focus:border-blue-500/50' : 'bg-slate-50 border-slate-200 focus:border-blue-500/30'
                        }`}
                     />
                  </div>
               </Card>

               {/* Table Area */}
               <Card className={`overflow-hidden border-none shadow-sm min-h-[500px] flex flex-col ${theme === "dark" ? "bg-slate-900/50" : "bg-white"}`}>
                  {/* Table Header Banner */}
                  <div className={`px-6 py-4 border-b flex justify-between items-center ${theme === "dark" ? "border-white/10 bg-white/[0.02]" : "border-slate-100 bg-slate-50"}`}>
                     <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${headerIconBgMap[currentMod.color]}`}>
                           <Archive size={16} />
                        </div>
                        <div>
                           <h4 className="text-sm font-black uppercase tracking-widest">{currentMod.name} Archive</h4>
                           <div className="flex items-center gap-2 mt-0.5">
                              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                                 Periode: {selectedYear} {(currentMod.id === "pso" || currentMod.id === "daily_report") && selectedMonth !== "ALL" ? `- Bulan ${selectedMonth}` : ""}
                              </p>
                              {lastArchived && activeModule === "daily_report" && (
                                 <>
                                    <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                    <p className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                                       Last Archived: {lastArchived}
                                    </p>
                                 </>
                              )}
                           </div>
                        </div>
                     </div>
                     <div className="flex items-center gap-2">
                        {activeModule === "daily_report" && (
                           <button 
                              onClick={handleYearlySummary}
                              className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center transition-all ${
                                 theme === 'dark' ? 'bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                              }`}
                           >
                              <FileText size={14} className="mr-2" /> {t.dataVault.yearlySummary}
                           </button>
                        )}
                        <button 
                           onClick={handleExportArchive}
                           className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center transition-all ${
                              theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-sm'
                           }`}
                        >
                           <Download size={14} className="mr-2" /> {t.dataVault.exportArchive}
                        </button>
                     </div>
                  </div>

                  {/* Table Content */}
                  <div className="flex-1 p-6 overflow-x-auto relative">
                     {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-20">
                           <RefreshCw size={32} className="animate-spin text-slate-400 mb-4" />
                           <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">{t.dataVault.openingVault}</p>
                        </div>
                     ) : isError ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                           <AlertTriangle size={40} className="text-rose-500 animate-bounce" />
                           <div className="space-y-1">
                              <h4 className="text-sm font-black uppercase tracking-widest text-rose-500">Gagal Memuat Arsip</h4>
                              <p className="text-xs opacity-75 font-semibold text-slate-500">{errorMsg}</p>
                           </div>
                           <button 
                              onClick={handleFetchVault} 
                              className="px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest bg-rose-500 hover:bg-rose-600 text-white transition-all shadow-md"
                           >
                              {t.common.retry}
                           </button>
                        </div>
                     ) : filteredVaultData.length === 0 ? (
                        <div className="text-center max-w-sm mx-auto py-16">
                           <div className={`w-20 h-20 mx-auto rounded-3xl flex items-center justify-center mb-6 shadow-inner ${
                              theme === "dark" ? "bg-slate-800/50 text-slate-600" : "bg-slate-100 text-slate-300"
                           }`}>
                              <DatabaseBackup size={40} className="stroke-[1.5]" />
                           </div>
                           <h4 className="text-sm font-black text-slate-700 dark:text-slate-200 mb-2">{t.dataVault.emptyTitle}</h4>
                           <p className="text-[11px] font-bold text-slate-500 leading-relaxed">
                              {t.dataVault.emptyDesc}
                           </p>
                        </div>
                     ) : (
                        <table className="w-full text-left border-collapse text-[11px]">
                           <thead>
                              <tr className={`border-b ${theme === 'dark' ? 'border-white/10 text-slate-400 bg-white/[0.01]' : 'border-slate-100 text-slate-500 bg-slate-50'}`}>
                                 {renderHeaders()}
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                              {filteredVaultData.map((doc, idx) => (
                                 <tr key={doc.id || idx} className={`hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                                    {renderRows(doc, idx)}
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     )}
                  </div>
               </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
