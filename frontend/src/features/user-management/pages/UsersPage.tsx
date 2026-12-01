"use client";

import { useState, useEffect, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { Modal } from "@/components/ui/Modal";
import { Input, Select } from "@/components/ui/Input";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import {
  Users,
  UserPlus,
  Shield,
  Trash2,
  Edit3,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  MapPin,
  Lock,
  ChevronRight,
  Hash,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { useToast } from "@/context/ToastContext";

interface User {
  id: number;
  full_name: string;
  username: string;
  role: string;
  is_active: boolean;
  branch_id: number;
}

export default function UserManagementPage() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const { toast } = useToast();
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteUserId, setDeleteUserId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    full_name: "",
    username: "",
    password: "",
    role: "admin",
    branch_id: 1,
    is_active: true,
  });

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiClient("/api/admin/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.data || []);
      } else {
        toast("Gagal memuat daftar personil", "error");
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      toast("Terjadi kesalahan koneksi ke server", "error");
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleOpenModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        full_name: user.full_name,
        username: user.username,
        password: "",
        role: user.role,
        branch_id: user.branch_id,
        is_active: user.is_active,
      });
    } else {
      setEditingUser(null);
      setFormData({
        full_name: "",
        username: "",
        password: "",
        role: "admin",
        branch_id: 1,
        is_active: true,
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Client-side validations
    const fullNameTrimmed = formData.full_name.trim();
    const usernameTrimmed = formData.username.trim();
    
    if (fullNameTrimmed.length < 3) {
      toast("Nama lengkap minimal harus 3 karakter.", "error");
      return;
    }
    
    if (usernameTrimmed.length < 3) {
      toast("Username minimal harus 3 karakter.", "error");
      return;
    }
    
    const usernameRegex = /^[a-zA-Z0-9_]+$/;
    if (!usernameRegex.test(usernameTrimmed)) {
      toast("Username hanya boleh terdiri dari huruf, angka, dan underscore (_).", "error");
      return;
    }
    
    if (!editingUser || formData.password) {
      if (formData.password.length < 8) {
        toast("Password minimal harus 8 karakter.", "error");
        return;
      }
    }

    const endpoint = editingUser ? `/api/admin/users/${editingUser.id}` : "/api/admin/users";
    const method = editingUser ? "PUT" : "POST";
    
    const payload = {
      full_name: fullNameTrimmed,
      username: usernameTrimmed,
      password: formData.password || undefined,
      role: formData.role,
      branch_id: Number(formData.branch_id),
      is_active: formData.is_active,
    };

    try {
      const res = await apiClient(endpoint, {
        method,
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        fetchUsers();
        setIsModalOpen(false);
        toast(editingUser ? "Data user berhasil diperbarui" : "User baru berhasil didaftarkan", "success");
      } else {
        const err = await res.json();
        toast(err.message || "Gagal menyimpan data user", "error");
      }
    } catch (error) {
      console.error("Error saving user:", error);
      toast("Terjadi kesalahan jaringan", "error");
    }
  };

  const handleDeleteClick = (id: number) => {
    setDeleteUserId(id);
  };

  const handleConfirmDelete = async () => {
    if (!deleteUserId) return;
    try {
      const res = await apiClient(`/api/admin/users/${deleteUserId}`, { method: "DELETE" });
      if (res.ok) {
        fetchUsers();
        toast("User berhasil dihapus", "success");
      } else {
        const err = await res.json();
        toast(err.message || "Gagal menghapus user", "error");
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      toast("Terjadi kesalahan saat menghapus user", "error");
    } finally {
      setDeleteUserId(null);
    }
  };

  const filteredUsers = users.filter(u => {
    const q = searchQuery.toLowerCase();
    return (
      u.full_name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      u.branch_id.toString().includes(q)
    );
  });

  const isDark = theme === "dark";
  const cardBase = `rounded-xl border transition-all ${
    isDark ? "bg-white/5 border-white/5" : "bg-white border-slate-200 shadow-sm"
  }`;

  // Stats
  const totalUsers = users.length;
  const superadmins = users.filter(u => u.role === 'superadmin').length;
  const admins = users.filter(u => u.role === 'admin').length;
  const activeUsers = users.filter(u => u.is_active).length;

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
                isDark ? "bg-white/10" : "bg-indigo-600"
              }`}>
                <Shield size={18} className="text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <Link href="/" className="text-[9px] font-black text-slate-400 hover:text-slate-600 dark:hover:text-white uppercase tracking-widest">Home</Link>
                  <ChevronRight size={9} className="text-slate-400" />
                  <span className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">User Management</span>
                </div>
                <h1 className="text-base font-black tracking-tight leading-none">Manajemen Akun</h1>
                <p className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-widest">Kelola akses personil dan hak istimewa sistem</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
               <button
                onClick={() => handleOpenModal()}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-indigo-600/20 active:scale-95 flex items-center shrink-0"
              >
                <UserPlus size={12} className="mr-2" /> Buat Akun Baru
              </button>
            </div>
          </div>

          {/* ── KPI Summary ────────────────────────────── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className={`${cardBase} p-3 flex items-center gap-3`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isDark ? "bg-white/5" : "bg-slate-50"}`}>
                <Users size={14} className="text-slate-400" />
              </div>
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Akun</p>
                <p className="text-lg font-black leading-none">{totalUsers}</p>
              </div>
            </div>
            <div className={`${cardBase} p-3 flex items-center gap-3`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isDark ? "bg-white/5" : "bg-slate-50"}`}>
                <ShieldCheck size={14} className="text-indigo-500" />
              </div>
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Superadmin</p>
                <p className="text-lg font-black leading-none">{superadmins}</p>
              </div>
            </div>
            <div className={`${cardBase} p-3 flex items-center gap-3`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isDark ? "bg-white/5" : "bg-slate-50"}`}>
                <ShieldAlert size={14} className="text-blue-500" />
              </div>
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Admin</p>
                <p className="text-lg font-black leading-none">{admins}</p>
              </div>
            </div>
            <div className={`${cardBase} p-3 flex items-center gap-3`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isDark ? "bg-white/5" : "bg-slate-50"}`}>
                <CheckCircle2 size={14} className="text-emerald-500" />
              </div>
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Aktif</p>
                <p className="text-lg font-black leading-none">{activeUsers}</p>
              </div>
            </div>
          </div>

          {/* ── User Table ─────────────────────────────── */}
          <div className={cardBase}>
            <div className={`px-4 py-3 border-b flex flex-col sm:flex-row gap-2 ${isDark ? "border-white/5" : "border-slate-100"}`}>
              <div className="relative flex-1">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="search-users"
                  name="searchUsers"
                  type="text"
                  placeholder="Cari nama personil atau username..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className={`w-full pl-8 pr-4 py-2 rounded-lg text-[11px] font-bold outline-none border transition-all ${
                    isDark
                      ? "bg-white/5 border-white/5 text-white placeholder:text-slate-600"
                      : "bg-slate-50 border-slate-100 text-slate-700 focus:border-indigo-400"
                  }`}
                />
              </div>
              <button
                onClick={fetchUsers}
                className={`px-3 py-2 rounded-lg border text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-all ${
                  isDark ? "border-white/5 text-slate-400 hover:bg-white/5" : "border-slate-100 text-slate-500 hover:bg-slate-50"
                }`}
              >
                <RefreshCw size={11} className={isLoading ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full border-collapse">
                <thead>
                  <tr className={`text-[9px] font-black uppercase tracking-widest border-b ${
                    isDark ? "bg-white/5 border-white/5 text-slate-400" : "bg-slate-50 border-slate-100 text-slate-500"
                  }`}>
                    <th className="px-4 py-2.5 text-left w-12 text-center">No</th>
                    <th className="px-4 py-2.5 text-left">Nama Lengkap</th>
                    <th className="px-4 py-2.5 text-left">Username</th>
                    <th className="px-4 py-2.5 text-left w-32">Role / Hak Akses</th>
                    <th className="px-4 py-2.5 text-left w-24 text-center">Status</th>
                    <th className="px-4 py-2.5 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className={`divide-y text-[10px] ${isDark ? "divide-white/5" : "divide-slate-50"}`}>
                  {isLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i}>
                        {[...Array(6)].map((_, j) => (
                          <td key={j} className="px-4 py-3">
                            <div className={`h-3 rounded animate-pulse ${isDark ? "bg-white/5" : "bg-slate-100"}`} />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-20 text-center">
                        <Users size={36} className="mx-auto mb-3 text-slate-300" />
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Tidak ada personil ditemukan</p>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user, idx) => (
                      <tr key={user.id} className={`group transition-all ${isDark ? "hover:bg-white/[0.02]" : "hover:bg-slate-50/70"}`}>
                        <td className="px-4 py-2.5 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-[10px] ${
                              isDark ? "bg-white/5 text-slate-400" : "bg-slate-100 text-slate-400"
                            }`}>
                              {user.full_name.charAt(0)}
                            </div>
                            <span className={`font-black ${isDark ? "text-white" : "text-slate-800"}`}>{user.full_name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="font-mono text-slate-500 font-bold">{user.username}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                            user.role === 'superadmin' ? 'bg-indigo-500/15 text-indigo-600' : 'bg-blue-500/15 text-blue-600'
                          }`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                           <div className="flex justify-center">
                            {user.is_active ? (
                              <span className="flex items-center gap-1 text-emerald-500 font-black uppercase text-[8px]">
                                <CheckCircle2 size={10} /> Aktif
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-rose-500 font-black uppercase text-[8px]">
                                <XCircle size={10} /> Non-aktif
                              </span>
                            )}
                           </div>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenModal(user)}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                                isDark ? "bg-white/5 text-slate-400 hover:bg-indigo-600 hover:text-white" : "bg-slate-100 text-slate-400 hover:bg-indigo-600 hover:text-white"
                              }`}
                            >
                              <Edit3 size={12} />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(user.id)}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                                isDark ? "bg-white/5 text-slate-400 hover:bg-rose-600 hover:text-white" : "bg-slate-100 text-slate-400 hover:bg-rose-600 hover:text-white"
                              }`}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!isLoading && (
              <div className={`px-4 py-2.5 border-t text-[9px] font-black uppercase tracking-widest text-slate-400 ${isDark ? "border-white/5" : "border-slate-100"}`}>
                Menampilkan {filteredUsers.length} personil
              </div>
            )}
          </div>
        </main>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingUser ? "Edit Akun Personil" : "Daftarkan Personil Baru"}
        subtitle="Konfigurasi kredensial dan hak akses"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="p-6 space-y-4">
          <div className="space-y-4">
            <Input 
              id="full_name"
              name="full_name"
              label="Nama Lengkap" 
              icon={<Users size={12} />} 
              required 
              value={formData.full_name} 
              onChange={e => setFormData({...formData, full_name: e.target.value})} 
              placeholder="Masukkan nama lengkap..." 
              className="text-xs"
            />
            
            <div className="grid grid-cols-2 gap-4">
              <Input 
                id="username"
                name="username"
                label="Username" 
                icon={<Hash size={12} />} 
                required 
                value={formData.username} 
                onChange={e => setFormData({...formData, username: e.target.value})} 
                placeholder="username_baru" 
                className="text-xs"
              />
              <Select 
                id="role"
                name="role"
                label="Hak Akses (Role)"
                icon={<Shield size={12} />}
                value={formData.role}
                onChange={e => setFormData({...formData, role: e.target.value})}
                options={[
                  { label: "Admin", value: "admin" },
                  { label: "Superadmin", value: "superadmin" }
                ]}
                className="text-xs"
              />
            </div>

            <Input 
              id="password"
              name="password"
              label={editingUser ? "Ubah Password (Kosongkan jika tidak ingin diubah)" : "Password"}
              icon={<Lock size={12} />}
              type="password"
              required={!editingUser}
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
              placeholder="••••••••"
              className="text-xs"
              autoComplete="new-password"
            />

            <div className="grid grid-cols-2 gap-4">
              <Select 
                id="branch_id"
                name="branch_id"
                label="Cabang (Branch)"
                icon={<MapPin size={12} />}
                value={formData.branch_id.toString()}
                onChange={e => setFormData({...formData, branch_id: Number(e.target.value)})}
                options={[
                  { label: "Banjarmasin (Pusat)", value: "1" },
                  { label: "Balikpapan (Regional)", value: "2" },
                  { label: "Samarinda (Regional)", value: "3" }
                ]}
                className="text-xs"
              />
              <Select 
                id="is_active"
                name="is_active"
                label="Status Akun"
                icon={<CheckCircle2 size={12} />}
                value={formData.is_active ? "true" : "false"}
                onChange={e => setFormData({...formData, is_active: e.target.value === "true"})}
                options={[
                  { label: "Aktif", value: "true" },
                  { label: "Non-aktif", value: "false" }
                ]}
                className="text-xs"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-6">
            <button 
              type="button" 
              onClick={() => setIsModalOpen(false)} 
              className={`flex-1 py-3 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border ${
                isDark ? 'border-white/10 text-slate-400 hover:bg-white/5' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              Batal
            </button>
            <button 
              type="submit" 
              className="flex-1 px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center"
            >
              Simpan Perubahan <ChevronRight size={14} className="ml-1.5" />
            </button>
          </div>
        </form>
      </Modal>

      {/* Custom Delete Confirmation Modal */}
      <Modal
        isOpen={deleteUserId !== null}
        onClose={() => setDeleteUserId(null)}
        title="Konfirmasi Hapus Akun"
        subtitle="Tindakan ini tidak dapat dibatalkan"
        maxWidth="max-w-sm"
      >
        <div className="p-6 space-y-4 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500 mb-2">
            <Trash2 size={24} className="animate-pulse" />
          </div>
          <p className="text-xs font-semibold text-slate-500 leading-relaxed">
            Apakah Anda yakin ingin menghapus akun ini dari sistem SABDA? Operator yang bersangkutan tidak akan dapat login kembali.
          </p>
          <div className="flex gap-3 w-full pt-4">
            <button
              onClick={() => setDeleteUserId(null)}
              className={`flex-1 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border ${
                isDark ? 'border-white/10 text-slate-400 hover:bg-white/5' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              Batal
            </button>
            <button
              onClick={handleConfirmDelete}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest transition-all shadow-lg shadow-rose-600/20"
            >
              Ya, Hapus
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
