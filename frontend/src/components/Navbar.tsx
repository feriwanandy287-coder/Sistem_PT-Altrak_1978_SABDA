"use client";

import { useState, useEffect } from "react";
import { Search, Globe, Bell, Maximize, Minimize, Menu, Clock, Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import { useToast } from "@/context/ToastContext";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient, isUnauthorizedApiError } from "@/lib/api-client";

export default function Navbar() {
  const { resolvedTheme: theme, setTheme } = useTheme();
  const toggleTheme = () => setTheme(theme === "light" ? "dark" : "light");
  const toggleSidebar = useUIStore((state) => state.toggleSidebar);
  const { toast } = useToast();
  const { language, changeLanguage, t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [alertsCount, setAlertsCount] = useState(0);
  const [showNotification, setShowNotification] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const handleNotification = () => {
    setShowNotification(!showNotification);
    if (langDropdownOpen) setLangDropdownOpen(false);
  };

  const handleLanguage = () => {
    setLangDropdownOpen(!langDropdownOpen);
  };

  const selectLanguage = (lang: "ID" | "EN") => {
    changeLanguage(lang);
    setLangDropdownOpen(false);
    toast(lang === 'ID' ? "Bahasa diubah ke: Indonesia" : "Language changed to: English", "success");
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        toast(`${t.navbar.failedFullscreen}: ${err.message}`, "error");
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    setMounted(true);
    
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString(language === 'ID' ? "id-ID" : "en-US", { hour12: false }));
      setDateStr(now.toLocaleDateString(language === 'ID' ? "id-ID" : "en-US", { 
        weekday: 'short', 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric' 
      }).toUpperCase());
    };
    updateTime();

    const timer = setInterval(updateTime, 1000);

    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);

    const fetchAlerts = async () => {
      try {
        const res = await apiClient("/api/dashboard/alerts");
        if (res.ok) {
          const json = await res.json();
          setAlerts(json.data?.items || []);
          setAlertsCount(json.data?.count || 0);
        }
      } catch (err) {
        if (!isUnauthorizedApiError(err)) {
          console.error("Failed to load alerts", err);
        }
      }
    };
    
    fetchAlerts();
    const alertTimer = setInterval(fetchAlerts, 60000); // Polling every minute

    return () => {
      clearInterval(timer);
      clearInterval(alertTimer);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [language]);

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim() !== "") {
       toast(`${t.navbar.searching} "${searchQuery}" ${t.navbar.searchAcross}`, "info");
       // In a real app, this would push to a global search page: router.push(`/search?q=${searchQuery}`)
       setSearchQuery("");
    }
  };

  if (!mounted) return <div className="h-20 w-full" />;

  return (
    <nav className={`print:hidden h-20 flex items-center justify-between px-6 lg:px-10 transition-all duration-500 sticky top-0 z-[40] ${
      scrolled 
        ? (theme === "dark" ? "bg-slate-900/95 backdrop-blur-2xl shadow-2xl h-16" : "bg-white/95 backdrop-blur-2xl shadow-lg h-16") 
        : (theme === "dark" ? "bg-slate-950/60 backdrop-blur-xl border-b border-white/5" : "bg-white border-b border-slate-100")
    }`}>
      {/* Left: Branding & Hub Title */}
      <div className="flex items-center space-x-6">
        <button 
          onClick={toggleSidebar}
          className="p-2.5 bg-white/50 dark:bg-white/5 hover:bg-slate-900 dark:hover:bg-blue-600 hover:text-white rounded-2xl transition-all duration-300 border border-slate-200/50 dark:border-white/5 shadow-sm"
        >
          <Menu size={20} />
        </button>
        
        <div className="flex flex-col">
          <h2 className="text-lg lg:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none mb-1">
            {t.navbar.operationalHub}
          </h2>
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></span>
            </span>
            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">{t.navbar.coreMode}</span>
          </div>
        </div>
      </div>

      {/* Center: Search (Global Universal Search) */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-8 relative group">
        <Search size={18} className="absolute left-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
        <input id="field-c2sz7" name="field-c2sz7" 
          type="text" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={handleSearch}
          placeholder={t.navbar.searchPlaceholder} 
          className={`w-full pl-12 pr-12 py-2.5 rounded-xl text-sm font-bold transition-all outline-none border ${
            theme === "dark" 
              ? "bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:bg-white/10" 
              : "bg-slate-50 border-slate-200/60 text-slate-700 placeholder:text-slate-400 focus:bg-white focus:border-blue-500/30 focus:shadow-xl focus:shadow-blue-900/5 shadow-sm"
          }`}
        />
        <div className="absolute right-4 flex items-center space-x-1 opacity-40 group-hover:opacity-100 transition-opacity pointer-events-none">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-[9px] font-black border border-slate-300 dark:border-white/10">↵</kbd>
        </div>
      </div>

      {/* Right: Actions & Clock */}
      <div className="flex items-center space-x-3 lg:space-x-8">
        {/* Live Clock Section */}
        <div className="hidden xl:flex items-center space-x-4 px-6 border-r border-slate-200/50 dark:border-white/5">
          <div className="flex flex-col text-right">
            <span className="text-sm font-black text-slate-800 dark:text-slate-200 tabular-nums leading-none mb-1">
              {mounted ? time : "00:00:00"}
            </span>
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none">
              {mounted ? dateStr : "MON, 01 JAN 2024"}
            </span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-white dark:bg-white/5 border border-slate-200/50 dark:border-white/5 flex items-center justify-center text-blue-500 shadow-sm">
            <Clock size={16} />
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {/* Theme Toggle Button */}
          <button 
            onClick={toggleTheme}
            className="p-3 text-slate-400 dark:text-slate-500 hover:bg-blue-600 dark:hover:bg-blue-600 hover:text-white rounded-2xl transition-all duration-300 group"
          >
            {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
          </button>

          <div className="relative">
            <button 
              onClick={handleNotification}
              className="p-3 text-slate-400 dark:text-slate-500 hover:bg-blue-600 dark:hover:bg-blue-600 hover:text-white rounded-2xl transition-all duration-300 relative group"
            >
              <Bell size={20} className={alertsCount > 0 ? "animate-[wiggle_1s_ease-in-out_infinite]" : ""} />
              {alertsCount > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center">
                   <span className="absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75 animate-ping"></span>
                </span>
              )}
            </button>
            {showNotification && (
              <div className={`absolute top-full right-0 mt-2 w-80 sm:w-96 rounded-2xl shadow-2xl overflow-hidden border z-50 transition-all ${
                theme === "dark" ? "bg-slate-800 border-white/10" : "bg-white border-slate-200"
              }`}>
                <div className={`p-4 border-b flex justify-between items-center ${theme === "dark" ? "border-white/10 bg-slate-900/50" : "border-slate-100 bg-slate-50"}`}>
                   <h4 className="text-xs font-black uppercase tracking-widest flex items-center gap-2">
                      <Bell size={14} className="text-rose-500" /> {t.navbar.actionRequired}
                   </h4>
                   <span className="text-[10px] font-bold text-slate-500">{alertsCount} {t.navbar.overdue}</span>
                </div>
                <div className="max-h-80 overflow-y-auto custom-scrollbar p-2">
                   {alerts.length === 0 ? (
                      <div className="p-8 text-center text-slate-500">
                         <p className="text-[10px] font-black uppercase tracking-widest">{t.navbar.optimalState}</p>
                         <p className="text-[9px] mt-1 font-bold">{t.navbar.noPending}</p>
                      </div>
                   ) : (
                       alerts.map((alert, idx) => (
                          <div key={idx} className={`p-3 rounded-xl mb-1 cursor-pointer transition-colors ${
                            theme === "dark" ? "hover:bg-white/5" : "hover:bg-slate-50"
                          }`}>
                             <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                {alert.warning_msg || `${t.navbar.outstanding} ${alert.document_type}: ${alert.customer_name}`}
                             </p>
                             <div className="flex flex-col gap-1 mt-2">
                                {alert.warning_msg && (
                                   <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                      Customer: <span className="text-indigo-500">{alert.customer_name}</span>
                                   </p>
                                )}
                                <div className="flex items-center gap-2">
                                   <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-rose-500/10 text-rose-600">
                                      {language === 'ID' ? `Lewat ${alert.days_overdue} Hari` : `Overdue by ${alert.days_overdue} Days`}
                                   </span>
                                   <span className="text-[9px] font-bold text-slate-400">
                                      {t.navbar.from} {new Date(alert.pso_date || alert.created_at).toLocaleDateString()}
                                   </span>
                                </div>
                             </div>
                          </div>
                       ))
                   )}
                </div>
              </div>
            )}
          </div>
          <div className="relative">
            <button 
              onClick={handleLanguage}
              className="p-3 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 rounded-2xl transition-all flex items-center space-x-1"
            >
              <Globe size={20} />
              <span className="text-[10px] font-bold">{language}</span>
            </button>
            
            {langDropdownOpen && (
              <div className={`absolute top-full right-0 mt-2 w-36 rounded-xl shadow-2xl overflow-hidden border z-50 transition-all ${
                theme === "dark" ? "bg-slate-800 border-white/10" : "bg-white border-slate-200"
              }`}>
                <button 
                  onClick={() => selectLanguage("ID")}
                  className={`w-full text-left px-4 py-2.5 text-xs font-bold hover:bg-slate-50 dark:hover:bg-white/5 transition-colors ${language === 'ID' ? (theme === 'dark' ? 'text-blue-400 bg-white/5' : 'text-blue-600 bg-slate-50') : (theme === 'dark' ? 'text-slate-300' : 'text-slate-700')}`}
                >
                  🇮🇩 Indonesia
                </button>
                <button 
                  onClick={() => selectLanguage("EN")}
                  className={`w-full text-left px-4 py-2.5 text-xs font-bold hover:bg-slate-50 dark:hover:bg-white/5 transition-colors ${language === 'EN' ? (theme === 'dark' ? 'text-blue-400 bg-white/5' : 'text-blue-600 bg-slate-50') : (theme === 'dark' ? 'text-slate-300' : 'text-slate-700')}`}
                >
                  🇬🇧 English
                </button>
              </div>
            )}
          </div>
          <button 
            onClick={toggleFullscreen}
            className="p-3 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 rounded-2xl transition-all"
          >
            {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
          </button>
        </div>
      </div>
    </nav>
  );
}

