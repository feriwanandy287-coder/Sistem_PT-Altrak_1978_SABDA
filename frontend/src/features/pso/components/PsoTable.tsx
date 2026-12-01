"use client";

import React from "react";
import { PSODocument } from "@/types/pso";
import { formatDate, formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useTheme } from "next-themes";
import {
  CheckCircle2,
  Trash2,
  X,
  Save,
  Loader2,
  Clock,
  Layers,
  Search,
  Filter,
  ArrowUpAZ,
  ArrowDownZA,
  Check,
  ChevronDown,
  ShieldCheck
} from "lucide-react";
import { Input } from "@/components/ui/Input";
import { useLanguage } from "@/context/LanguageContext";

interface PsoTableProps {
  documents: PSODocument[];
  isLoading: boolean;
  selectedIds: number[];
  onToggleSelect: (id: number) => void;
  onSelectAll: (all: boolean) => void;
  onVerify: (id: number) => void;
  onDelete: (id: number) => void;
  editingId: number | null;
  onStartEdit: (doc: PSODocument) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  editData: Partial<PSODocument>;
  setEditData: (data: Partial<PSODocument>) => void;
  calculateDays: (date: string) => number;
  onQuickSaveRemark: (id: number, remark: string) => void;
}

const InlineRemarkEdit = ({ id, initialRemark, onSave, theme }: { id: number, initialRemark: string, onSave: (id: number, remark: string) => void, theme: string }) => {
  const { t } = useLanguage();
  const [val, setVal] = React.useState(initialRemark || "");
  const [isSaving, setIsSaving] = React.useState(false);
  const prevRemark = React.useRef(initialRemark);

  const handleBlur = async () => {
    if (val !== prevRemark.current) {
      setIsSaving(true);
      await onSave(id, val);
      prevRemark.current = val;
      setIsSaving(false);
    }
  };

  return (
    <div className="relative">
      <input
        id={`remark-${id}`}
        name={`remark-${id}`}
        value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
        className={`px-2 py-1.5 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-white/10 focus:border-blue-500 rounded-lg text-[10px] w-full min-w-[120px] max-w-[200px] outline-none transition-all ${isSaving ? 'opacity-50' : ''}`}
        placeholder={t.pso.remarkPlaceholder}
        title={t.pso.remarkTitle}
      />
      {isSaving && <Loader2 size={10} className="absolute right-2 top-1/2 -translate-y-1/2 animate-spin text-blue-500" />}
    </div>
  );
};

type SortConfig = {
  key: keyof PSODocument | null;
  direction: 'asc' | 'desc';
};

