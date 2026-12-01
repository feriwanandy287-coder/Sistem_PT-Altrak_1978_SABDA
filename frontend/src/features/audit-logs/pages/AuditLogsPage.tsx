"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import {
  History,
  Search,
  RefreshCw,
  Database,
  ShieldCheck,
  Activity,
  Clock,
  Undo2,
  Box,
  Users,
  CreditCard,
  FileText,
  FileCheck,
  Cpu,
  Trash2,
  Fingerprint,
  ChevronRight,
  LogIn,
  LogOut,
  Edit2,
  Plus,
  Eye,
  Download,
  Upload,
  ShieldAlert,
  AlertTriangle
} from "lucide-react";
import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { useLanguage } from "@/context/LanguageContext";
import { useToast } from "@/context/ToastContext";

interface ActivityLog {
  id: number;
  created_at: string;
  username: string;
  role: string;
  module: string;
  action: string;
  details: string;
  ip_address: string;
  old_value?: string;
  new_value?: string;
}

interface DeletedRecord {
  id: number;
  module_key: string;
  module_label: string;
  resource_key: string;
  resource_label: string;
  title: string;
  subtitle: string;
  deleted_at: string;
  restorable: boolean;
}

interface ModuleCard {
  module_key: string;
  module_label: string;
  total: number;
  latest_at: string | null;
  latest_action: string;
  latest_actor: string;
}

interface DashboardData {
  cards: ModuleCard[];
  logs: ActivityLog[];
  deleted: DeletedRecord[];
  total_logs: number;
  total_deleted: number;
}

const ACTION_COLORS: Record<string, string> = {
  LOGIN:      "bg-emerald-500/15 text-emerald-600",
  LOGOUT:     "bg-slate-500/15 text-slate-500",
  CREATE:     "bg-blue-500/15 text-blue-600",
  UPDATE:     "bg-amber-500/15 text-amber-600",
  DELETE:     "bg-rose-500/15 text-rose-600",
  VERIFY:     "bg-purple-500/15 text-purple-600",
  UNVERIFY:   "bg-orange-500/15 text-orange-600",
  EXPORT:     "bg-teal-500/15 text-teal-600",
  IMPORT:     "bg-indigo-500/15 text-indigo-600",
  VIEW:       "bg-slate-500/15 text-slate-500",
  RESTORE:    "bg-emerald-500/15 text-emerald-600",
};

