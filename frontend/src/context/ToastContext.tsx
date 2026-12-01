"use client";

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useTheme } from "next-themes";

type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";

  const toast = useCallback((message: string, type: ToastType = "info") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      
      {/* Toast Container */}
      <div className="fixed bottom-10 right-10 z-[200] flex flex-col space-y-4 pointer-events-none">
        {toasts.map((t) => (
          <div 
            key={t.id}
            className={`pointer-events-auto min-w-[300px] flex items-center justify-between p-5 rounded-3xl border shadow-2xl animate-in slide-in-from-right-10 duration-500 ${
              theme === "dark" 
                ? "bg-slate-900/90 border-white/10 backdrop-blur-xl" 
                : "bg-white border-slate-100 shadow-blue-900/10"
            }`}
          >
            <div className="flex items-center space-x-4">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                t.type === "success" ? "bg-emerald-500/20 text-emerald-500" :
                t.type === "error" ? "bg-rose-500/20 text-rose-500" :
                "bg-blue-500/20 text-blue-500"
              }`}>
                {t.type === "success" && <CheckCircle2 size={20} />}
                {t.type === "error" && <AlertCircle size={20} />}
                {t.type === "info" && <Info size={20} />}
              </div>
              <p className={`text-sm font-bold ${theme === "dark" ? "text-white" : "text-slate-700"}`}>
                {t.message}
              </p>
            </div>
            <button 
              onClick={() => removeToast(t.id)}
              className="p-2 hover:bg-white/5 rounded-full text-slate-400 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within a ToastProvider");
  return context;
};
