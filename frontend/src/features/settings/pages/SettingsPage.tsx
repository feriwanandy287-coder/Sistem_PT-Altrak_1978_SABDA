"use client";

import { useState, useEffect, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import {
  Settings,
  Save,
  Shield,
  Database,
  RefreshCw,
  Trash2,
  Lock,
  ShieldAlert,
  Check,
  X,
  ChevronRight,
  Fingerprint,
  Building2,
  Globe,
  Coins,
  History,
  Info,
  Layers,
  Activity,
  AlertTriangle
} from "lucide-react";
import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { useToast } from "@/context/ToastContext";
import { Modal } from "@/components/ui/Modal";

interface RolePermission {
  role_name: string;
  module: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_export: boolean;
}

interface DBStats {
  db_size: string;
  table_count: number;
  last_backup: string;
}

const moduleDescriptions: Record<string, string> = {
  pso: "Purchase Service Order - Kelola data order spareparts",
  daily_report: "Daily Report - Laporan harian operasional",
  customer_profile: "Customer Profile - Basis data pelanggan",
  iom: "Internal Office Memo - Memo antar departemen",
  isr: "Internal Service Request - Permintaan servis internal",
  activity_log: "Audit Intelligence - Log aktivitas pengguna",
  user_management: "User Management - Pengaturan akun & role",
  system_settings: "System Settings - Konfigurasi parameter pusat",
};

export default function SettingsPage() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const { toast } = useToast();
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const [activeTab, setActiveTab] = useState("general");
  const [isSaving, setIsSaving] = useState(false);
  const [permissions, setPermissions] = useState<RolePermission[]>([]);
  const [isLoadingPerms, setIsLoadingPerms] = useState(false);
  const [dbStats, setDbStats] = useState<DBStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [settings, setSettings] = useState<Record<string, string>>({
    company_name: "PT. Altrak 1978",
    security_mfa_enabled: "false",
    security_auto_logout: "true",
  });
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Custom confirmation modal states
  const [confirmBackupOpen, setConfirmBackupOpen] = useState(false);
  const [confirmOptimizeOpen, setConfirmOptimizeOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const tabs = [
    { id: "general", label: "Konfigurasi Umum", icon: Building2 },
    { id: "permissions", label: "Hak Akses Role", icon: ShieldAlert },
    { id: "account", label: "Keamanan Sistem", icon: Lock },
    { id: "database", label: "Manajemen Data", icon: Database },
  ];

  const fetchPermissions = useCallback(async () => {
    setIsLoadingPerms(true);
    try {
      const res = await apiClient("/api/settings/permissions");
      if (res.ok) {
        const json = await res.json();
        setPermissions(json.data || []);
      } else {
        toast("Gagal memuat matriks otorisasi", "error");
      }
    } catch (err) {
      console.error("Failed to load permissions:", err);
      toast("Terjadi kesalahan koneksi", "error");
    } finally {
      setIsLoadingPerms(false);
    }
  }, [toast]);

  const fetchStats = useCallback(async () => {
    setIsLoadingStats(true);
    try {
      const res = await apiClient("/api/settings/stats");
      if (res.ok) {
        const json = await res.json();
        setDbStats(json.data);
      } else {
        toast("Gagal memuat statistik database", "error");
      }
    } catch (err) {
      console.error("Failed to load stats:", err);
      toast("Terjadi kesalahan koneksi", "error");
    } finally {
      setIsLoadingStats(false);
    }
  }, [toast]);

  const fetchSettings = useCallback(async () => {
    setIsLoadingSettings(true);
    try {
      const res = await apiClient("/api/settings");
      if (res.ok) {
        const json = await res.json();
        setSettings(prev => ({
          ...prev,
          ...(json.data || {})
        }));
      } else {
        toast("Gagal memuat konfigurasi sistem", "error");
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
      toast("Terjadi kesalahan koneksi", "error");
    } finally {
      setIsLoadingSettings(false);
    }
  }, [toast]);

  const toggleSetting = (key: string) => {
    setSettings(prev => ({
      ...prev,
      [key]: prev[key] === "true" ? "false" : "true"
    }));
  };

  useEffect(() => {
    if (activeTab === "permissions") fetchPermissions();
    if (activeTab === "database") fetchStats();
    if (activeTab === "account" || activeTab === "general") fetchSettings();
  }, [activeTab, fetchPermissions, fetchStats, fetchSettings]);

  const togglePermission = async (role: string, module: string, field: keyof RolePermission) => {
    const updated = permissions.map(p => {
      if (p.role_name === role && p.module === module) {
        return { ...p, [field]: !p[field] };
      }
      return p;
    });
    setPermissions(updated);

    const target = updated.find(p => p.role_name === role && p.module === module);
    if (!target) return;

    try {
      await apiClient("/api/settings/permissions", {
        method: "POST",
        body: JSON.stringify({
          role: target.role_name,
          module: target.module,
          can_view: target.can_view,
          can_create: target.can_create,
          can_edit: target.can_edit,
          can_delete: target.can_delete,
          can_export: target.can_export,
        }),
      });
    } catch (err) {
      console.error("Failed to update permission:", err);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await apiClient("/api/settings", {
        method: "POST",
        body: JSON.stringify({
          company_name: settings.company_name || "PT. Altrak 1978",
          security_mfa_enabled: settings.security_mfa_enabled || "false",
          security_auto_logout: settings.security_auto_logout || "true",
        }),
      });
      if (res.ok) {
        toast("Konfigurasi sistem berhasil diperbarui", "success");
      } else {
        const text = await res.text();
        toast("Gagal memperbarui konfigurasi: " + text, "error");
      }
    } catch (err) {
      console.error("Save settings error:", err);
      toast("Terjadi kesalahan saat menyimpan pengaturan", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleManualBackup = () => {
    setConfirmBackupOpen(true);
  };

  const executeBackup = async () => {
    setConfirmBackupOpen(false);
    setIsSaving(true);
    try {
      const res = await apiClient("/api/settings/backup-snapshot", { method: "POST" });
      if (res.ok) {
        toast("Snapshot database berhasil dibuat", "success");
        fetchStats();
      } else {
        toast("Gagal memproses snapshot database", "error");
      }
    } catch (err) {
      toast("Gagal menjalankan backup", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleOptimizeCache = () => {
    setConfirmOptimizeOpen(true);
  };

  const executeOptimize = async () => {
    setConfirmOptimizeOpen(false);
    setIsSaving(true);
    try {
      const res = await apiClient("/api/settings/optimize-db", { method: "POST" });
      if (res.ok) {
        toast("Optimasi database berhasil diselesaikan", "success");
        fetchStats();
      } else {
        toast("Gagal memproses optimasi database", "error");
      }
    } catch (err) {
      toast("Gagal menjalankan optimasi cache", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const isDark = theme === "dark";
  const cardBase = `rounded-xl border transition-all ${
    isDark ? "bg-white/5 border-white/5" : "bg-white border-slate-200 shadow-sm"
  }`;

  if (!mounted) return null;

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
                <Settings size={18} className="text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <Link href="/" className="text-[9px] font-black text-slate-400 hover:text-slate-600 dark:hover:text-white uppercase tracking-widest">Home</Link>
                  <ChevronRight size={9} className="text-slate-400" />
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">System Settings</span>
                </div>
                <h1 className="text-base font-black tracking-tight leading-none">Pengaturan Sistem</h1>
                <p className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-widest">Parameter Operasional & Otorisasi Pusat</p>
              </div>
            </div>

            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="px-5 py-2 bg-slate-900 dark:bg-white/10 hover:bg-black dark:hover:bg-white/20 text-white rounded-lg font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-slate-900/10 active:scale-95 flex items-center gap-2"
            >
              {isSaving ? <RefreshCw size={12} className="animate-spin" /> : <Save size={12} className="text-emerald-400" />}
              Simpan Perubahan
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
            {/* Sidebar Tabs */}
            <div className="lg:col-span-1 flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all shrink-0 lg:shrink text-left border ${
                    activeTab === tab.id
                      ? "bg-slate-900 text-white border-slate-900 shadow-md font-black"
                      : isDark 
                        ? "bg-white/5 text-slate-400 border-transparent hover:bg-white/10" 
                        : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100 font-bold"
                  }`}
                >
                  <tab.icon size={16} className={activeTab === tab.id ? "text-indigo-400" : "text-slate-400"} />
                  <span className="text-[10px] uppercase tracking-widest whitespace-nowrap">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Content Area */}
            <div className="lg:col-span-3 space-y-4">
              <div className={`${cardBase} p-6 min-h-[500px] flex flex-col`}>
                
                <div className="flex-1">
                  {activeTab === "general" && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-tight">Konfigurasi Identitas</h3>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Parameter identitas perusahaan di dokumen sistem</p>
                      </div>
                      
                      {isLoadingSettings ? (
                        <div className="py-20 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest animate-pulse">
                          Memuat konfigurasi umum...
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                              <Building2 size={10} /> Nama Organisasi
                            </label>
                            <input 
                              id="org-name"
                              name="orgName"
                              value={settings.company_name || ""} 
                              onChange={e => setSettings(prev => ({ ...prev, company_name: e.target.value }))}
                              className={`w-full px-4 py-2.5 rounded-lg text-xs font-bold outline-none border transition-all ${
                                isDark ? "bg-white/5 border-white/10 text-white focus:border-indigo-500" : "bg-slate-50 border-slate-100 text-slate-700 focus:border-indigo-400"
                              }`} 
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                              <Coins size={10} /> Mata Uang Utama
                            </label>
                            <select
                              id="currency-main"
                              name="currencyMain"
                              className={`w-full px-4 py-2.5 rounded-lg text-xs font-black outline-none border transition-all appearance-none cursor-pointer ${
                                isDark ? "bg-white/5 border-white/10 text-white focus:border-indigo-500" : "bg-slate-50 border-slate-100 text-slate-700 focus:border-indigo-400"
                              }`}>
                              <option>IDR (Indonesian Rupiah)</option>
                              <option>USD (United States Dollar)</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "permissions" && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-sm font-black uppercase tracking-tight">Matriks Otorisasi</h3>
                          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Pengaturan hak akses fitur per role (RBAC)</p>
                        </div>
                        <button onClick={fetchPermissions} className="p-2 text-slate-400 hover:text-indigo-500 transition-all">
                           <RefreshCw size={14} className={isLoadingPerms ? 'animate-spin' : ''} />
                        </button>
                      </div>
                      
                      <div className="overflow-x-auto custom-scrollbar -mx-6">
                        <table className="w-full border-collapse">
                          <thead>
                            <tr className={`text-left border-b ${isDark ? "border-white/5 bg-white/5" : "border-slate-100 bg-slate-50"}`}>
                              <th className="px-6 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-500">Modul / Aset</th>
                              <th className="px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-500 text-center">Role</th>
                              <th className="px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-500 text-center">Lihat</th>
                              <th className="px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-500 text-center">Buat</th>
                              <th className="px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-500 text-center">Edit</th>
                              <th className="px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-500 text-center">Hapus</th>
                              <th className="px-4 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-500 text-center">Ekspor</th>
                            </tr>
                          </thead>
                          <tbody className={`divide-y ${isDark ? "divide-white/5" : "divide-slate-50"}`}>
                            {isLoadingPerms ? (
                               <tr><td colSpan={7} className="py-20 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest animate-pulse">Memuat matriks akses...</td></tr>
                            ) : permissions.map((p, idx) => (
                              <tr key={idx} className={`group transition-all ${isDark ? "hover:bg-white/[0.02]" : "hover:bg-slate-50/50"}`}>
                                <td className="px-6 py-3">
                                   <p className={`text-[10px] font-black uppercase tracking-tight ${isDark ? "text-slate-300" : "text-slate-700"}`}>{p.module.replace(/_/g, ' ')}</p>
                                   <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{moduleDescriptions[p.module] || "Modul sistem standar"}</p>
                                </td>
                                <td className="px-4 py-3 text-center">
                                   <span className={`px-2 py-0.5 rounded text-[7px] font-black uppercase tracking-widest ${p.role_name === 'superadmin' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400'}`}>
                                      {p.role_name}
                                   </span>
                                </td>
                                {['can_view', 'can_create', 'can_edit', 'can_delete', 'can_export'].map((field) => (
                                   <td key={field} className="px-4 py-3 text-center">
                                      <button 
                                        disabled={p.role_name === 'superadmin'}
                                        onClick={() => togglePermission(p.role_name, p.module, field as any)}
                                        className={`mx-auto w-6 h-6 rounded-lg flex items-center justify-center transition-all ${p[field as keyof RolePermission] ? 'bg-emerald-500/15 text-emerald-600 shadow-sm' : 'bg-slate-100 text-slate-300 dark:bg-white/5 dark:text-slate-700'} ${p.role_name !== 'superadmin' ? 'hover:scale-110 active:scale-95' : 'opacity-50 cursor-not-allowed'}`}
                                      >
                                         {p[field as keyof RolePermission] ? <Check size={12} strokeWidth={4} /> : <X size={12} strokeWidth={4} />}
                                      </button>
                                   </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {activeTab === "account" && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-tight">Lapisan Keamanan</h3>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Enkripsi & kebijakan akses personil</p>
                      </div>
                      
                      {isLoadingSettings ? (
                        <div className="py-20 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest animate-pulse">
                          Memuat konfigurasi keamanan...
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className={`flex items-center justify-between p-5 ${cardBase} group`}>
                            <div className="flex items-center gap-4">
                              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${isDark ? "bg-white/10" : "bg-blue-50"} text-blue-600`}>
                                <Lock size={18} />
                              </div>
                              <div>
                                <p className="text-[11px] font-black uppercase tracking-tight">Multifactor Auth</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Validasi biometric / SMS</p>
                              </div>
                            </div>
                            <div 
                              onClick={() => toggleSetting("security_mfa_enabled")}
                              className={`w-10 h-5 rounded-full relative cursor-pointer transition-all duration-300 ${
                                settings.security_mfa_enabled === "true"
                                  ? "bg-indigo-600 shadow-sm shadow-indigo-600/30"
                                  : isDark ? "bg-white/10" : "bg-slate-200"
                              }`}
                            >
                              <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-300 transform ${
                                settings.security_mfa_enabled === "true" ? "translate-x-5" : "translate-x-0"
                              }`}></div>
                            </div>
                          </div>
                          
                          <div className={`flex items-center justify-between p-5 ${cardBase} group`}>
                            <div className="flex items-center gap-4">
                              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${isDark ? "bg-white/10" : "bg-indigo-50"} text-indigo-600`}>
                                <Fingerprint size={18} />
                              </div>
                              <div>
                                <p className="text-[11px] font-black uppercase tracking-tight">Auto Logout</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Sesi berakhir setelah 30m</p>
                              </div>
                            </div>
                            <div 
                              onClick={() => toggleSetting("security_auto_logout")}
                              className={`w-10 h-5 rounded-full relative cursor-pointer transition-all duration-300 ${
                                settings.security_auto_logout === "true"
                                  ? "bg-indigo-600 shadow-sm shadow-indigo-600/30"
                                  : isDark ? "bg-white/10" : "bg-slate-200"
                              }`}
                            >
                              <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-300 transform ${
                                settings.security_auto_logout === "true" ? "translate-x-5" : "translate-x-0"
                              }`}></div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "database" && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-tight">Pemeliharaan Data</h3>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Preservasi informasi & optimasi database</p>
                      </div>
                      
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                         <div className={`p-4 ${cardBase}`}>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Database Size</p>
                            <div className="flex items-center gap-2">
                               <Activity size={14} className="text-emerald-500" />
                               <span className="text-lg font-black">{dbStats?.db_size || "1.2 MB"}</span>
                            </div>
                         </div>
                         <div className={`p-4 ${cardBase}`}>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Tables</p>
                            <div className="flex items-center gap-2">
                               <Layers size={14} className="text-indigo-500" />
                               <span className="text-lg font-black">{dbStats?.table_count || "24"}</span>
                            </div>
                         </div>
                         <div className={`p-4 ${cardBase}`}>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Last Backup</p>
                            <div className="flex items-center gap-2">
                               <History size={14} className="text-blue-500" />
                               <span className="text-[11px] font-black truncate">{dbStats?.last_backup || "14/05/2026"}</span>
                            </div>
                         </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <button 
                          onClick={handleManualBackup}
                          className={`flex flex-col items-start p-6 ${cardBase} group hover:border-slate-900 transition-all text-left shadow-lg shadow-indigo-500/5`}
                        >
                           <Database size={24} className="mb-4 text-indigo-500 group-hover:scale-110 transition-transform" />
                           <h4 className="text-[11px] font-black uppercase tracking-tight mb-1.5">Backup Database</h4>
                           <p className="text-[9px] text-slate-400 font-bold leading-relaxed mb-4 uppercase tracking-widest">Arsip seluruh status sistem ke dalam cluster terenkripsi.</p>
                           <div className="mt-auto flex items-center text-[8px] font-black uppercase tracking-widest text-indigo-500">
                              Jalankan Backup <ChevronRight size={12} className="ml-1" />
                           </div>
                        </button>

                        <button 
                           onClick={handleOptimizeCache}
                           className={`flex flex-col items-start p-6 ${cardBase} border-rose-100 dark:border-rose-900 group hover:border-rose-600 transition-all text-left`}
                        >
                           <Trash2 size={24} className="mb-4 text-rose-500 group-hover:scale-110 transition-transform" />
                           <h4 className="text-[11px] font-black uppercase tracking-tight mb-1.5">Optimasi Cache</h4>
                           <p className="text-[9px] text-slate-400 font-bold leading-relaxed mb-4 uppercase tracking-widest">Bersihkan node cache sementara & optimasi indexing SQL.</p>
                           <div className="mt-auto flex items-center text-[9px] font-black uppercase tracking-widest text-rose-600">
                              Mulai Maintenance <ChevronRight size={12} className="ml-1" />
                           </div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* ── Audit Footer ─────────────────────────── */}
                <div className={`mt-8 pt-4 border-t flex items-center justify-between ${isDark ? "border-white/5" : "border-slate-100"}`}>
                   <div className="flex items-center gap-2 text-slate-400">
                      <Info size={10} />
                      <p className="text-[8px] font-bold uppercase tracking-widest">Parameter ini mempengaruhi seluruh node operasional SAS</p>
                   </div>
                   <div className="flex items-center gap-2 text-slate-400">
                      <History size={10} />
                      <p className="text-[8px] font-bold uppercase tracking-widest">Terakhir diperbarui oleh: Administrator • 14 Mei 2026, 10:20</p>
                   </div>
                </div>
              </div>
            </div>
          </div>

        </main>
      </div>

      {/* Backup Database Confirmation Modal */}
      <Modal
        isOpen={confirmBackupOpen}
        onClose={() => setConfirmBackupOpen(false)}
        title="Backup Database"
        subtitle="Snapshot basis data sistem SABDA"
        maxWidth="max-w-sm"
      >
        <div className="p-6 space-y-4 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-500 mb-2">
            <Database size={24} className="animate-pulse" />
          </div>
          <p className="text-xs font-semibold text-slate-500 leading-relaxed">
            Apakah Anda yakin ingin menjalankan snapshot database sekarang? Sistem akan membekukan status database dan mencadangkannya ke klaster aman.
          </p>
          <div className="flex gap-3 w-full pt-4">
            <button
              onClick={() => setConfirmBackupOpen(false)}
              className={`flex-1 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border ${
                isDark ? 'border-white/10 text-slate-400 hover:bg-white/5' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              Batal
            </button>
            <button
              onClick={executeBackup}
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest transition-all shadow-lg shadow-indigo-600/20"
            >
              Jalankan
            </button>
          </div>
        </div>
      </Modal>

      {/* Optimize Database Confirmation Modal */}
      <Modal
        isOpen={confirmOptimizeOpen}
        onClose={() => setConfirmOptimizeOpen(false)}
        title="Optimasi Database"
        subtitle="Optimasi & pembersihan cache indexing SQL"
        maxWidth="max-w-sm"
      >
        <div className="p-6 space-y-4 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500 mb-2">
            <Trash2 size={24} className="animate-pulse" />
          </div>
          <p className="text-xs font-semibold text-slate-500 leading-relaxed">
            Apakah Anda yakin ingin menjalankan optimasi database dan cache sekarang? Kueri database mungkin akan melambat sesaat selama proses maintenance.
          </p>
          <div className="flex gap-3 w-full pt-4">
            <button
              onClick={() => setConfirmOptimizeOpen(false)}
              className={`flex-1 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border ${
                isDark ? 'border-white/10 text-slate-400 hover:bg-white/5' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              Batal
            </button>
            <button
              onClick={executeOptimize}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest transition-all shadow-lg shadow-rose-600/20"
            >
              Mulai
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
