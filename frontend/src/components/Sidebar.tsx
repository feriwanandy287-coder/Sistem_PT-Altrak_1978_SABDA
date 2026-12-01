"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard,
  Users,
  Building2,
  FileText,
  Cpu,
  Layers,
  ClipboardCheck,
  History,
  Settings,
  Power,
  ChevronDown,
  Search,
  Clock,
  Archive
} from "lucide-react";

import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient, isUnauthorizedApiError, logout as apiLogout } from "@/lib/api-client";

export default function Sidebar() {
  const pathname = usePathname();
  const { resolvedTheme: theme } = useTheme();
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const { t, language } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [isIomOpen, setIsIomOpen] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const isIomActive = pathname.startsWith("/iom");

  useEffect(() => {
    setMounted(true);
    if (isIomActive) setIsIomOpen(true);

    const fetchSession = async () => {
      try {
        const res = await apiClient(`/api/session?_cb=${Date.now()}`);
        if (res.ok) {
          const data = await res.json();
          const user = data.data?.user;
          if (user) {
            setRole(user.role);
            setUsername(user.username);
            setFullName(user.full_name);
          }
        }
      } catch (err: any) {
        if (!isUnauthorizedApiError(err)) {
          console.error("Failed to fetch session:", err);
        }
      }
    };
    fetchSession();
  }, [isIomActive]);

  // Static Tailwind class map to avoid dynamic class generation issues
  const COLOR_MAP: Record<string, any> = {
    blue: { text: 'text-blue-500', bg: 'bg-blue-500/10', bg600: 'bg-blue-600', badgeBg: 'bg-blue-500/10', badgeText: 'text-blue-500', shadowSmall: 'shadow-[0_0_15px_rgba(59,130,246,0.18)]' },
    teal: { text: 'text-teal-500', bg: 'bg-teal-500/10', bg600: 'bg-teal-600', badgeBg: 'bg-teal-500/10', badgeText: 'text-teal-500', shadowSmall: 'shadow-[0_0_15px_rgba(20,184,166,0.12)]' },
    indigo: { text: 'text-indigo-500', bg: 'bg-indigo-500/10', bg600: 'bg-indigo-600', badgeBg: 'bg-indigo-500/10', badgeText: 'text-indigo-500', shadowSmall: 'shadow-[0_0_15px_rgba(99,102,241,0.12)]' },
    purple: { text: 'text-purple-500', bg: 'bg-purple-500/10', bg600: 'bg-purple-600', badgeBg: 'bg-purple-500/10', badgeText: 'text-purple-500', shadowSmall: 'shadow-[0_0_15px_rgba(139,92,246,0.12)]' },
    emerald: { text: 'text-emerald-500', bg: 'bg-emerald-500/10', bg600: 'bg-emerald-600', badgeBg: 'bg-emerald-500/10', badgeText: 'text-emerald-500', shadowSmall: 'shadow-[0_0_15px_rgba(16,185,129,0.12)]' },
    slate: { text: 'text-slate-500', bg: 'bg-slate-500/10', bg600: 'bg-slate-600', badgeBg: 'bg-slate-500/10', badgeText: 'text-slate-500', shadowSmall: 'shadow-[0_0_15px_rgba(100,116,139,0.06)]' },
    orange: { text: 'text-orange-500', bg: 'bg-orange-500/10', bg600: 'bg-orange-600', badgeBg: 'bg-orange-500/10', badgeText: 'text-orange-500', shadowSmall: 'shadow-[0_0_15px_rgba(249,115,22,0.12)]' },
    cyan: { text: 'text-cyan-500', bg: 'bg-cyan-500/10', bg600: 'bg-cyan-600', badgeBg: 'bg-cyan-500/10', badgeText: 'text-cyan-500', shadowSmall: 'shadow-[0_0_15px_rgba(6,182,212,0.12)]' },
  };

  const handleLogout = async () => {
    try {
      await apiLogout();
    } catch (err) {
      console.error("Logout failed:", err);
      // fallback redirect
      window.location.href = "/login";
    }
  };

  const menuGroups = useMemo(() => {
    const isSuper = role === "superadmin";

    const systemItems = [
      { name: "Data Vault", href: "/data-vault", icon: Archive, color: "slate" },
      { name: t.sidebar.auditLogs, href: "/audit-logs", icon: History, color: "orange" },
      { name: language === "ID" ? "Manajemen Pengguna" : "User Management", href: "/user-management", icon: Users, color: "cyan" },
      { name: t.sidebar.settings, href: "/settings", icon: Settings, color: "slate" },
    ].filter(() => {
      // Hide system/admin settings from non-superadmins
      return isSuper;
    });

    const groups = [
      {
        title: language === "ID" ? "Hub Utama" : "Main Hub",
        items: [
          { name: t.sidebar.dashboard, href: "/dashboard", icon: LayoutDashboard, color: "blue" },
        ]
      },
      {
        title: language === "ID" ? "Operasional" : "Operations",
        items: [
          { name: t.sidebar.customerProfile, href: "/customer-profile", icon: Building2, color: "teal" },
          {
            name: language === "ID" ? "Manajemen IOM" : "IOM Management",
            icon: FileText,
            color: "indigo",
            isDropdown: true,
            isOpen: isIomOpen,
            setOpen: setIsIomOpen,
            active: isIomActive,
            subItems: [
              { name: t.sidebar.memoCreditLimit, href: "/iom/credit-limit" },
              { name: t.sidebar.memoServiceParts, href: "/iom/service-parts" },
              { name: t.sidebar.memoServiceKalibrasi, href: "/iom/service-kalibrasi" },
            ]
          },
          { name: t.sidebar.isr, href: "/isr", icon: Cpu, color: "purple" },
          { name: language === "ID" ? "PO Tertunggak" : "PO Outstanding", href: "/po-outstanding", icon: Layers, color: "blue", badge: "12" },
          { name: language === "ID" ? "Laporan Harian" : "Daily Reports", href: "/daily-reports", icon: ClipboardCheck, color: "emerald", badge: "New" },
        ]
      }
    ];

    if (systemItems.length > 0) {
      groups.push({
        title: language === "ID" ? "Sistem & Admin" : "System & Admin",
        items: systemItems
      });
    }

    return groups;
  }, [role, isIomOpen, isIomActive, t, language]);

  const filteredGroups = useMemo(() => {
    if (!searchQuery) return menuGroups;
    return menuGroups.map(group => ({
      ...group,
      items: group.items.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.subItems && item.subItems.some(sub => sub.name.toLowerCase().includes(searchQuery.toLowerCase())))
      )
    })).filter(group => group.items.length > 0);
  }, [menuGroups, searchQuery]);

  if (!mounted) return null;

  return (
    <aside className={`print:hidden fixed top-0 left-0 z-50 h-screen transition-all duration-500 ease-in-out flex flex-col border-r ${theme === "dark"
      ? "bg-slate-950 border-white/5 shadow-2xl"
      : "bg-white border-slate-200 shadow-xl"
      } ${isSidebarCollapsed ? "w-20" : "w-72"
      }`}>
      {/* Premium Background Glows */}
      <div className={`absolute top-0 left-0 w-full h-64 pointer-events-none opacity-50 ${theme === "dark" ? "bg-gradient-to-b from-blue-600/10 to-transparent" : "bg-gradient-to-b from-slate-100 to-transparent"
        }`}></div>

      {/* Header */}
      <div className={`relative h-24 flex items-center border-b transition-all duration-500 ${theme === "dark" ? "border-white/5" : "border-slate-100"
        } ${isSidebarCollapsed ? "px-0 justify-center" : "px-8"
        }`}>
        <Link href="/" className="flex items-center space-x-4 group">
          <div className="w-12 h-12 rounded-2xl bg-white dark:bg-white/5 flex items-center justify-center shadow-lg border border-slate-200 dark:border-white/10 group-hover:scale-105 transition-all duration-300 shrink-0 overflow-hidden p-1.5">
            <img
              src="/assets/img/altrak-logo.png"
              alt="Altrak Logo"
              width={40}
              height={40}
              style={{ width: 'auto', height: '40px' }}
              className="object-contain w-full h-full"
            />
          </div>
          {!isSidebarCollapsed && (
            <div className="flex flex-col animate-in fade-in slide-in-from-left-4 duration-500">
              <span className={`font-black text-sm tracking-[0.1em] leading-none ${theme === "dark" ? "text-white" : "text-slate-900"}`}>PT. ALTRAK 1978</span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] mt-1">Banjarmasin</span>
            </div>
          )}
        </Link>
      </div>

      {/* Sidebar Search - Filter */}
      {!isSidebarCollapsed && (
        <div className="px-6 pt-6 pb-2">
          <div className={`relative flex items-center rounded-xl border transition-all ${theme === "dark" ? "bg-white/5 border-white/5 focus-within:border-blue-500/50" : "bg-slate-50 border-slate-100 focus-within:border-blue-500/30"
            }`}>
            <Search size={14} className="absolute left-3 text-slate-400" />
            <input id="field-onq0x" name="field-onq0x"
              type="text"
              placeholder="Filter menu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent pl-9 pr-4 py-2 text-[11px] font-bold outline-none text-slate-700 dark:text-slate-300 placeholder:text-slate-500"
            />
          </div>
        </div>
      )}

      {/* Navigation List */}
      <nav className={`relative flex-1 py-4 space-y-6 overflow-y-auto custom-scrollbar transition-all duration-500 ${isSidebarCollapsed ? "px-3" : "px-4"
        }`}>
        {filteredGroups.map((group, gIdx) => (
          <div key={gIdx} className="space-y-1">
            {!isSidebarCollapsed && (
              <div className="px-4 mb-2 text-[9px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.3em] animate-in fade-in duration-700">
                {group.title}
              </div>
            )}

            <div className="space-y-1">
              {group.items.map((item, idx) => {
                const isActive = item.isDropdown
                  ? item.active
                  : pathname === item.href || (item.href === "/dashboard" && pathname === "/");
                const mapped = COLOR_MAP[item.color ?? 'blue'] ?? COLOR_MAP.blue;
                const glowClass = isActive ? mapped.shadowSmall : "";
                const iconClasses = isActive
                  ? `${mapped.bg600} border-transparent text-white ${mapped.shadowSmall}`
                  : (theme === "dark" ? "bg-slate-900 border-white/5 text-slate-500" : "bg-white border-slate-100 text-slate-400");

                return (
                  <div key={idx} className="relative group">
                    {/* Mini Mode Hover sub-menu indicator */}
                    {isSidebarCollapsed && item.isDropdown && (
                      <div className="absolute top-0 right-0 w-2 h-2 bg-blue-500 rounded-full border border-slate-950 z-10"></div>
                    )}

                    {/* Active Floating Pill Background */}
                    {isActive && !isSidebarCollapsed && (
                      <div className={`absolute inset-0 rounded-2xl transition-all duration-500 ${theme === "dark" ? "bg-white/[0.03]" : "bg-slate-100"
                        }`}></div>
                    )}

                    {/* Tooltip for Mini Mode */}
                    {isSidebarCollapsed && (
                      <div className="absolute left-full ml-4 px-3 py-2 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-[100] shadow-xl whitespace-nowrap border border-white/10">
                        {item.name}
                        {item.badge && <span className="ml-2 text-blue-400">{item.badge}</span>}
                        <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-slate-900 border-l border-b border-white/10 rotate-45"></div>
                      </div>
                    )}

                    {item.isDropdown ? (
                      <div className="relative">
                        <div className="flex items-center flex-1">
                          <Link
                            href="/iom"
                            className={`flex-1 flex items-center py-3 rounded-2xl transition-all duration-300 relative ${isSidebarCollapsed ? "px-0 justify-center" : "px-3"
                              } ${isActive
                                ? (theme === "dark" ? "text-white" : "text-blue-600")
                                : (theme === "dark" ? "text-slate-400 hover:text-slate-200" : "text-slate-500 hover:text-slate-900")
                              }`}
                          >
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-500 shrink-0 border ${glowClass} ${iconClasses}`}>
                              <item.icon size={18} />
                            </div>
                            {!isSidebarCollapsed && <span className="ml-3 font-bold text-[13px] tracking-tight">{item.name}</span>}
                          </Link>
                          {!isSidebarCollapsed && (
                            <button
                              onClick={() => item.setOpen && item.setOpen(!item.isOpen)}
                              className={`p-3 mr-1 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition-all ${item.isOpen ? "rotate-180" : ""
                                }`}
                            >
                              <ChevronDown size={14} />
                            </button>
                          )}
                        </div>

                        {!isSidebarCollapsed && (
                          <div className={`overflow-hidden transition-all duration-500 ${item.isOpen ? "max-h-64 opacity-100 mt-1" : "max-h-0 opacity-0"}`}>
                            <div className="pl-12 space-y-1 border-l-2 border-slate-100 dark:border-white/5 ml-5">
                              {item.subItems?.map((sub, sIdx) => (
                                <Link
                                  key={sIdx}
                                  href={sub.href}
                                  className={`block py-2 px-4 rounded-xl text-[11px] font-bold transition-all duration-300 ${pathname === sub.href
                                    ? (theme === "dark" ? "text-blue-400" : "text-blue-600")
                                    : (theme === "dark" ? "text-slate-500 hover:text-slate-300" : "text-slate-400 hover:text-slate-700")
                                    }`}
                                >
                                  {sub.name}
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link
                        href={item.href || "#"}
                        className={`flex items-center justify-between py-3 rounded-2xl transition-all duration-300 relative ${isSidebarCollapsed ? "px-0 justify-center" : "px-3"
                          } ${isActive
                            ? (theme === "dark" ? "text-white" : "text-blue-600")
                            : (theme === "dark" ? "text-slate-400 hover:text-slate-200" : "text-slate-500 hover:text-slate-900")
                          }`}
                      >
                        <div className="flex items-center">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-500 shrink-0 border ${glowClass} ${iconClasses} ${isActive ? 'shadow-lg' : ''}`}>
                            <item.icon size={18} />
                          </div>
                          {!isSidebarCollapsed && <span className="ml-3 font-bold text-[13px] tracking-tight">{item.name}</span>}
                        </div>

                        {!isSidebarCollapsed && item.badge && (
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tighter ${item.color === 'emerald' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'
                            }`}>
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer - User Profile */}
      <div className={`relative mt-auto border-t transition-all duration-500 ${theme === "dark" ? "border-white/5 bg-slate-950/80" : "border-slate-100 bg-slate-50/30"
        } ${isSidebarCollapsed ? "p-4 flex flex-col items-center space-y-4" : "p-6"
        }`}>
        <div className={`flex items-center rounded-2xl transition-all duration-500 border ${theme === "dark" ? "bg-white/5 border-white/5" : "bg-white border-slate-200 shadow-sm"
          } ${isSidebarCollapsed ? "p-0 bg-transparent border-none" : "p-3"
          }`}>
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-xs shadow-lg shadow-blue-900/20 shrink-0 uppercase">
              {fullName ? fullName.charAt(0) : "A"}
            </div>
            {/* Live Online Indicator */}
            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-950 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
          </div>

          {!isSidebarCollapsed && (
            <div className="ml-3 overflow-hidden">
              <p className={`text-xs font-black truncate capitalize leading-tight ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
                {fullName || "Administrator"}
              </p>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest truncate">
                  {role || "Altrak User"}
                </p>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={handleLogout}
          className={`flex items-center justify-center bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white rounded-2xl transition-all duration-300 group ${isSidebarCollapsed ? "w-10 h-10 p-0" : "w-full px-4 py-3.5"
            }`}
          title={t.sidebar.logout}
        >
          <Power size={18} className="group-hover:rotate-90 transition-transform duration-500 shrink-0" />
          {!isSidebarCollapsed && <span className="ml-3 font-black text-[11px] uppercase tracking-widest">{t.sidebar.logout}</span>}
        </button>
      </div>
    </aside>
  );
}
