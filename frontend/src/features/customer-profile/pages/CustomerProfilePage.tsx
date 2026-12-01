"use client";

import { useState, useEffect, useCallback } from "react";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { useLanguage } from "@/context/LanguageContext";
import { ExportPrintActions } from "@/features/shared/toolbar/ExportPrintActions";
import { useToast } from "@/context/ToastContext";
import {
  Building2,
  Search,
  Plus,
  Eye,
  RefreshCw,
  FileCheck,
  FileX,
  Database,
  ChevronRight,
  Users,
  FileSpreadsheet,
  Edit3,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { apiClient, isUnauthorizedApiError } from "@/lib/api-client";
import { getAccentColorClasses } from "@/lib/tailwindHelpers";

type TabType = "all" | "wapu" | "non_wapu";

interface CustomerProfile {
  id: number;
  created_at: string;
  document_number: string;
  customer_name: string;
  wapu_status: boolean;
  nature_of_business?: string;
}

export default function CustomerProfilePage() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [profiles, setProfiles] = useState<CustomerProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const { t } = useLanguage();
  const { toast } = useToast();

  const fetchProfiles = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient("/api/customer-profile");
      if (res.ok) {
        const responseData = await res.json();
        const data = responseData.data || responseData || [];
        const sorted = [...data].sort((a: any, b: any) =>
          (a.document_number || "").localeCompare(b.document_number || "", undefined, { numeric: true, sensitivity: 'base' })
        );
        setProfiles(sorted);
      } else {
        throw new Error(`${t.common.errorLoad}: ${res.statusText}`);
      }
    } catch (err: any) {
      if (!isUnauthorizedApiError(err)) {
        console.error("Error fetching Customer Profile data:", err);
        setError(err.message || t.common.errorSystem);
      }
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    setMounted(true);
    fetchProfiles();
  }, [fetchProfiles]);

  if (!mounted) return null;

  const handleDelete = async (id: number) => {
    if (!confirm(t.common.confirmDelete)) return;

    try {
      const res = await apiClient(`/api/customer-profile/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchProfiles();
        toast(t.common.deleteSuccess || "Data berhasil dihapus", "success");
      } else {
        toast(t.common.deleteFailed, "error");
      }
    } catch (error: any) {
      if (!isUnauthorizedApiError(error)) {
        console.error("Delete error:", error);
        toast(error.message || t.common.deleteFailed, "error");
      }
    }
  };

  const handleExportExcel = async () => {
    if (profiles.length === 0) return toast(t.common.noData, "error");

    try {
      const params = new URLSearchParams({
        page: "1",
        limit: "1000",
        search: searchQuery.trim(),
        tab: activeTab,
      });

      const res = await apiClient(`/api/customer-profile/export/excel?${params.toString()}`);
      if (!res.ok) {
        let message = t.common.errorSystem;
        try {
          const payload = await res.json();
          message = payload?.message || payload?.error || message;
        } catch {
          // fallback ke pesan default
        }
        throw new Error(message);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Customer_Profiles_${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast("Ekspor Excel berhasil", "success");
    } catch (error: any) {
      if (!isUnauthorizedApiError(error)) {
        console.error("Export Excel error:", error);
        toast(error.message || t.common.errorSystem, "error");
      }
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredProfiles = profiles.filter((doc) => {
    const isWapu = doc.wapu_status;
    const isTabMatch =
      activeTab === "all" ||
      (activeTab === "wapu" && isWapu) ||
      (activeTab === "non_wapu" && !isWapu);
    if (!isTabMatch) return false;
    const query = searchQuery.toLowerCase();
    if (!query) return true;
    return (
      doc.document_number?.toLowerCase().includes(query) ||
      doc.customer_name?.toLowerCase().includes(query)
    );
  });

  return (
    <div className={`min-h-screen flex relative font-inter overflow-x-hidden transition-colors duration-500 ${theme === "dark" ? "bg-[#020617] text-white" : "bg-slate-50 text-slate-900"
      }`}>
      <style dangerouslySetInnerHTML={{
        __html: `
        @media print {
          @page { size: A4 landscape; margin: 10mm 15mm; }
          body { background: white !important; color: black !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .print-hidden { display: none !important; }
          
          /* Professional Table Styles */
          table { border-collapse: collapse !important; width: 100% !important; border: 2px solid black !important; margin-top: 5mm; table-layout: auto !important; }
          th, td { border: 1px solid black !important; padding: 3mm 4mm !important; color: black !important; font-size: 10pt !important; line-height: 1.4; }
          th { background-color: #f2f2f2 !important; font-weight: bold !important; text-transform: uppercase !important; border-bottom: 2px solid black !important; }
          
          /* Print Layout Classes */
          .print-header { display: flex !important; width: 100% !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; border-bottom: 2px solid black !important; padding-bottom: 5mm !important; margin-bottom: 5mm !important; }
          .print-logo { width: 100px !important; height: auto !important; }
          .print-title-area { text-align: center !important; flex: 1 !important; }
          .print-title { font-size: 18pt !important; font-weight: 900 !important; margin: 0 !important; text-transform: uppercase !important; }
          .print-subtitle { font-size: 12pt !important; font-weight: bold !important; margin: 4px 0 0 0 !important; text-transform: uppercase; letter-spacing: 2px; }
          .print-meta { font-size: 9pt !important; text-align: right !important; }
          
          /* Hide UI-specific containers & Force Full Width */
          .registry-container { border: none !important; box-shadow: none !important; border-radius: 0 !important; width: 100% !important; max-width: none !important; margin: 0 !important; padding: 0 !important; }
          main { padding: 0 !important; margin: 0 !important; width: 100% !important; max-width: none !important; }
          .registry-header-ui { display: none !important; }
          .empty-state-ui { display: none !important; }
          .print-empty-row { display: table-row !important; }
          .print-col-hide { display: none !important; }
        }
        
        /* Screen only */
        .print-header { display: none; }
        .print-empty-row { display: none; }
      `}} />
      <Sidebar />

      <div className={`flex-1 flex flex-col transition-all duration-500 min-h-screen relative print:ml-0 print:w-full print:p-0 ${isSidebarCollapsed ? "sm:ml-20" : "sm:ml-72"
        }`}>
        <div className="sticky top-0 z-[40] print:hidden">
          <Navbar />
        </div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 animate-card-enter print:p-0 print:m-0">
          <div className="flex flex-col space-y-6">

            {/* Breadcrumbs & Title Section */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 print:hidden">
              <div className="flex items-center space-x-4 shrink-0 w-full xl:w-auto">
                <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-2xl shadow-teal-600/20 group hover:rotate-6 transition-all duration-500">
                  <Building2 size={24} />
                </div>
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <Link href="/" className="text-[10px] font-black text-slate-400 hover:text-teal-500 transition-colors uppercase tracking-widest">{t.common.home}</Link>
                    <ChevronRight size={10} className="text-slate-500" />
                    <span className="text-[10px] font-black text-teal-600 uppercase tracking-widest">{t.sidebar.customerProfile}</span>
                  </div>
                  <h2 className={`text-2xl font-black tracking-tight leading-none mb-3 ${theme === "dark" ? "text-white" : "text-slate-900"
                    }`}>Profil Pelanggan</h2>
                  <div className="flex items-center">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full border ${theme === 'dark' ? 'bg-teal-500/10 border-teal-500/20' : 'bg-teal-50 border-teal-100'}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mr-2 animate-pulse"></span>
                      <span className={`text-[9px] font-black uppercase tracking-widest ${theme === 'dark' ? 'text-teal-400' : 'text-teal-600'}`}>{t.customerProfile.protocol}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap xl:flex-nowrap items-center gap-4 w-full xl:w-auto">
                <button onClick={fetchProfiles} className="p-4 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 text-slate-500 rounded-2xl border border-slate-200 dark:border-white/5 transition-all active:scale-95 shadow-sm shrink-0">
                  <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                </button>

                <div className="flex-1 w-full xl:w-auto relative group shrink-0 min-w-[200px]">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-teal-500 transition-colors" />
                  <input id="field-8k08n" name="field-8k08n"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.common.searchEntity}
                    className="w-full pl-12 pr-4 py-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-2xl text-sm font-bold text-slate-700 dark:text-white placeholder:text-slate-500 focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500/30 transition-all outline-none shadow-sm"
                  />
                </div>

                <div className="flex items-center gap-3 w-full xl:w-auto overflow-x-auto pb-2 xl:pb-0 custom-scrollbar shrink-0">
                  <ExportPrintActions onExport={handleExportExcel} onPrint={handlePrint} />

                  <Link href="/customer-profile/create" className="px-6 py-4 bg-slate-900 dark:bg-teal-600 hover:bg-black dark:hover:bg-teal-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl shadow-slate-900/10 active:scale-95 flex items-center shrink-0">
                    <Plus size={18} className="mr-2 text-teal-400 dark:text-white" /> {t.customerProfile.addDocument}
                  </Link>
                </div>
              </div>
            </div>

            {/* Summary Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden">
              {[
                { label: t.customerProfile.totalEntities, value: profiles.length, icon: Database, color: "blue", delay: "0" },
                { label: t.customerProfile.wapuCategory, value: profiles.filter(p => p.wapu_status).length, icon: FileCheck, color: "teal", delay: "100ms" },
                { label: t.customerProfile.nonWapuCategory, value: profiles.filter(p => !p.wapu_status).length, icon: FileX, color: "rose", delay: "200ms" },
              ].map((stat, i) => {
                const accentClasses = getAccentColorClasses(stat.color);
                return (
                  <div key={i}
                    style={{ animationDelay: stat.delay }}
                    className={`p-5 rounded-2xl border transition-all duration-500 hover:-translate-y-2 animate-in fade-in slide-in-from-bottom-4 fill-mode-both ${theme === "dark"
                      ? "bg-white/5 border-white/5 shadow-2xl hover:bg-white/10"
                      : "bg-white border-slate-200 shadow-sm hover:shadow-xl hover:shadow-blue-900/5 hover:border-teal-500/30"
                      }`}>
                    <div className="flex items-center justify-between">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${accentClasses}`}>
                        <stat.icon size={20} />
                      </div>
                      <span className="text-xl font-black tracking-tighter">{stat.value}</span>
                    </div>
                    <p className="mt-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.label}</p>
                  </div>
                );
              })}
            </div>

            {error && (
              <div className={`rounded-2xl border px-5 py-4 shadow-sm print:hidden ${theme === 'dark'
                ? 'bg-rose-500/10 border-rose-500/20 text-rose-200'
                : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.35em]">{t.common.errorLoad}</p>
                    <p className="mt-1 text-sm leading-relaxed">{error}</p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchProfiles}
                    className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-white transition-colors hover:bg-rose-500"
                  >
                    {t.common.retry}
                  </button>
                </div>
              </div>
            )}

            {/* Filter Tabs */}
            <div className="flex p-1.5 bg-slate-200/50 dark:bg-white/5 rounded-2xl w-fit print:hidden shadow-inner">
              {[
                { id: "all", label: t.customerProfile.allArchives, icon: Database },
                { id: "wapu", label: t.customerProfile.wapu, icon: FileCheck },
                { id: "non_wapu", label: t.customerProfile.nonWapu, icon: FileX },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`flex items-center px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${activeTab === tab.id
                    ? "bg-white dark:bg-white/10 text-teal-600 dark:text-teal-400 shadow-sm"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/5"
                    }`}
                >
                  <tab.icon size={14} className="mr-2" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Matrix Table Area */}
            <div className={`overflow-hidden rounded-2xl border transition-all duration-500 registry-container ${theme === "dark"
              ? "bg-slate-900/40 border-white/5 shadow-xl"
              : "bg-white border-slate-200 shadow-sm"
              }`}>
              {/* Professional Print Header */}
              <div className="print-header">
                <img src="/assets/img/sabda-logo.png" alt="Logo" width={80} height={80} className="print-logo" />
                <div className="print-title-area">
                  <h1 className="print-title">PT. ALTRAK 1978 - BANJARMASIN</h1>
                  <h2 className="print-subtitle">BASIS DATA PROFIL PELANGGAN</h2>
                </div>
                <div className="print-meta">
                  <p>Printed Date: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                  <p>Page: 1 of 1</p>
                </div>
              </div>

              <div className="relative h-24 bg-[#0f172a] registry-header-ui print:hidden flex flex-col items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.1),transparent_70%)]"></div>
                <h2 className="relative z-10 text-xl md:text-2xl font-black text-white tracking-[0.3em] text-center px-4">
                  PT. ALTRAK 1978 - BANJARMASIN
                </h2>
                <div className="relative z-10 flex items-center mt-2">
                  <div className="h-px w-12 bg-gradient-to-r from-transparent to-blue-500/50"></div>
                  <span className="mx-4 text-[10px] font-black text-blue-400 uppercase tracking-[0.4em]">Basis Data Profil Pelanggan</span>
                  <div className="h-px w-12 bg-gradient-to-l from-transparent to-blue-500/50"></div>
                </div>
              </div>

              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full border-collapse print:border print:border-black">
                  <thead>
                    <tr className={`${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100'} border-b print:bg-slate-100 print:border-black`}>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] w-16 border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.no}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.date}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.docNo}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.customer}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.remark}</th>
                      <th className="px-6 py-3 text-center text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] print:hidden print-col-hide">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${theme === 'dark' ? 'divide-white/5' : 'divide-slate-50'} print:divide-black print:divide-y`}>
                    {isLoading ? (
                      <tr>
                        <td colSpan={6} className="py-32">
                          <div className="flex flex-col items-center justify-center">
                            <RefreshCw size={48} className="text-teal-500 animate-spin mb-4" />
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">{t.customerProfile.loading}</p>
                          </div>
                        </td>
                      </tr>
                    ) : filteredProfiles.length === 0 ? (
                      <>
                        <tr className="empty-state-ui">
                          <td colSpan={6} className="py-32">
                            <div className="flex flex-col items-center justify-center">
                              <div className={`w-20 h-20 rounded-3xl mb-6 flex items-center justify-center ${theme === 'dark' ? 'bg-white/5 text-slate-700' : 'bg-slate-50 text-slate-200'}`}>
                                <Database size={48} className="animate-pulse" />
                              </div>
                              <p className={`text-xs font-black uppercase tracking-[0.3em] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>{t.customerProfile.noDataSector}</p>
                            </div>
                          </td>
                        </tr>
                        <tr className="print-empty-row">
                          <td colSpan={5} className="py-10 text-center text-slate-500 italic">
                            {t.common.noData}
                          </td>
                        </tr>
                      </>
                    ) : (
                      filteredProfiles.map((doc, idx) => (
                        <tr key={doc.id} className={`group transition-all duration-300 ${theme === 'dark' ? 'hover:bg-white/[0.02]' : 'hover:bg-teal-50/50'}`}>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <span className="text-xs font-black text-slate-400 print:text-black">{idx + 1}</span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <span className={`text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'} print:text-black`}>
                              {formatDate(doc.created_at)}
                            </span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <span className="text-xs font-black text-teal-500 group-hover:scale-105 inline-block transition-transform print:text-black">{doc.document_number || "-"}</span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <div className="flex items-center">
                              <span className={`text-xs font-black uppercase ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'} print:text-black`}>
                                {doc.customer_name || "Entitas Tidak Diketahui"}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <span className={`text-xs font-bold truncate max-w-[200px] inline-block ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'} print:text-black print:whitespace-normal print:max-w-none`}>
                              {doc.nature_of_business || "---"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center print:hidden print-col-hide">
                            <div className="flex items-center justify-center space-x-2">
                              <Link href={`/customer-profile/detail?id=${doc.id}&mode=view`} className={`w-9 h-9 rounded-xl transition-all flex items-center justify-center group/btn shadow-sm ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-teal-600 hover:text-white' : 'bg-slate-100 text-slate-400 hover:bg-teal-600 hover:text-white'}`} title={t.common.view}>
                                <Eye size={16} />
                              </Link>
                              <Link href={`/customer-profile/detail?id=${doc.id}&mode=edit`} className={`w-9 h-9 rounded-xl transition-all flex items-center justify-center group/btn shadow-sm ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-blue-600 hover:text-white' : 'bg-slate-100 text-slate-400 hover:bg-blue-600 hover:text-white'}`} title={t.common.edit}>
                                <Edit3 size={16} />
                              </Link>
                              <button onClick={() => handleDelete(doc.id)} className={`w-9 h-9 rounded-xl transition-all flex items-center justify-center group/btn shadow-sm ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-rose-600 hover:text-white' : 'bg-slate-100 text-slate-400 hover:bg-rose-600 hover:text-white'}`} title={t.common.delete}>
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </main>
      </div>

      {/* Professional Global Print Styles */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @media print {
          @page { size: A4 landscape; margin: 10mm 15mm; }
          body { background: white !important; color: black !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .print-hidden, .print\\:hidden { display: none !important; }
          
          /* Professional Table Styles */
          table { border-collapse: collapse !important; width: 100% !important; border: 2px solid black !important; margin-top: 5mm; table-layout: auto !important; }
          th, td { border: 1px solid black !important; padding: 3mm 4mm !important; color: black !important; font-size: 10pt !important; line-height: 1.4; }
          th { background-color: #f2f2f2 !important; font-weight: bold !important; text-transform: uppercase !important; border-bottom: 2px solid black !important; }
          
          /* Print Header Styles */
          .print-header { display: flex !important; width: 100% !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; border-bottom: 2px solid black !important; padding-bottom: 5mm !important; margin-bottom: 5mm !important; }
          .print-logo { width: 100px !important; height: auto !important; }
          .print-title-area { text-align: center !important; flex: 1 !important; }
          .print-title { font-size: 18pt !important; font-weight: 900 !important; margin: 0 !important; text-transform: uppercase !important; }
          .print-subtitle { font-size: 12pt !important; font-weight: bold !important; margin: 4px 0 0 0 !important; text-transform: uppercase; letter-spacing: 2px; }
          .print-meta { font-size: 9pt !important; text-align: right !important; }
          
          /* Force Full Width & Center */
          .registry-container { border: none !important; box-shadow: none !important; border-radius: 0 !important; width: 100% !important; max-width: none !important; margin: 0 !important; padding: 0 !important; }
          main { padding: 0 !important; margin: 0 !important; width: 100% !important; max-width: none !important; }
          .sm\\:ml-20, .sm\\:ml-72, .ml-20, .ml-72 { margin-left: 0 !important; }
          aside, nav { display: none !important; }
          
          /* UI Cleanup */
          .registry-header-ui, .empty-state-ui, .print-col-hide { display: none !important; }
          .print-empty-row { display: table-row !important; }
        }
        
        /* Screen only */
        .print-header, .print-empty-row { display: none; }
      `}} />
    </div>
  );
}