function ActionBadge({ action }: { action: string }) {
  const cls = ACTION_COLORS[action?.toUpperCase()] ?? "bg-slate-500/15 text-slate-500";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${cls}`}>
      {action || "—"}
    </span>
  );
}

function ActionIcon({ action }: { action: string }) {
  const a = action?.toUpperCase();
  const sz = 11;
  if (a === "LOGIN")    return <LogIn    size={sz} />;
  if (a === "LOGOUT")   return <LogOut   size={sz} />;
  if (a === "CREATE")   return <Plus     size={sz} />;
  if (a === "UPDATE")   return <Edit2    size={sz} />;
  if (a === "DELETE")   return <Trash2   size={sz} />;
  if (a === "EXPORT")   return <Download size={sz} />;
  if (a === "IMPORT")   return <Upload   size={sz} />;
  if (a === "VIEW")     return <Eye      size={sz} />;
  return <Activity size={sz} />;
}

function ModuleIcon({ k }: { k: string }) {
  const sz = 13;
  switch (k) {
    case "po_status":        return <Box       size={sz} className="text-blue-500"    />;
    case "customer_profile": return <Users     size={sz} className="text-emerald-500" />;
    case "iom_management":   return <FileText  size={sz} className="text-orange-500"  />;
    case "isr_management":   return <FileCheck size={sz} className="text-purple-500"  />;
    case "user_accounts":    return <ShieldCheck size={sz} className="text-indigo-500"/>;
    case "credit_limit":     return <CreditCard size={sz} className="text-rose-500"   />;
    case "service_job_iom":  return <Cpu       size={sz} className="text-teal-500"    />;
    case "authentication":   return <Fingerprint size={sz} className="text-slate-400" />;
    default:                 return <Activity  size={sz} className="text-slate-400"   />;
  }
}

function fmtDateTime(raw: string) {
  if (!raw) return "—";
  const d = new Date(raw);
  return d.toLocaleString("id-ID", { dateStyle: "short", timeStyle: "medium" });
}

export default function AuditLogsPage() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const { t } = useLanguage();
  const { toast } = useToast();

  const [data, setData]             = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading]   = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab]   = useState<"activities" | "recovery">("activities");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [mounted, setMounted] = useState(false);

  // Verification & Error handling states
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [checkingRole, setCheckingRole] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  const checkSession = useCallback(async () => {
    try {
      const res = await apiClient("/api/session");
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data?.user) {
          setCurrentUserRole(json.data.user.role);
        }
      }
    } catch (err) {
      console.error("Failed to fetch session:", err);
    } finally {
      setCheckingRole(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    checkSession();
  }, [checkSession]);

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);
    setErrorMsg("");
    try {
      const res = await apiClient("/api/activities/dashboard");
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      } else {
        throw new Error("Gagal mengambil data log audit dari server");
      }
    } catch (e: any) {
      console.error("Audit fetch error:", e);
      setIsError(true);
      setErrorMsg(e.message || "Terjadi kesalahan koneksi ke server.");
      toast("Gagal memuat log audit", "error");
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (currentUserRole === "superadmin") {
      fetchDashboard();
    }
  }, [fetchDashboard, currentUserRole]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, moduleFilter]);

  const handleRestore = async (resource: string, id: number) => {
    if (!confirm(t.auditLogs.confirmRestore)) return;
    try {
      const res = await apiClient("/api/activities/recovery/restore", {
        method: "POST",
        body: JSON.stringify({ resource, id }),
      });
      if (res.ok) {
        toast(t.auditLogs.restoreSuccess, "success");
        fetchDashboard();
      } else {
        toast(t.auditLogs.restoreFailed, "error");
      }
    } catch (e) {
      console.error("Restore error:", e);
      toast("Terjadi kesalahan sistem saat pemulihan", "error");
    }
  };

  // Collect unique modules for filter
  const modules = Array.from(new Set(data?.logs.map(l => l.module) ?? [])).sort();

  const filteredLogs = useMemo(() => {
    return (data?.logs ?? []).filter(log => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        log.action?.toLowerCase().includes(q) ||
        log.module?.toLowerCase().includes(q) ||
        log.details?.toLowerCase().includes(q) ||
        log.username?.toLowerCase().includes(q) ||
        log.ip_address?.toLowerCase().includes(q);
      const matchModule = moduleFilter === "all" || log.module === moduleFilter;
      return matchSearch && matchModule;
    });
  }, [data?.logs, searchQuery, moduleFilter]);

  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredLogs.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredLogs, currentPage]);

  const totalPages = useMemo(() => {
    return Math.ceil(filteredLogs.length / itemsPerPage);
  }, [filteredLogs.length]);

  const isDark = theme === "dark";

  const cardBase = `rounded-xl border transition-all ${
    isDark ? "bg-white/5 border-white/5" : "bg-white border-slate-200 shadow-sm"
  }`;

  if (!mounted) return null;

  if (checkingRole) {
    return (
      <div className={`min-h-screen flex items-center justify-center font-inter transition-colors duration-500 ${isDark ? 'bg-[#020617] text-white' : 'bg-slate-50 text-slate-900'}`}>
        <div className="flex flex-col items-center">
          <RefreshCw size={32} className="animate-spin text-slate-400 mb-4" />
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Memeriksa Hak Akses...</p>
        </div>
      </div>
    );
  }

  if (currentUserRole !== "superadmin") {
    return (
      <div className={`min-h-screen flex relative font-inter overflow-x-hidden transition-colors duration-500 ${isDark ? 'bg-[#020617] text-white' : 'bg-slate-50 text-slate-900'}`}>
        <Sidebar />
        <div className={`flex-1 flex flex-col transition-all duration-500 min-h-screen relative ${isSidebarCollapsed ? "sm:ml-20" : "sm:ml-72"}`}>
          <div className="sticky top-0 z-[40]"><Navbar /></div>
          <main className="flex-1 flex items-center justify-center p-8">
            <div className={`p-8 max-w-md text-center rounded-[2.5rem] border flex flex-col items-center justify-center space-y-4 ${
              isDark ? 'bg-rose-500/10 border-rose-500/20 text-rose-200' : 'bg-rose-50 border-rose-100 text-rose-900 shadow-sm'
            }`}>
              <ShieldAlert size={48} className="text-rose-500 animate-pulse" />
              <div className="space-y-1">
                <h4 className="text-sm font-black uppercase tracking-widest text-rose-500">Akses Terbatas</h4>
                <p className="text-xs opacity-75 font-semibold text-slate-500">
                  Halaman Audit Logs dan Pemulihan Data hanya dapat diakses oleh peran Superadmin. Hubungi IT administrator jika Anda memerlukan izin ini.
                </p>
              </div>
              <Link href="/" className="px-6 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-md">
                Kembali ke Beranda
              </Link>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex relative font-inter overflow-x-hidden transition-colors duration-500 ${
      isDark ? "bg-[#020617] text-white" : "bg-slate-50 text-slate-900"
    }`}>
      <Sidebar />
      <div className={`flex-1 flex flex-col transition-all duration-500 min-h-screen relative ${
        isSidebarCollapsed ? "sm:ml-20" : "sm:ml-72"
      }`}>
        <div className="sticky top-0 z-[40]"><Navbar /></div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 space-y-5">

          {/* ── Page Header ─────────────────────────────── */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isDark ? "bg-white/10" : "bg-slate-900"
              }`}>
                <History size={18} className={isDark ? "text-white" : "text-white"} />
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <Link href="/" className="text-[9px] font-black text-slate-400 hover:text-slate-600 dark:hover:text-white uppercase tracking-widest">{t.common.home}</Link>
                  <ChevronRight size={9} className="text-slate-400" />
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{t.sidebar.auditLogs}</span>
                </div>
                <h1 className="text-base font-black tracking-tight leading-none">{t.auditLogs.title}</h1>
                <p className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-widest">{t.auditLogs.subtitle}</p>
              </div>
            </div>

            {/* Tab switcher */}
            <div className={`flex items-center gap-1 p-1 rounded-xl border text-[9px] font-black uppercase tracking-widest ${
              isDark ? "bg-white/5 border-white/5" : "bg-white border-slate-200 shadow-sm"
            }`}>
              <button
                onClick={() => setActiveTab("activities")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === "activities"
                    ? "bg-slate-900 text-white"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
                }`}
              >
                <Activity size={11} /> {t.auditLogs.tabActivities}
                {data?.total_logs != null && (
                  <span className={`px-1.5 py-0.5 rounded text-[7px] ${activeTab === "activities" ? "bg-white/20" : "bg-slate-100 dark:bg-white/10"}`}>
                    {data.total_logs}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab("recovery")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === "recovery"
                    ? "bg-rose-600 text-white"
                    : "text-slate-400 hover:text-rose-500"
                }`}
              >
                <Undo2 size={11} /> {t.auditLogs.tabRecovery}
                {(data?.total_deleted ?? 0) > 0 && (
                  <span className={`px-1.5 py-0.5 rounded text-[7px] font-black ${activeTab === "recovery" ? "bg-white/20" : "bg-rose-100 text-rose-600"}`}>
                    {data?.total_deleted}
                  </span>
                )}
              </button>
            </div>
          </div>

          {isError ? (
            <div className={`p-8 text-center rounded-[2.5rem] border flex flex-col items-center justify-center space-y-4 ${
              isDark ? 'bg-rose-500/10 border-rose-500/20 text-rose-200' : 'bg-rose-50 border-rose-100 text-rose-900 shadow-sm'
            }`}>
              <AlertTriangle size={40} className="text-rose-500 animate-bounce" />
              <div className="space-y-1">
                <h4 className="text-sm font-black uppercase tracking-widest text-rose-500">Gagal Memuat Log Audit</h4>
                <p className="text-xs opacity-75 font-semibold text-slate-500">{errorMsg}</p>
              </div>
              <button 
                onClick={fetchDashboard} 
                className="px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest bg-rose-500 hover:bg-rose-600 text-white transition-all shadow-md"
              >
                {t.common.retry}
              </button>
            </div>
          ) : (
            <>
              {/* ── KPI Summary Strip ───────────────────────── */}
          {activeTab === "activities" && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(data?.cards ?? []).slice(0, 4).map(card => (
                <div key={card.module_key} className={`${cardBase} p-3 flex items-center gap-3`}>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isDark ? "bg-white/5" : "bg-slate-50"}`}>
                    <ModuleIcon k={card.module_key} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest truncate">{card.module_label}</p>
                    <p className="text-lg font-black leading-none">{card.total}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <ActionBadge action={card.latest_action} />
                      <span className="text-[7px] text-slate-400 truncate">{card.latest_actor}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── ACTIVITIES TAB ──────────────────────────── */}
          {activeTab === "activities" && (
            <div className={cardBase}>
              {/* Toolbar */}
              <div className={`px-4 py-3 border-b flex flex-col sm:flex-row gap-2 ${isDark ? "border-white/5" : "border-slate-100"}`}>
                <div className="relative flex-1">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="search-query"
                    name="search-query"
                    type="text"
                    placeholder={t.auditLogs.searchPlaceholder}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className={`w-full pl-8 pr-4 py-2 rounded-lg text-[11px] font-bold outline-none border transition-all ${
                      isDark
                        ? "bg-white/5 border-white/5 text-white placeholder:text-slate-600"
                        : "bg-slate-50 border-slate-100 text-slate-700 focus:border-emerald-400"
                    }`}
                  />
                </div>
                <select
                  id="module-filter"
                  name="module-filter"
                  value={moduleFilter}
                  onChange={e => setModuleFilter(e.target.value)}
                  className={`px-3 py-2 rounded-lg text-[10px] font-black uppercase outline-none border transition-all ${
                    isDark ? "bg-white/5 border-white/5 text-white" : "bg-slate-50 border-slate-100 text-slate-700"
                  }`}
                >
                  <option value="all">{t.auditLogs.allModules}</option>
                  {modules.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <button
                  onClick={fetchDashboard}
                  className={`px-3 py-2 rounded-lg border text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-all ${
                    isDark ? "border-white/5 text-slate-400 hover:bg-white/5" : "border-slate-100 text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  <RefreshCw size={11} className={isLoading ? "animate-spin" : ""} />
                  {t.auditLogs.refresh}
                </button>
              </div>

              {/* Table */}
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={`text-[9px] font-black uppercase tracking-widest border-b ${
                      isDark ? "bg-white/5 border-white/5 text-slate-400" : "bg-slate-50 border-slate-100 text-slate-500"
                    }`}>
                      <th className="px-4 py-2.5 text-left w-36">{t.table.date}</th>
                      <th className="px-4 py-2.5 text-left w-28">{t.userManagement.username}</th>
                      <th className="px-4 py-2.5 text-left w-20">{t.auditLogs.roleAccess}</th>
                      <th className="px-4 py-2.5 text-left w-28">{t.auditLogs.moduleAsset}</th>
                      <th className="px-4 py-2.5 text-center w-24">{t.auditLogs.action}</th>
                      <th className="px-4 py-2.5 text-left">{t.auditLogs.detail}</th>
                      <th className="px-4 py-2.5 text-left w-28">{t.auditLogs.ipAddress}</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y text-[10px] ${isDark ? "divide-white/5" : "divide-slate-50"}`}>
                    {isLoading ? (
                      [...Array(8)].map((_, i) => (
                        <tr key={i}>
                          {[...Array(7)].map((_, j) => (
                            <td key={j} className="px-4 py-3">
                              <div className={`h-3 rounded animate-pulse ${isDark ? "bg-white/5" : "bg-slate-100"}`} />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-20 text-center">
                          <Database size={36} className="mx-auto mb-3 text-slate-300" />
                          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">{t.auditLogs.noActivities}</p>
                        </td>
                      </tr>
                    ) : (
                      paginatedLogs.map(log => (
                        <tr
                          key={log.id}
                          className={`group transition-all ${
                            isDark ? "hover:bg-white/[0.02]" : "hover:bg-slate-50/70"
                          } border-l-2 ${
                            log.action?.toUpperCase() === "DELETE"   ? "border-l-rose-500" :
                            log.action?.toUpperCase() === "UPDATE"   ? "border-l-amber-400" :
                            log.action?.toUpperCase() === "CREATE"   ? "border-l-blue-500" :
                            log.action?.toUpperCase() === "LOGIN"    ? "border-l-emerald-500" :
                            log.action?.toUpperCase() === "LOGOUT"   ? "border-l-slate-400" :
                            log.action?.toUpperCase() === "VERIFY"   ? "border-l-purple-500" :
                            "border-l-transparent"
                          }`}
                        >
                          {/* Waktu */}
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1.5 text-slate-500">
                              <Clock size={9} className="shrink-0" />
                              <span className="font-bold">{fmtDateTime(log.created_at)}</span>
                            </div>
                          </td>
                          {/* User */}
                          <td className="px-4 py-2.5">
                            <span className={`font-black ${isDark ? "text-white" : "text-slate-800"}`}>{log.username}</span>
                          </td>
                          {/* Role */}
                          <td className="px-4 py-2.5">
                            <span className={`px-2 py-0.5 rounded text-[7px] font-black uppercase ${
                              log.role === "superadmin" ? "bg-rose-500/15 text-rose-600" :
                              log.role === "admin"      ? "bg-indigo-500/15 text-indigo-600" :
                              log.role === "manager"    ? "bg-amber-500/15 text-amber-600" :
                              "bg-slate-500/10 text-slate-500"
                            }`}>{log.role}</span>
                          </td>
                          {/* Modul */}
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <ModuleIcon k={log.module} />
                              <span className="text-slate-500 font-bold">{log.module?.replace(/_/g, " ")}</span>
                            </div>
                          </td>
                          {/* Aksi */}
                          <td className="px-4 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <ActionIcon action={log.action} />
                              <ActionBadge action={log.action} />
                            </div>
                          </td>
                          {/* Detail */}
                          <td className="px-4 py-2.5 max-w-xs">
                            <p className={`font-bold leading-snug line-clamp-2 ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                              {log.details || "—"}
                            </p>
                          </td>
                          {/* IP */}
                          <td className="px-4 py-2.5">
                            <span className={`font-mono text-[9px] ${isDark ? "text-slate-500" : "text-slate-400"}`}>{log.ip_address || "—"}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Footer count */}
              {!isLoading && (
                <div className={`px-4 py-2.5 border-t text-[9px] font-black uppercase tracking-widest text-slate-400 ${isDark ? "border-white/5" : "border-slate-100"} flex flex-col sm:flex-row justify-between items-center gap-2`}>
                  <span>{t.auditLogs.showing} {filteredLogs.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} - {Math.min(currentPage * itemsPerPage, filteredLogs.length)} {t.common.from} {filteredLogs.length} {t.auditLogs.entry}</span>
                  {totalPages > 1 && (
                    <div className="flex gap-2">
                      <button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        className={`px-2.5 py-1 rounded border text-[8px] font-black uppercase tracking-widest transition-all ${
                          isDark ? "border-white/10 hover:bg-white/5" : "border-slate-200 hover:bg-slate-50"
                        } disabled:opacity-40 disabled:pointer-events-none`}
                      >
                        Sebelumnya
                      </button>
                      <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        className={`px-2.5 py-1 rounded border text-[8px] font-black uppercase tracking-widest transition-all ${
                          isDark ? "border-white/10 hover:bg-white/5" : "border-slate-200 hover:bg-slate-50"
                        } disabled:opacity-40 disabled:pointer-events-none`}
                      >
                        Selanjutnya
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── RECOVERY TAB ────────────────────────────── */}
          {activeTab === "recovery" && (
            <div className="space-y-4">
              {/* Banner */}
              <div className={`flex items-center gap-4 p-4 rounded-xl border ${
                isDark ? "bg-rose-500/10 border-rose-500/20" : "bg-rose-50 border-rose-100"
              }`}>
                <div className="w-9 h-9 rounded-lg bg-rose-500 flex items-center justify-center shrink-0">
                  <Trash2 size={17} className="text-white" />
                </div>
                <div>
                  <h4 className={`text-sm font-black ${isDark ? "text-white" : "text-rose-900"}`}>{t.auditLogs.vaultRecovery}</h4>
                  <p className={`text-[10px] font-bold mt-0.5 ${isDark ? "text-rose-400" : "text-rose-600"}`}>
                    {t.auditLogs.recoveryDesc}
                  </p>
                </div>
              </div>

              {/* Recovery Table */}
              <div className={cardBase}>
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className={`text-[9px] font-black uppercase tracking-widest border-b ${
                        isDark ? "bg-white/5 border-white/5 text-slate-400" : "bg-slate-50 border-slate-100 text-slate-500"
                      }`}>
                        <th className="px-4 py-2.5 text-left w-24">{t.auditLogs.moduleAsset}</th>
                        <th className="px-4 py-2.5 text-left w-28">{t.auditLogs.roleAccess}</th>
                        <th className="px-4 py-2.5 text-left">{t.table.customer}</th>
                        <th className="px-4 py-2.5 text-left">{t.table.remark}</th>
                        <th className="px-4 py-2.5 text-left w-36">{t.table.date}</th>
                        <th className="px-4 py-2.5 text-center w-28">{t.auditLogs.action}</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y text-[10px] ${isDark ? "divide-white/5" : "divide-slate-50"}`}>
                      {isLoading ? (
                        [...Array(4)].map((_, i) => (
                          <tr key={i}>
                            {[...Array(6)].map((_, j) => (
                              <td key={j} className="px-4 py-3">
                                <div className={`h-3 rounded animate-pulse ${isDark ? "bg-white/5" : "bg-slate-100"}`} />
                              </td>
                            ))}
                          </tr>
                        ))
                      ) : (data?.deleted ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-20 text-center">
                            <Undo2 size={36} className="mx-auto mb-3 text-slate-300" />
                            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">{t.auditLogs.noRecovery}</p>
                          </td>
                        </tr>
                      ) : (
                        (data?.deleted ?? []).map(item => (
                          <tr
                            key={`${item.resource_key}-${item.id}`}
                            className={`group transition-all border-l-2 border-l-rose-400 ${
                              isDark ? "hover:bg-white/[0.02]" : "hover:bg-rose-50/30"
                            }`}
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <ModuleIcon k={item.module_key} />
                                <span className="text-slate-500 font-bold text-[9px]">{item.module_label}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 bg-rose-500/15 text-rose-600 rounded text-[8px] font-black uppercase">{item.resource_label}</span>
                            </td>
                            <td className="px-4 py-3">
                              <p className={`font-black text-[11px] ${isDark ? "text-white" : "text-slate-800"}`}>{item.title}</p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="text-slate-500 font-bold truncate max-w-[200px]">{item.subtitle || "—"}</p>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1 text-slate-400">
                                <Clock size={9} />
                                <span className="font-bold">{fmtDateTime(item.deleted_at)}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {item.restorable ? (
                                <button
                                  onClick={() => handleRestore(item.resource_key, item.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-sm shadow-emerald-600/20"
                                >
                                  <Undo2 size={10} /> {t.auditLogs.restorable}
                                </button>
                              ) : (
                                <span className="text-[9px] font-black text-slate-400 uppercase">{t.auditLogs.cannotRestore}</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {!isLoading && (
                  <div className={`px-4 py-2.5 border-t text-[9px] font-black uppercase tracking-widest text-slate-400 ${isDark ? "border-white/5" : "border-slate-100"}`}>
                    {data?.total_deleted ?? 0} {t.auditLogs.entry} {t.auditLogs.recoveryDesc?.split(".")[0]?.toLowerCase()}
                  </div>
                )}
              </div>
              </div>
            )}
            </>
          )}

        </main>
      </div>
    </div>
  );
}
