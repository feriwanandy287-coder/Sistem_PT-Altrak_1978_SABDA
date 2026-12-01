"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Search, 
  Command, 
  LayoutDashboard, 
  Users, 
  FileText, 
  ShieldCheck, 
  History, 
  Settings,
  X,
  ArrowRight
} from "lucide-react";
import { useTheme } from "next-themes";

const QUICK_ACTIONS = [
  { id: "dash", title: "Dashboard", path: "/", icon: LayoutDashboard, category: "Navigation" },
  { id: "cust", title: "Customer Profile", path: "/customer-profile", icon: Users, category: "Management" },
  { id: "iom", title: "IOM Management", path: "/iom", icon: FileText, category: "Operational" },
  { id: "isr", title: "ISR Management", path: "/isr", icon: ShieldCheck, category: "Operational" },
  { id: "logs", title: "Audit Logs", path: "/audit-logs", icon: History, category: "System" },
  { id: "settings", title: "Settings", path: "/settings", icon: Settings, category: "Preference" },
];

export const CommandMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter actions based on search
  const filteredActions = QUICK_ACTIONS.filter(action => 
    action.title.toLowerCase().includes(search.toLowerCase()) ||
    action.category.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (filteredActions.length > 0 ? (prev + 1) % filteredActions.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (filteredActions.length > 0 ? (prev - 1 + filteredActions.length) % filteredActions.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredActions[selectedIndex]) {
        handleSelect(filteredActions[selectedIndex].path);
      }
    }
  };

  const handleSelect = (path: string) => {
    router.push(path);
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-md animate-in fade-in duration-300" 
        onClick={() => setIsOpen(false)}
      />

      {/* Modal Container */}
      <div className={`relative w-full max-w-2xl flex flex-col overflow-hidden rounded-[2.5rem] border shadow-[0_32px_120px_rgba(0,0,0,0.5)] animate-in zoom-in-95 duration-300 ${
        theme === "dark" 
          ? "bg-slate-900/90 border-white/10" 
          : "bg-white/90 border-slate-200"
      }`}>
        {/* Search Header */}
        <div className="p-6 border-b border-white/5 flex items-center space-x-4">
          <Search size={22} className={theme === "dark" ? "text-slate-500" : "text-slate-400"} />
          <input id="field-mkaof" name="field-mkaof" 
            ref={inputRef}
            type="text" 
            placeholder="Type a command or search..."
            className="flex-1 bg-transparent border-none outline-none text-lg font-bold text-slate-900 dark:text-white placeholder:text-slate-500"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/5">
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ESC</span>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-500"
          >
            <X size={20} />
          </button>
        </div>

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto max-h-[400px] p-4 space-y-6 custom-scrollbar">
          {filteredActions.length > 0 ? (
            <div className="space-y-2">
              <p className="px-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Quick Navigation</p>
              <div className="space-y-1">
                {filteredActions.map((action, idx) => (
                  <button
                    key={action.id}
                    onClick={() => handleSelect(action.path)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-200 group ${
                      selectedIndex === idx 
                        ? (theme === "dark" ? "bg-white/10 translate-x-1" : "bg-blue-50 translate-x-1") 
                        : "hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center space-x-4 text-left">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                        selectedIndex === idx 
                          ? "bg-blue-500 text-white" 
                          : (theme === "dark" ? "bg-white/5 text-slate-400" : "bg-slate-100 text-slate-500")
                      }`}>
                        <action.icon size={20} />
                      </div>
                      <div>
                        <p className={`text-sm font-black tracking-tight ${
                          theme === "dark" ? "text-white" : "text-slate-900"
                        }`}>{action.title}</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{action.category}</p>
                      </div>
                    </div>
                    <ArrowRight size={18} className={`transition-all duration-300 ${
                      selectedIndex === idx ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4"
                    } ${theme === "dark" ? "text-white" : "text-blue-600"}`} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
               <div className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-4 text-slate-400">
                  <Command size={32} />
               </div>
               <p className="text-sm font-black text-slate-400 uppercase tracking-widest">No matching commands found</p>
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className={`p-4 border-t flex items-center justify-between ${
          theme === "dark" ? "border-white/5 bg-black/20" : "border-slate-100 bg-slate-50"
        }`}>
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <kbd className="px-2 py-1 rounded bg-slate-200 dark:bg-white/10 text-[9px] font-black">↑↓</kbd>
              <span className="text-[9px] font-bold text-slate-500 uppercase">Navigate</span>
            </div>
            <div className="flex items-center space-x-2">
              <kbd className="px-2 py-1 rounded bg-slate-200 dark:bg-white/10 text-[9px] font-black">ENTER</kbd>
              <span className="text-[9px] font-bold text-slate-500 uppercase">Select</span>
            </div>
          </div>
          <div className="flex items-center space-x-2 text-[9px] font-black text-slate-400 italic">
            <Command size={10} />
            <span>Altrak Intelligent Engine</span>
          </div>
        </div>
      </div>
    </div>
  );
};
