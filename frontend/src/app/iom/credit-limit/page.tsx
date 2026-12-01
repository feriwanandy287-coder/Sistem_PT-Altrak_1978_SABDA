"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { ExportPrintActions } from "@/features/shared/toolbar/ExportPrintActions";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import { getAccentColorClasses } from "@/lib/tailwindHelpers";
import { downloadCsv } from "@/features/iom/services/exportCsv";
import {
  DollarSign,
  Search,
  RefreshCw,
  ChevronRight,
  ShieldCheck,
  FileText,
  User,
  CreditCard,
  Briefcase,
  Eye,
  Edit3,
  Trash2,
  Plus,
  TrendingUp,
  ShieldAlert,
  Database
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { isUnauthorizedApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";
import { useLanguage } from "@/context/LanguageContext";
import { useToast } from "@/context/ToastContext";

interface CreditLimit {
  id: number;
  date: string;
  created_at?: string;
  ref: string;
  customer: string;
  customer_code: string;
  subject?: string;
  requested_limit: number;
  remark?: string;
  status?: string;
}

export default function CreditLimitPage() {
  const [mounted, setMounted] = useState(false);
  const [data, setData] = useState<CreditLimit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const { t } = useLanguage();
  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient("/api/iom/credit-limit");
      if (res.ok) {
        const json = await res.json();
        const dataList = json.data || [];
        const sorted = [...dataList].sort((a: any, b: any) =>
          (a.ref || "").localeCompare(b.ref || "", undefined, { numeric: true, sensitivity: 'base' })
        );
        setData(sorted);
      } else {
        throw new Error(`${t.common.errorLoad}: ${res.statusText}`);
      }
    } catch (err: any) {
      if (!isUnauthorizedApiError(err)) {
        console.error("Error fetching credit limit:", err);
        setError(err.message || t.common.errorSystem);
      }
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    setMounted(true);
    fetchData();
  }, [fetchData]);

  if (!mounted) return null;

  const handleExportExcel = () => {
    if (data.length === 0) return toast(t.common.noData, "error");
    const headers = [t.table.no, t.table.date, t.table.docNo, t.table.customer, t.creditLimit.reqLimit, t.table.remark];

    const rows = [
      headers,
      ...filteredData.map((p, i) => [
        i + 1,
        p.date?.split("T")[0] || "---",
        p.ref || "---",
        p.customer || "N/A",
        p.requested_limit || "0",
        p.remark || "N/A"
      ])
    ];

    downloadCsv(`Credit_Limit_Export_${new Date().toISOString().split('T')[0]}.csv`, rows);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t.common.confirmDelete)) return;

    try {
      const res = await apiClient(`/api/iom/credit-limit/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchData();
        toast("Data berhasil dihapus", "success");
      } else {
        toast(t.common.deleteFailed, "error");
      }
    } catch (error: any) {
      console.error("Delete error:", error);
      toast(error.message || t.common.deleteFailed, "error");
    }
  };

  const filteredData = data.filter(item =>
    item.customer?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.ref?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

      <div className={`flex-1 flex flex-col transition-all duration-500 min-h-screen relative print:ml-0 print:w-full ${isSidebarCollapsed ? "sm:ml-20" : "sm:ml-72"
        }`}>
        <div className="sticky top-0 z-[40] print:hidden">
          <Navbar />
        </div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 animate-card-enter print:p-0">
          <div className="flex flex-col space-y-6">

            {/* Header Section */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 print:hidden">
              <div className="flex items-center space-x-4 shrink-0 w-full xl:w-auto">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-2xl shadow-indigo-600/20 group hover:rotate-6 transition-all duration-500">
                  <CreditCard size={24} />
                </div>
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <Link href="/" className="text-[10px] font-black text-slate-400 hover:text-indigo-500 transition-colors uppercase tracking-widest">{t.common.home}</Link>
                    <ChevronRight size={10} className="text-slate-500" />
                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{t.iom.management}</span>
                  </div>
                  <h2 className={`text-2xl font-black tracking-tight leading-none mb-3 ${theme === "dark" ? "text-white" : "text-slate-900"
                    }`}> {t.creditLimit.title} </h2>
                  <div className="flex items-center">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full border ${theme === 'dark' ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-indigo-50 border-indigo-100'}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-2 animate-pulse"></span>
                      <span className={`text-[9px] font-black uppercase tracking-widest ${theme === 'dark' ? 'text-indigo-400' : 'text-indigo-600'}`}>{t.creditLimit.authMatrix}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
                <button onClick={fetchData} className="p-4 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 text-slate-500 rounded-2xl border border-slate-200 dark:border-white/5 transition-all active:scale-95 shadow-sm" title={t.common.refresh}>
                  <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                </button>

                <div className="flex-1 xl:flex-none relative group">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                  <input id="field-6u2pb" name="field-6u2pb"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.common.searchEntity}
                    className="w-full xl:w-64 pl-12 pr-4 py-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-2xl text-sm font-bold text-slate-700 dark:text-white placeholder:text-slate-400 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/30 transition-all outline-none shadow-sm"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <ExportPrintActions onExport={handleExportExcel} onPrint={handlePrint} />

                  <Link href="/iom/credit-limit/create" className="px-8 py-4 bg-slate-900 dark:bg-indigo-600 hover:bg-black dark:hover:bg-indigo-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl shadow-slate-900/10 active:scale-95 flex items-center shrink-0">
                    <Plus size={18} className="mr-3 text-indigo-400 dark:text-white" /> {t.creditLimit.createMemo}
                  </Link>
                </div>
              </div>
            </div>

            {/* Summary Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden">
              {[
                { label: t.creditLimit.totalMemos, value: data.length, icon: FileText, color: "blue", delay: "0ms" },
                { label: t.creditLimit.highValue, value: data.filter(p => p.requested_limit > 500000000).length, icon: DollarSign, color: "emerald", delay: "100ms" },
                { label: t.creditLimit.awaitingReview, value: data.filter(p => !p.status).length, icon: ShieldCheck, color: "amber", delay: "200ms" },
              ].map((stat, i) => {
                const accentClasses = getAccentColorClasses(stat.color);
                return (
                  <div
                    key={i}
                    style={{ animationDelay: stat.delay }}
                    className={`p-5 rounded-2xl border transition-all duration-500 hover:-translate-y-2 animate-in fade-in slide-in-from-bottom-4 fill-mode-both ${theme === 'dark' ? 'bg-white/5 border-white/5 shadow-2xl hover:bg-white/10' : 'bg-white border-slate-200 shadow-sm hover:shadow-xl hover:shadow-indigo-900/5 hover:border-indigo-500/30'}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${accentClasses}`}>
                        <stat.icon size={24} />
                      </div>
                      <span className="text-xl font-black tracking-tighter">{stat.value}</span>
                    </div>
                    <p className="mt-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.label}</p>
                  </div>
                );
              })}
            </div>

            {/* Matrix Table */}
            <div className={`overflow-hidden rounded-2xl border transition-all duration-500 registry-container ${theme === "dark"
                ? "bg-slate-900/40 border-white/5 shadow-xl"
                : "bg-white border-slate-200 shadow-sm"
              }`}>
              {/* Professional Print Header */}
              <div className="print-header">
                <img src="/assets/img/sabda-logo.png" alt="Logo" width={80} height={80} className="print-logo" />
                <div className="print-title-area">
                  <h1 className="print-title">PT. ALTRAK 1978 - BANJARMASIN</h1>
                  <h2 className="print-subtitle">MASTER REGISTRY - CREDIT LIMIT MEMO</h2>
                </div>
                <div className="print-meta">
                  <p>Printed Date: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                  <p>Page: 1 of 1</p>
                </div>
              </div>

              <div className="relative h-24 bg-[#0f172a] registry-header-ui print:hidden flex flex-col items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(79,70,229,0.1),transparent_70%)]"></div>
                <h2 className="relative z-10 text-xl md:text-2xl font-black text-white tracking-[0.3em] text-center px-4">
                  PT. ALTRAK 1978 - BANJARMASIN
                </h2>
                <div className="relative z-10 flex items-center mt-2">
                  <div className="h-px w-12 bg-gradient-to-r from-transparent to-indigo-500/50"></div>
                  <span className="mx-4 text-[10px] font-black text-indigo-400 uppercase tracking-[0.4em]">IOM Credit Limit Matrix</span>
                  <div className="h-px w-12 bg-gradient-to-l from-transparent to-indigo-500/50"></div>
                </div>
              </div>

              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={`${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100'} border-b`}>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] w-16 border-r border-slate-200/50 dark:border-white/5">{t.table.no}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-r border-slate-200/50 dark:border-white/5">{t.table.date}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-r border-slate-200/50 dark:border-white/5">{t.table.docNo}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.customer}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.remark}</th>
                      <th className="px-6 py-3 text-center text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] print:hidden print-col-hide">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${theme === 'dark' ? 'divide-white/5' : 'divide-slate-50'}`}>
                    {isLoading ? (
                      <tr>
                        <td colSpan={6} className="py-32">
                          <div className="flex flex-col items-center justify-center">
                            <RefreshCw size={48} className="text-indigo-500 animate-spin mb-4" />
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">{t.dashboard.queryingLedger}</p>
                          </div>
                        </td>
                      </tr>
                    ) : filteredData.length === 0 ? (
                      <>
                        <tr className="empty-state-ui">
                          <td colSpan={6} className="py-32">
                            <div className="flex flex-col items-center justify-center">
                              <div className={`w-20 h-20 rounded-3xl mb-6 flex items-center justify-center ${theme === 'dark' ? 'bg-white/5 text-slate-700' : 'bg-slate-50 text-slate-200'}`}>
                                <DollarSign size={48} className="animate-pulse" />
                              </div>
                              <p className={`text-xs font-black uppercase tracking-[0.3em] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>{t.common.noRecordsFound}</p>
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
                      filteredData.map((item, idx) => (
                        <tr key={item.id} className={`group transition-all duration-300 ${theme === 'dark' ? 'hover:bg-white/[0.02]' : 'hover:bg-indigo-50/50'}`}>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5">
                            <span className="text-xs font-black text-slate-400">{idx + 1}</span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5">
                            <span className={`text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                              {formatDate(item.created_at || item.date)}
                            </span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5">
                            <span className="text-xs font-black text-indigo-500 group-hover:scale-105 inline-block transition-transform">{item.ref || "---"}</span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5">
                            <span className={`text-xs font-black uppercase ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                              {item.customer || "Unknown Entity"}
                            </span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5">
                            <span className={`text-xs font-bold truncate max-w-[300px] inline-block ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'} print:text-black print:whitespace-normal print:max-w-none`}>
                              {item.subject || "Permohonan Credit Limit"} {item.customer}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center print:hidden print-col-hide">
                            <div className="flex items-center justify-center space-x-2">
                              <Link href={`/iom/credit-limit/detail?id=${item.id}&mode=view`} className={`w-9 h-9 rounded-xl transition-all flex items-center justify-center group/btn shadow-sm ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-indigo-600 hover:text-white' : 'bg-slate-100 text-slate-400 hover:bg-indigo-600 hover:text-white'}`} title="View Dokument">
                                <Eye size={16} />
                              </Link>
                              <Link href={`/iom/credit-limit/detail?id=${item.id}&mode=edit`} className={`w-9 h-9 rounded-xl transition-all flex items-center justify-center group/btn shadow-sm ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-blue-600 hover:text-white' : 'bg-slate-100 text-slate-400 hover:bg-blue-600 hover:text-white'}`} title="Edit Dokument">
                                <Edit3 size={16} />
                              </Link>
                              <button onClick={() => handleDelete(item.id)} className={`w-9 h-9 rounded-xl transition-all flex items-center justify-center group/btn shadow-sm ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-rose-600 hover:text-white' : 'bg-slate-100 text-slate-400 hover:bg-rose-600 hover:text-white'}`} title="Delete Dokument">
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