export const PsoTable: React.FC<PsoTableProps> = ({
  documents,
  isLoading,
  selectedIds,
  onToggleSelect,
  onSelectAll,
  onVerify,
  onDelete,
  editingId,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  editData,
  setEditData,
  calculateDays,
  onQuickSaveRemark
}) => {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const { t } = useLanguage();
  const [sortConfig, setSortConfig] = React.useState<SortConfig>({ key: null, direction: 'asc' });
  const [activeFilters, setActiveFilters] = React.useState<Record<string, any[]>>({});
  const [openFilter, setOpenFilter] = React.useState<string | null>(null);
  const [filterSearch, setFilterSearch] = React.useState("");
  const filterRef = React.useRef<HTMLDivElement>(null);

  // Click outside to close filter
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setOpenFilter(null);
        setFilterSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Process data: Apply Filters -> Apply Sort
  const processedData = React.useMemo(() => {
    let result = documents.map(d => ({ ...d, aging_days: calculateDays(d.pso_date) }));

    // Apply active filters
    Object.keys(activeFilters).forEach((key) => {
      const allowedValues = activeFilters[key];
      if (allowedValues.length > 0) {
        result = result.filter((doc) => {
          const val = key === 'days' ? doc.aging_days : doc[key as keyof typeof doc];
          return allowedValues.includes(val);
        });
      }
    });

    // Apply sort
    if (sortConfig.key) {
      result.sort((a: any, b: any) => {
        let aVal = sortConfig.key === 'days' ? a.aging_days : a[sortConfig.key!];
        let bVal = sortConfig.key === 'days' ? b.aging_days : b[sortConfig.key!];

        if (aVal === bVal) return 0;
        if (aVal === null || aVal === undefined) return 1;
        if (bVal === null || bVal === undefined) return -1;

        const comparison = aVal < bVal ? -1 : 1;
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      });
    }

    return result;
  }, [documents, sortConfig, activeFilters, calculateDays]);

  const grandTotal = React.useMemo(() => {
    return processedData.reduce((sum, doc) => sum + (doc.amount || 0), 0);
  }, [processedData]);

  // Helper to get unique values for a column
  const getUniqueValues = (key: string) => {
    const values = documents.map(d => key === 'days' ? calculateDays(d.pso_date) : d[key as keyof PSODocument]);
    return Array.from(new Set(values)).sort((a, b) => {
      if (typeof a === 'number' && typeof b === 'number') return a - b;
      return String(a).localeCompare(String(b));
    });
  };

  const toggleFilterValue = (key: string, value: any) => {
    setActiveFilters(prev => {
      const current = prev[key] || [];
      const exists = current.includes(value);
      if (exists) {
        return { ...prev, [key]: current.filter(v => v !== value) };
      } else {
        return { ...prev, [key]: [...current, value] };
      }
    });
  };

  const selectAllFilter = (key: string, values: any[]) => {
    setActiveFilters(prev => ({ ...prev, [key]: values }));
  };

  const clearFilter = (key: string) => {
    setActiveFilters(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSort = (key: keyof PSODocument, direction: 'asc' | 'desc') => {
    setSortConfig({ key, direction });
    setOpenFilter(null);
  };

  if (isLoading) {
    return (
      <div className={`py-24 text-center rounded-[2.5rem] border animate-pulse transition-colors duration-500 ${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-white border-slate-100 shadow-sm'
        }`}>
        <div className="relative inline-block mb-6">
          <div className="absolute inset-0 bg-blue-500/20 rounded-full animate-ping"></div>
          <div className="relative w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center">
            <Loader2 size={32} className="animate-spin text-blue-500" />
          </div>
        </div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">{t.pso.syncRegistry}</p>
      </div>
    );
  }

  const getAgingColor = (days: number) => {
    if (days > 90) return "bg-rose-500 text-white shadow-lg shadow-rose-500/20";
    if (days > 30) return "bg-amber-500 text-white shadow-lg shadow-amber-500/20";
    return "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20";
  };

  return (
    <div className={`overflow-x-auto custom-scrollbar rounded-xl border transition-all duration-500 ${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/50'
      }`}>
      <table className="w-full border-collapse">
        <thead>
          <tr className={`border-b transition-colors ${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-200'
            }`}>
            <th className="px-4 py-3 w-12">
              <input
                id="select-all-pso"
                name="selectAllPso"
                type="checkbox"
                onChange={(e) => onSelectAll(e.target.checked)}
                checked={documents.length > 0 && selectedIds.length === documents.filter(d => !d.is_verified).length}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
            </th>
            {/* Column Headers with Filter/Sort */}
            {[
              { label: t.pso.no, key: 'id' as any },
              { label: t.pso.psoNo, key: 'pso_no' },
              { label: t.pso.date, key: 'pso_date' },
              { label: t.pso.poNo, key: 'po_no' },
              { label: t.pso.customer, key: 'customer_name' },
              { label: t.pso.top, key: 'top', align: 'center' },
              { label: t.pso.discount, key: 'discount', align: 'center' },
              { label: t.pso.price, key: 'amount', align: 'right' },
              { label: t.pso.days, key: 'days', align: 'center' },
              { label: t.pso.remark, key: 'remark' },
            ].map((col) => (
              <th key={col.key} className={`px-4 py-3 text-[9px] font-black text-slate-400 uppercase tracking-widest relative group ${col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : 'text-left'
                }`}>
                <div className={`flex items-center space-x-1 cursor-pointer hover:text-blue-500 transition-colors ${col.align === 'center' ? 'justify-center' : col.align === 'right' ? 'justify-end' : 'justify-start'
                  }`} onClick={() => setOpenFilter(openFilter === col.key ? null : col.key)}>
                  <span>{col.label}</span>
                  {sortConfig.key === col.key ? (
                    sortConfig.direction === 'asc' ? <ArrowUpAZ size={10} className="text-blue-500" /> : <ArrowDownZA size={10} className="text-blue-500" />
                  ) : (
                    <ChevronDown size={8} className="opacity-40 group-hover:opacity-100 transition-all" />
                  )}
                  {activeFilters[col.key] && activeFilters[col.key].length > 0 && (
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 ml-1"></div>
                  )}
                </div>

                {/* Filter Popover */}
                {openFilter === col.key && (
                  <div ref={filterRef} className={`absolute top-full z-[100] mt-1 w-64 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] border animate-in fade-in zoom-in duration-200 ${theme === 'dark' ? 'bg-[#0f172a] border-white/10' : 'bg-white border-slate-200'
                    } ${col.align === 'right' ? 'right-0' : 'left-0'}`}>
                    <div className="p-3 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/5 rounded-t-2xl">
                      <button
                        onClick={() => handleSort(col.key, 'asc')}
                        className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all text-left ${sortConfig.key === col.key && sortConfig.direction === 'asc' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'hover:bg-blue-500 hover:text-white'
                          }`}
                      >
                        <ArrowUpAZ size={14} />
                        <span className="text-[10px] font-black uppercase tracking-widest">{t.pso.sortAsc}</span>
                      </button>
                      <button
                        onClick={() => handleSort(col.key, 'desc')}
                        className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all text-left mt-1 ${sortConfig.key === col.key && sortConfig.direction === 'desc' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'hover:bg-blue-500 hover:text-white'
                          }`}
                      >
                        <ArrowDownZA size={14} />
                        <span className="text-[10px] font-black uppercase tracking-widest">{t.pso.sortDesc}</span>
                      </button>
                    </div>

                    <div className="p-3">
                      <div className="relative mb-3">
                        <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          id={`filter-search-${col.key}`}
                          name={`filter-search-${col.key}`}
                          type="text"
                          placeholder={t.pso.searchValue}
                          value={filterSearch}
                          onChange={(e) => setFilterSearch(e.target.value)}
                          className={`w-full pl-8 pr-3 py-2 rounded-xl text-[10px] font-bold outline-none border transition-all ${theme === 'dark' ? 'bg-white/5 border-white/10 text-white focus:border-blue-500' : 'bg-slate-50 border-slate-100 text-slate-700 focus:border-blue-500'
                            }`}
                        />
                      </div>

                      <div className="max-h-48 overflow-y-auto custom-scrollbar space-y-0.5 px-1">
                        <label className="flex items-center space-x-3 px-2 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer group/item transition-colors">
                          <input
                            id={`filter-all-${col.key}`}
                            name={`filter-all-${col.key}`}
                            type="checkbox"
                            checked={!activeFilters[col.key] || activeFilters[col.key].length === 0}
                            onChange={(e) => e.target.checked ? clearFilter(col.key) : selectAllFilter(col.key, getUniqueValues(col.key))}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer focus:ring-blue-500"
                          />
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 group-hover/item:text-blue-500 transition-colors">{t.pso.selectAllFilter}</span>
                        </label>

                        {getUniqueValues(col.key)
                          .filter(val => String(val || '').toLowerCase().includes(filterSearch.toLowerCase()))
                          .map((val, i) => (
                            <label key={i} className="flex items-center space-x-3 px-2 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer group/item transition-colors">
                              <input
                                id={`filter-${col.key}-${i}`}
                                name={`filter-${col.key}-${i}`}
                                type="checkbox"
                                checked={activeFilters[col.key]?.includes(val) || false}
                                onChange={() => toggleFilterValue(col.key, val)}
                                className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer focus:ring-blue-500"
                              />
                              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 group-hover/item:text-blue-500 transition-colors truncate">
                                {col.key === 'pso_date' ? formatDate(val as string) :
                                  col.key === 'amount' ? formatCurrency((val as number) / 100).replace('Rp', '') :
                                    String(val || '-')}
                              </span>
                            </label>
                          ))
                        }
                      </div>
                    </div>

                    <div className="p-3 border-t border-slate-100 dark:border-white/5 flex justify-end space-x-2 bg-slate-50/30 dark:bg-white/5 rounded-b-2xl">
                      <Button variant="ghost" className="px-4 py-2 text-[10px] font-black uppercase tracking-widest h-auto rounded-xl" onClick={() => { clearFilter(col.key); setFilterSearch(""); }}>{t.pso.reset}</Button>
                      <Button variant="primary" className="px-5 py-2 text-[10px] font-black uppercase tracking-widest h-auto rounded-xl shadow-lg shadow-blue-600/20" onClick={() => { setOpenFilter(null); setFilterSearch(""); }}>{t.pso.apply}</Button>
                    </div>
                  </div>
                )}
              </th>
            ))}
            <th className="px-4 py-3 text-center text-[9px] font-black text-slate-400 uppercase tracking-widest">{t.pso.actions}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100/10">
          {processedData.map((doc, idx) => {
            const days = calculateDays(doc.pso_date);
            const isEditing = editingId === doc.id;

            const isCritical = days > 90;
            const isOverdue = days > 30;

            return (
              <tr key={doc.id} className={`group transition-all duration-300 ${doc.is_verified
                  ? 'opacity-40 grayscale bg-slate-50/50 dark:bg-transparent'
                  : isCritical
                    ? theme === 'dark' ? 'bg-rose-500/5 hover:bg-rose-500/10' : 'bg-rose-50/50 hover:bg-rose-50'
                    : theme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-blue-50/50'
                } ${isCritical && !doc.is_verified ? 'border-l-4 border-rose-500' : ''}`}>
                <td className="px-4 py-3 text-center">
                  {!doc.is_verified && (
                    <input
                      id={`select-pso-${doc.id}`}
                      name={`selectPso-${doc.id}`}
                      type="checkbox"
                      checked={selectedIds.includes(doc.id)}
                      onChange={() => onToggleSelect(doc.id)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="text-[10px] font-black text-slate-400">#{(idx + 1).toString().padStart(2, '0')}</span>
                </td>
                <td className="px-4 py-3">
                  {isEditing ? (
                    <input id="field-3ofv9" name="field-3ofv9"
                      value={editData.pso_no ?? ""}
                      onChange={(e) => setEditData({ ...editData, pso_no: e.target.value })}
                      className="px-3 py-1 border-2 border-blue-500/30 rounded-lg text-[10px] font-black w-24 bg-blue-50/10 outline-none focus:border-blue-500 transition-all"
                    />
                  ) : (
                    <span className="text-xs font-black tracking-tight">{doc.pso_no}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold">{formatDate(doc.pso_date)}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {isEditing ? (
                    <input id="field-lscf1" name="field-lscf1"
                      value={editData.po_no ?? ""}
                      onChange={(e) => setEditData({ ...editData, po_no: e.target.value })}
                      className="px-3 py-1 border-2 border-blue-500/30 rounded-lg text-[10px] font-black w-24 bg-blue-50/10 outline-none focus:border-blue-500 transition-all"
                    />
                  ) : (
                    <span className={`text-[10px] font-bold py-0.5 px-2 rounded border ${theme === 'dark' ? 'border-white/10 text-slate-300' : 'bg-slate-50 border-slate-100 text-slate-600'
                      }`}>{doc.po_no || '---'}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {isEditing ? (
                    <input id="field-wy3r8" name="field-wy3r8"
                      value={editData.customer_name ?? ""}
                      onChange={(e) => setEditData({ ...editData, customer_name: e.target.value })}
                      className="px-3 py-1 border-2 border-blue-500/30 rounded-lg text-[10px] font-black w-full bg-blue-50/10 outline-none focus:border-blue-500 transition-all"
                    />
                  ) : (
                    <span className="text-[11px] font-black uppercase tracking-tight truncate max-w-[150px] inline-block">{doc.customer_name}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  {isEditing ? (
                    <input id="field-top" name="field-top"
                      type="number"
                      value={editData.top ?? ""}
                      onChange={(e) => setEditData({ ...editData, top: parseInt(e.target.value) || 0 })}
                      className="px-2 py-1 border-2 border-blue-500/30 rounded text-[10px] font-black w-12 bg-blue-50/10 outline-none focus:border-blue-500 transition-all text-center"
                    />
                  ) : (
                    <span className="text-[11px] font-black text-blue-500">{doc.top}d</span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  {isEditing ? (
                    <input id="field-disc" name="field-disc"
                      type="number"
                      value={editData.discount ?? ""}
                      onChange={(e) => setEditData({ ...editData, discount: parseInt(e.target.value) || 0 })}
                      className="px-2 py-1 border-2 border-blue-500/30 rounded text-[10px] font-black w-12 bg-blue-50/10 outline-none focus:border-blue-500 transition-all text-center"
                    />
                  ) : (
                    <span className="text-[11px] font-black text-slate-500">{doc.discount}%</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {isEditing ? (
                    <div className="flex items-center justify-end space-x-1">
                       <span className="text-[9px] font-black text-slate-400">{doc.currency}</span>
                      <input id="field-amount" name="field-amount"
                        type="number"
                        value={editData.amount ?? ""}
                        onChange={(e) => setEditData({ ...editData, amount: parseInt(e.target.value) || 0 })}
                        className="px-2 py-1 border-2 border-blue-500/30 rounded text-[10px] font-black w-24 bg-blue-50/10 outline-none focus:border-blue-500 transition-all text-right"
                      />
                    </div>
                  ) : (
                    <span className="text-xs font-black text-blue-600 dark:text-blue-400">{doc.currency} {formatCurrency(doc.amount / 100).replace('Rp', '')}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  <div className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${getAgingColor(days)}`}>
                    <Clock size={10} />
                    <span>{days}d</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <InlineRemarkEdit id={doc.id} initialRemark={doc.remark || ''} onSave={onQuickSaveRemark} theme={theme} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center space-x-2 transition-all duration-300">
                    {isEditing ? (
                      <>
                        <Button variant="success" size="icon" onClick={onSaveEdit} className="w-8 h-8 rounded-lg shadow-lg shadow-emerald-500/20"><Save size={14} /></Button>
                        <Button variant="ghost" size="icon" onClick={onCancelEdit} className="w-8 h-8 rounded-lg"><X size={14} /></Button>
                      </>
                    ) : !doc.is_verified ? (
                      <>
                        <Button variant="ghost" size="icon" title="Confirm" onClick={() => onVerify(doc.id)} className="w-8 h-8 rounded-lg text-emerald-600 hover:bg-emerald-600 hover:text-white shadow-sm border border-emerald-500/30"><CheckCircle2 size={14} /></Button>
                        <Button variant="danger" size="icon" title="Delete" onClick={() => onDelete(doc.id)} className="w-8 h-8 rounded-lg shadow-sm border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white"><Trash2 size={14} /></Button>
                      </>
                    ) : (
                      <div className="flex items-center space-x-1 text-emerald-500">
                        <CheckCircle2 size={12} />
                        <span className="text-[9px] font-black uppercase tracking-widest">{t.pso.ok}</span>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
          {processedData.length > 0 && (
            <tr className={`border-t-2 font-black ${theme === 'dark' ? 'bg-blue-600/10 border-blue-600/30' : 'bg-slate-50 border-slate-200'}`}>
              <td colSpan={8} className="px-4 py-4 text-right text-[10px] uppercase tracking-[0.2em] text-slate-500">
                {t.pso.grandTotal}
              </td>
              <td className="px-4 py-4 text-right">
                <span className="text-sm font-black text-blue-600 dark:text-blue-400">
                  IDR {formatCurrency(grandTotal / 100).replace('Rp', '')}
                </span>
              </td>
              <td colSpan={3}></td>
            </tr>
          )}
          {processedData.length === 0 && (
            <tr>
              <td colSpan={11} className="py-40 text-center">
                <div className="flex flex-col items-center">
                  <div className="relative mb-8">
                    <div className="absolute inset-0 bg-slate-200 dark:bg-white/5 rounded-[2.5rem] blur-2xl transform scale-150"></div>
                    <div className="relative w-24 h-24 rounded-[2.5rem] bg-white dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center shadow-xl">
                      <Layers size={40} className="text-slate-300 dark:text-slate-600" />
                    </div>
                  </div>
                  <h4 className="text-xl font-black uppercase tracking-[0.3em] mb-3 text-slate-400">{t.pso.emptyRegistry}</h4>
                  <p className="text-sm font-bold text-slate-400/60 max-w-xs mx-auto leading-relaxed">{t.pso.noPsoFound}</p>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};
