"use client";

import { useState, useEffect, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { ExportPrintActions } from "@/features/shared/toolbar/ExportPrintActions";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import { useLanguage } from "@/context/LanguageContext";
import { formatDate } from "@/lib/utils";
import { getAccentColorClasses } from "@/lib/tailwindHelpers";
import Link from "next/link";
import {
  FileText,
  Search,
  Plus,
  Eye,
  RefreshCw,
  ShieldCheck,
  Clock,
  ChevronRight,
  Database,
  Zap,
  Edit3,
  Trash2
} from "lucide-react";
import Image from "next/image";
import { apiClient, isUnauthorizedApiError } from "@/lib/api-client";
import { downloadCsv } from "@/features/iom/services/exportCsv";
import { useToast } from "@/context/ToastContext";

interface IOMDocument {
  id: number;
  date: string;
  ref: string;
  subject: string;
  recipient: string;
  type: "General" | "Credit Limit" | "Service Parts" | "Kalibrasi";
  status: string;
  detailUrl: string;
}

export default function IomManagementPage() {
  const [documents, setDocuments] = useState<IOMDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const { t } = useLanguage();
  const { toast } = useToast();

  const fetchDocuments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const results = await Promise.allSettled([
        apiClient("/api/iom"),
        apiClient("/api/iom/credit-limit"),
        apiClient("/api/service-parts"),
        apiClient("/api/service-kalibrasi")
      ]);

      let allDocs: IOMDocument[] = [];

      // Helper to process results
      const processResult = async (res: PromiseSettledResult<Response>, type: string, detailUrlPrefix: string) => {
        if (res.status === "fulfilled" && res.value.ok) {
          const json = await res.value.json();
          const data = (json.data || []).map((d: any) => ({
            id: d.id,
            date: d.created_at || d.date,
            ref: d.ref,
            subject: (d.subject || d.description || d.remark || `Memo ${type}`) + (d.customer ? ` ${d.customer}` : ""),
            recipient: d.to_department || d.customer || d.to,
            type: type,
            status: d.status || "Approved",
            detailUrl: `${detailUrlPrefix}${d.id}`
          }));
          allDocs = [...allDocs, ...data];
        }
      };

      await processResult(results[0], "General", "/iom/detail?id=");
      await processResult(results[1], "Credit Limit", "/iom/credit-limit/detail?id=");
      await processResult(results[2], "Service Parts", "/iom/service-parts/detail?id=");
      await processResult(results[3], "Kalibrasi", "/iom/service-kalibrasi/detail?id=");

      // Sort by document number ascending
      allDocs.sort((a, b) => (a.ref || "").localeCompare(b.ref || "", undefined, { numeric: true, sensitivity: 'base' }));

      setDocuments(allDocs);
    } catch (err: any) {
      if (!isUnauthorizedApiError(err)) {
        console.error("Error fetching IOM data:", err);
        setError(err.message || t.dailyReport.errorSystem);
      }
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    setMounted(true);
    fetchDocuments();
  }, [fetchDocuments]);

  if (!mounted) return null;

  const handleExportExcel = () => {
    if (documents.length === 0) return toast(t.common.noData, "error");
    const headers = [t.table.no, t.table.date, t.table.docNo, "Type", t.table.customer, t.table.remark, t.table.status];

    const rows = [
      headers,
      ...filteredDocs.map((p, i) => [
        i + 1,
        p.date?.split("T")[0] || "---",
        p.ref || "---",
        p.type,
        p.recipient || "---",
        p.subject || "---",
        p.status || "Draft"
      ])
    ];

    downloadCsv(`IOM_Master_Registry_${new Date().toISOString().split('T')[0]}.csv`, rows);
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredDocs = documents.filter((doc) => {
    const query = searchQuery.toLowerCase();
    return (
      doc.ref?.toLowerCase().includes(query) ||
      doc.subject?.toLowerCase().includes(query) ||
      doc.recipient?.toLowerCase().includes(query) ||
      doc.type?.toLowerCase().includes(query)
    );
  });

  return (
    <div className={`min-h-screen flex relative font-inter overflow-x-hidden transition-colors duration-500 ${theme === "dark" ? "bg-[#020617] text-white" : "bg-slate-50 text-slate-900"
      }`}>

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
                  <FileText size={24} />
                </div>
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <Link href="/" className="text-[10px] font-black text-slate-400 hover:text-indigo-500 transition-colors uppercase tracking-widest">{t.common.home}</Link>
                    <ChevronRight size={10} className="text-slate-500" />
                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{t.iom.management}</span>
                  </div>
                  <h2 className={`text-2xl font-black tracking-tight leading-none mb-3 ${theme === "dark" ? "text-white" : "text-slate-900"
                    }`}>IOM DATABASE</h2>
                  <div className="flex items-center">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full border ${theme === 'dark' ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-indigo-50 border-indigo-100'}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-2 animate-pulse"></span>
                      <span className={`text-[9px] font-black uppercase tracking-widest ${theme === 'dark' ? 'text-indigo-400' : 'text-indigo-600'}`}>Integrated Communications Matrix</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
                <button onClick={fetchDocuments} className="p-4 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 text-slate-500 rounded-2xl border border-slate-200 dark:border-white/5 transition-all active:scale-95 shadow-sm">
                  <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                </button>

                <div className="flex-1 xl:flex-none relative group">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                  <input id="field-0wbg5" name="field-0wbg5"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.navbar.searchPlaceholder}
                    className="w-full xl:w-64 pl-12 pr-4 py-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-2xl text-sm font-bold text-slate-700 dark:text-white placeholder:text-slate-500 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/30 transition-all outline-none shadow-sm"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <ExportPrintActions onExport={handleExportExcel} onPrint={handlePrint} />
                </div>
              </div>
            </div>

            {/* Summary Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 print:hidden">
              {[
                { label: "Total Documents", value: documents.length, icon: FileText, color: "indigo" },
                { label: "Credit Limit IOM", value: documents.filter(d => d.type === 'Credit Limit').length, icon: ShieldCheck, color: "emerald" },
                { label: "Service Memo IOM", value: documents.filter(d => d.type === 'Service Parts' || d.type === 'Kalibrasi').length, icon: Clock, color: "orange" },
                { label: "General IOM", value: documents.filter(d => d.type === 'General').length, icon: Zap, color: "blue" },
              ].map((stat, i) => {
                const accentClasses = getAccentColorClasses(stat.color);
                return (
                  <div
                    key={i}
                    className={`p-5 rounded-2xl border transition-all duration-500 animate-in fade-in zoom-in-95 fill-mode-both ${theme === 'dark' ? 'bg-white/5 border-white/5 hover:bg-white/10' : 'bg-white border-slate-100 hover:border-indigo-200 shadow-sm hover:shadow-xl'}`}
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-4 rounded-2xl ${accentClasses}`}>
                        <stat.icon size={24} />
                      </div>
                      <span className={`text-xl font-black ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                        {isLoading ? "..." : stat.value}
                      </span>
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{stat.label}</p>
                  </div>
                );
              })}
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
                  <h2 className="print-subtitle">MASTER REGISTRY - INTER OFFICE MEMORANDUM</h2>
                </div>
                <div className="print-meta">
                  <p>Printed Date: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                  <p>Page: 1 of 1</p>
                </div>
              </div>

              <div className="relative h-24 bg-[#0f172a] flex flex-col items-center justify-center overflow-hidden registry-header-ui print:hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.1),transparent_70%)]"></div>
                <h2 className="relative z-10 text-xl md:text-2xl font-black text-white tracking-[0.3em] text-center px-4">
                  PT. ALTRAK 1978 - BANJARMASIN
                </h2>
                <div className="relative z-10 flex items-center mt-2">
                  <div className="h-px w-12 bg-gradient-to-r from-transparent to-indigo-500/50"></div>
                  <span className="mx-4 text-[10px] font-black text-indigo-400 uppercase tracking-[0.4em]">Integrated IOM Master Registry</span>
                  <div className="h-px w-12 bg-gradient-to-l from-transparent to-indigo-500/50"></div>
                </div>
              </div>

              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={`${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100'} border-b print:bg-slate-100`}>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest w-16 border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.no}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.date}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.docNo}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">Type</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.customer}</th>
                      <th className="px-6 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest border-r border-slate-200/50 dark:border-white/5 print:text-black print:border-black">{t.table.remark}</th>
                      <th className="px-6 py-3 text-center text-[9px] font-black text-slate-400 uppercase tracking-widest print:text-black print:border-black print-col-hide">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${theme === 'dark' ? 'divide-white/5' : 'divide-slate-50'} print:divide-black`}>
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="py-32">
                          <div className="flex flex-col items-center justify-center">
                            <RefreshCw size={48} className="text-indigo-500 animate-spin mb-4" />
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Merging Registry Data...</p>
                          </div>
                        </td>
                      </tr>
                    ) : filteredDocs.length === 0 ? (
                      <>
                        <tr className="empty-state-ui">
                          <td colSpan={7} className="py-32">
                            <div className="flex flex-col items-center justify-center">
                              <div className={`w-20 h-20 rounded-3xl mb-6 flex items-center justify-center ${theme === 'dark' ? 'bg-white/5 text-slate-700' : 'bg-slate-50 text-slate-200'}`}>
                                <Database size={48} className="animate-pulse" />
                              </div>
                              <p className={`text-xs font-black uppercase tracking-[0.3em] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>{t.dashboard.noData}</p>
                            </div>
                          </td>
                        </tr>
                        <tr className="print-empty-row">
                          <td colSpan={6} className="py-10 text-center text-slate-500 italic">
                            {t.dashboard.noData}
                          </td>
                        </tr>
                      </>
                    ) : (
                      filteredDocs.map((doc, idx) => (
                        <tr
                          key={`${doc.type}-${doc.id}`}
                          className={`group transition-all duration-300 ${theme === 'dark' ? 'hover:bg-white/[0.02]' : 'hover:bg-indigo-50/50'} print:hover:bg-transparent`}
                        >
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <span className="text-xs font-black text-slate-400 print:text-black">{idx + 1}</span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <span className={`text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'} print:text-black`}>
                              {formatDate(doc.date)}
                            </span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <span className="text-xs font-black text-indigo-600 group-hover:scale-105 inline-block transition-transform">{doc.ref || "---"}</span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <div className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider ${doc.type === 'Credit Limit' ? 'bg-emerald-500/10 text-emerald-500' :
                                doc.type === 'Service Parts' ? 'bg-blue-500/10 text-blue-500' :
                                  doc.type === 'Kalibrasi' ? 'bg-violet-500/10 text-violet-500' :
                                    'bg-slate-500/10 text-slate-500'
                              }`}>
                              {doc.type}
                            </div>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <span className={`text-xs font-black uppercase ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'} print:text-black`}>
                              {doc.recipient || "---"}
                            </span>
                          </td>
                          <td className="px-6 py-4 border-r border-slate-100/50 dark:border-white/5 print:border-black">
                            <span className={`text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'} print:text-black truncate max-w-xs block`}>
                              {doc.subject || "---"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center print:hidden print-col-hide">
                            <div className="flex items-center justify-center space-x-2">
                              <Link href={doc.detailUrl} className={`w-9 h-9 rounded-xl transition-all flex items-center justify-center group/btn shadow-sm ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-indigo-600 hover:text-white' : 'bg-slate-100 text-slate-400 hover:bg-indigo-600 hover:text-white'}`}>
                                <Eye size={16} />
                              </Link>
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
