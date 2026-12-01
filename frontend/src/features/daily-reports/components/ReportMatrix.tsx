"use client";

import React from "react";
import Image from "next/image";
import { formatDate, formatCurrency } from "@/lib/utils";
import { useTheme } from "next-themes";
import { useLanguage } from "@/context/LanguageContext";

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

interface ReportMatrixProps {
  groupedDocs: Record<string, DailyReportDoc[]>;
  sortedCustomers: string[];
  isLoading: boolean;
  totalAmount: number;
  todayStr: string;
  selectedIds: number[];
  onToggleSelect: (id: number) => void;
  onSelectGroup: (customer: string, isSelected: boolean) => void;
  onRevertVerification: (id: number) => void;
}

export const ReportMatrix: React.FC<ReportMatrixProps> = ({
  groupedDocs,
  sortedCustomers,
  isLoading,
  totalAmount,
  todayStr,
  selectedIds,
  onToggleSelect,
  onSelectGroup,
  onRevertVerification
}) => {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const { t } = useLanguage();
  const [mounted, setMounted] = React.useState(false);
  const [currentDate, setCurrentDate] = React.useState("");

  React.useEffect(() => {
    setMounted(true);
    setCurrentDate(new Date().toLocaleDateString('id-ID'));
  }, []);

  if (!mounted) return null;

  return (
    <div className={`w-full transition-all duration-500 registry-container rounded-2xl border overflow-hidden ${theme === 'dark' ? 'bg-slate-900/40 border-white/5 shadow-xl' : 'bg-white border-slate-200 shadow-sm'
      }`}>

      {/* ===== PRINT HEADER (Hidden on Screen) ===== */}
      {/* Full centered header for print/PDF output */}
      <div className="hidden print:block w-full pb-4 mb-2 border-b-2 border-black">
        <div className="flex items-center justify-between">
          {/* Logo kiri */}
          <div className="w-32 shrink-0">
            <Image src="/assets/img/sabda-logo.png" alt="Altrak Logo" width={120} height={50} className="object-contain" />
          </div>

          {/* Judul tengah */}
          <div className="flex-1 text-center">
            <h1 className="text-lg font-black uppercase tracking-tight leading-none mb-0.5">PT. ALTRAK 1978 - Banjarmasin</h1>
            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-500">PSO Report to SI</p>
            <p className="text-[8px] font-bold text-gray-400 mt-0.5 uppercase tracking-widest">{t.dailyReport.reportPeriod}</p>
            <p className="text-sm font-black">{todayStr}</p>
          </div>

          {/* Spacer kanan (seimbangkan logo) */}
          <div className="w-32 shrink-0" />
        </div>
      </div>

      {/* ===== SCREEN HEADER BAR (Hidden on Print) ===== */}
      <div className="relative h-24 bg-[#064e3b] flex flex-col items-center justify-center overflow-hidden print:hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.1),transparent_70%)]"></div>
        <h2 className="relative z-10 text-xl md:text-2xl font-black text-white tracking-[0.3em] text-center px-4 uppercase">
          PT. ALTRAK 1978 - BANJARMASIN
        </h2>
        <div className="relative z-10 flex items-center mt-2">
          <div className="h-px w-12 bg-gradient-to-r from-transparent to-emerald-500/50"></div>
          <span className="mx-4 text-[10px] font-black text-emerald-400 uppercase tracking-[0.4em]">DAILY OPERATIONAL REPORT MATRIX</span>
          <div className="h-px w-12 bg-gradient-to-l from-transparent to-emerald-500/50"></div>
        </div>
      </div>

      {/* ===== PERIODE BAR (Screen only, date only) ===== */}
      <div className={`px-6 py-3 border-b flex items-center justify-center print:hidden ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-100'
        }`}>
        <p className={`text-sm font-black ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{todayStr}</p>
      </div>

      {/* Main Data Matrix */}
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full min-w-[800px] border-collapse">
          <thead>
            <tr className={`${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-100 border-slate-200'
              } border-b font-black text-[9px] uppercase tracking-widest text-slate-500 print:bg-slate-200 print:text-black`}>
              <th className="px-4 py-3 text-center w-12 border-r border-slate-200/50 dark:border-white/5 print:hidden">SEL</th>
              <th className="px-4 py-3 text-center w-10 border-r border-slate-200/50 dark:border-white/5 print:border-black">{t.pso.no}</th>
              <th className="px-4 py-3 text-left border-r border-slate-200/50 dark:border-white/5 print:border-black">{t.pso.psoNo}</th>
              <th className="px-4 py-3 text-center w-28 border-r border-slate-200/50 dark:border-white/5 print:border-black">{t.pso.date}</th>
              <th className="px-4 py-3 text-left border-r border-slate-200/50 dark:border-white/5 print:border-black">{t.pso.poNo}</th>
              <th className="px-4 py-3 text-left border-r border-slate-200/50 dark:border-white/5 print:border-black">{t.pso.customer}</th>
              <th className="px-4 py-3 text-center w-12 border-r border-slate-200/50 dark:border-white/5 print:border-black">{t.pso.top}</th>
              <th className="px-4 py-3 text-right w-20 border-r border-slate-200/50 dark:border-white/5 print:border-black">{t.pso.discount}</th>
              <th className="px-4 py-3 text-right w-36 border-r border-slate-200/50 dark:border-white/5 print:border-black">{t.pso.price}</th>
              <th className="px-4 py-3 text-center w-16 print:hidden">{t.pso.actions}</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${theme === 'dark' ? 'divide-white/5' : 'divide-slate-100'} print:divide-black text-[10px]`}>
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-24 text-center">
                  <div className="flex flex-col items-center justify-center opacity-40">
                    <div className={`w-12 h-12 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin mb-4`}></div>
                    <p className="font-black uppercase tracking-[0.3em] text-[10px]">{t.dailyReport.refreshingLedger}</p>
                  </div>
                </td>
              </tr>
            ) : sortedCustomers.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-32 text-center">
                  <div className="flex flex-col items-center justify-center animate-in fade-in zoom-in duration-700">
                    <div className={`w-24 h-24 rounded-[2.5rem] flex items-center justify-center mb-6 shadow-inner ${theme === "dark" ? "bg-white/5 text-slate-700" : "bg-slate-50 text-slate-200"
                      }`}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
                        <line x1="12" y1="10" x2="12" y2="16" />
                        <line x1="9" y1="13" x2="15" y2="13" />
                      </svg>
                    </div>
                    <h3 className={`text-sm font-black uppercase tracking-[0.3em] mb-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>{t.dailyReport.noData}</h3>
                    <p className="text-[10px] font-bold text-slate-400 max-w-[280px] mx-auto leading-relaxed">
                      {t.dailyReport.noRecords}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              (() => {
                let globalIdx = 0;
                return sortedCustomers.map((customer) => {
                  const docs = groupedDocs[customer];
                  const customerTotal = docs.reduce((sum, d) => sum + (d.amount || 0), 0);
                  const allSelected = docs.length > 0 && docs.every(d => selectedIds.includes(d.id));
                  const anySelected = docs.some(d => selectedIds.includes(d.id));
                  const isSelecting = selectedIds.length > 0;

                  return (
                    <React.Fragment key={customer}>
                      {/* Customer Group Header */}
                      <tr className={`${theme === 'dark' ? 'bg-slate-800/50' : 'bg-slate-100/50'} print:hidden border-y-2 border-slate-200/50 dark:border-white/10 print:border-black`}>
                        <td className="px-4 py-2 text-center border-r border-slate-100/50 dark:border-white/5 print:hidden">
                          <input
                            id={`select-group-${customer.replace(/\s+/g, '-').toLowerCase()}`}
                            name={`select-group-${customer.replace(/\s+/g, '-').toLowerCase()}`}
                            type="checkbox"
                            checked={allSelected}
                            onChange={(e) => onSelectGroup(customer, e.target.checked)}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                        </td>
                        {/* colSpan 7 untuk No, No PSO, Tanggal, No PO, Customer, TOP, Diskon */}
                        <td colSpan={7} className="px-4 py-2 text-left font-black text-[11px] text-slate-700 dark:text-slate-200 uppercase tracking-widest border-r border-slate-100/50 dark:border-white/5 print:border-black">
                          {customer} <span className="text-[9px] text-slate-400 font-bold ml-2 lowercase tracking-normal">({docs.length} items)</span>
                        </td>
                        <td className="px-4 py-2 text-right font-black text-[11px] text-emerald-700 dark:text-emerald-400 print:text-black border-r border-slate-100/50 dark:border-white/5 print:border-black">
                          {formatCurrency(customerTotal / 100).replace('Rp', '')}
                        </td>
                        {/* Aksi header placeholder (hidden on print) */}
                        <td className="print:hidden" />
                      </tr>

                      {/* Customer Documents */}
                      {docs.map((doc, idx) => {
                        const isSelected = selectedIds.includes(doc.id);
                        if (!isSelecting || isSelected) {
                          globalIdx++;
                        }
                        const displayIdx = isSelecting && !isSelected ? "" : globalIdx;
                        return (
                          <tr key={doc.id} className={`group transition-all duration-300 ${theme === 'dark' ? 'hover:bg-white/[0.02]' : 'hover:bg-emerald-50/30'
                            } ${isSelecting && !isSelected ? 'print:hidden opacity-30' : 'print:hover:bg-transparent'} font-bold`}>
                            <td className="px-4 py-2.5 text-center border-r border-slate-100/50 dark:border-white/5 print:hidden">
                              <input
                                id={`select-doc-${doc.id}`}
                                name={`select-doc-${doc.id}`}
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => onToggleSelect(doc.id)}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                            </td>
                            <td className="px-4 py-2.5 text-center border-r border-slate-100/50 dark:border-white/5 print:border-black text-slate-400 print:text-black">{displayIdx}</td>
                            <td className="px-4 py-2.5 text-left border-r border-slate-100/50 dark:border-white/5 print:border-black font-black text-emerald-600">{doc.pso_no}</td>
                            <td className="px-4 py-2.5 text-center border-r border-slate-100/50 dark:border-white/5 print:border-black text-slate-500 print:text-black">{formatDate(doc.pso_date)}</td>
                            <td className="px-4 py-2.5 text-left border-r border-slate-100/50 dark:border-white/5 print:border-black text-slate-600 dark:text-slate-400 font-mono tracking-tighter uppercase">{doc.po_no}</td>
                            <td className="px-4 py-2.5 text-left border-r border-slate-100/50 dark:border-white/5 print:border-black text-slate-700 dark:text-slate-300">{doc.customer_name}</td>
                            <td className="px-4 py-2.5 text-center border-r border-slate-100/50 dark:border-white/5 print:border-black">{doc.top}d</td>
                            <td className="px-4 py-2.5 text-right border-r border-slate-100/50 dark:border-white/5 print:border-black text-slate-500 font-mono">{(doc.discount || 0).toFixed(1)}%</td>
                            <td className="px-4 py-2.5 text-right font-black text-slate-900 dark:text-white border-r border-slate-100/50 dark:border-white/5 print:border-black">{formatCurrency((doc.amount || 0) / 100).replace('Rp', '')}</td>
                            {/* Aksi: Batalkan Confirm — hanya untuk sistem, tidak muncul saat print */}
                            <td className="px-3 py-2.5 text-center print:hidden">
                              <button
                                title={t.dailyReport.confirmRevert}
                                onClick={() => onRevertVerification(doc.id)}
                                className={`inline-flex items-center justify-center w-7 h-7 rounded-lg transition-all duration-200 ${theme === 'dark'
                                    ? 'bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 hover:text-rose-300'
                                    : 'bg-rose-50 hover:bg-rose-100 text-rose-500 hover:text-rose-700'
                                  }`}
                              >
                                {/* Undo / cancel icon */}
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                                  <path d="M3 7v6h6" />
                                  <path d="M3 13C5.333 7.333 21 5 21 13c0 4-2 7-7 7" />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                });
              })()
            )}

            {/* Screen Grand Total Row */}
            <tr className={`${theme === 'dark' ? 'bg-emerald-500/10' : 'bg-emerald-50'
              } border-t-2 border-slate-200 dark:border-white/10 font-black text-[12px] print:hidden`}>
              <td colSpan={8} className="px-4 py-4 text-right uppercase tracking-widest text-emerald-700 dark:text-emerald-400 border-r border-slate-200/50 dark:border-white/5">{t.dailyReport.grandTotalLedger}</td>
              <td className="px-4 py-4 text-right text-emerald-900 dark:text-emerald-300 font-black text-[14px] border-r border-slate-100/50 dark:border-white/5">
                <span className="text-[9px] mr-1 opacity-50">IDR</span>
                {formatCurrency(totalAmount / 100).replace('Rp', '')}
              </td>
              <td className="print:hidden" />
            </tr>

            {/* Print Grand Total Row */}
            <tr className="hidden print:table-row bg-emerald-100 border-t-2 border-black font-black text-[12px]">
              <td colSpan={7} className="px-4 py-4 text-right uppercase tracking-widest text-emerald-700 border-r border-black">{t.dailyReport.grandTotalLedger}</td>
              <td className="px-4 py-4 text-right text-emerald-950 font-black text-[12px] border-r border-black">
                <span className="text-[9px] mr-1 opacity-50">IDR</span>
                {formatCurrency(totalAmount / 100).replace('Rp', '')}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Signature Cluster Area (Optimized for Print and Screen) */}
      <div className={`p-8 border-t ${theme === 'dark' ? 'bg-white/[0.01] border-white/5' : 'bg-slate-50/50 border-slate-100'
        } print:bg-transparent print:border-black print:mt-8`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className={`border-2 p-4 flex flex-col h-32 justify-between rounded-xl ${theme === 'dark' ? 'border-white/5 bg-white/5' : 'border-slate-200 bg-white'} print:border-black print:rounded-none`}>
            <p className="text-[9px] font-black uppercase underline tracking-widest text-slate-400 print:text-black">{t.dailyReport.sender}</p>
            <div className="text-[10px] font-bold">
              <p className={`uppercase ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Yenni Permata Sari</p>
              <p className="text-[8px] text-slate-400">Date: {currentDate}</p>
            </div>
          </div>
          <div className={`border-2 p-4 flex flex-col h-32 justify-between rounded-xl ${theme === 'dark' ? 'border-white/5 bg-white/5' : 'border-slate-200 bg-white'} print:border-black print:rounded-none`}>
            <p className="text-[9px] font-black uppercase underline tracking-widest text-slate-400 print:text-black">{t.dailyReport.receiver}</p>
            <div className="text-[10px] font-bold">
              <p className={`uppercase ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Astri / Indra</p>
              <p className="text-[8px] text-slate-400">Time: ............</p>
            </div>
          </div>
          <div className={`border-2 p-4 flex flex-col h-32 justify-between rounded-xl ${theme === 'dark' ? 'border-white/5 bg-white/5' : 'border-slate-200 bg-white'} print:border-black print:rounded-none`}>
            <p className="text-[9px] font-black uppercase underline tracking-widest text-slate-400 print:text-black">{t.dailyReport.knowing}</p>
            <div className="text-[10px] font-bold">
              <p className={`uppercase ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Akhmad Husairi</p>
            </div>
          </div>
          <div className={`border-2 p-4 flex flex-col h-32 justify-between rounded-xl ${theme === 'dark' ? 'border-white/5 bg-white/5' : 'border-slate-200 bg-white'} print:border-black print:rounded-none`}>
            <p className="text-[9px] font-black uppercase underline tracking-widest text-slate-400 print:text-black">{t.dailyReport.approving}</p>
            <div className="text-[10px] font-bold">
              <p className={`uppercase ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Martinda Taofik A.</p>
              <p className="text-[8px] text-slate-400">Date: {currentDate}</p>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
        @media print {
          /* Single page fit: auto expands to page 2 if data overflows */
          @page {
            size: A4 landscape;
            margin: 8mm 12mm;
          }
          body {
            background: white !important;
            color: black !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            font-size: 9px !important;
          }
          .registry-container {
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          table {
            border: 1px solid black !important;
            width: 100% !important;
            font-size: 8px !important;
          }
          th, td {
            border-color: black !important;
            color: black !important;
            padding: 3px 5px !important;
          }
          .print\\:hidden { display: none !important; }
          .print\\:block { display: block !important; }
          .print\\:flex { display: flex !important; }
          /* Allow table to break across pages naturally */
          tbody tr { page-break-inside: avoid; }
          tfoot, thead { display: table-header-group; }
        }
      `}} />
    </div>
  );
};
