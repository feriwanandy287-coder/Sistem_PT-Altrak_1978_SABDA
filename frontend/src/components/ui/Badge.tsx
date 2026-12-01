import React from "react";
import { useTheme } from "next-themes";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "danger" | "warning" | "info" | "outline";
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = "default", className = "" }) => {
  const { resolvedTheme: theme } = useTheme();
  const baseStyles = "px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-[0.15em] inline-flex items-center transition-all duration-300";
  
  const variants = {
    default: theme === "dark" ? "bg-white/5 text-slate-400" : "bg-slate-100 text-slate-500",
    success: theme === "dark" ? "bg-emerald-500/10 text-emerald-400" : "bg-emerald-100 text-emerald-700",
    danger: theme === "dark" ? "bg-rose-500/10 text-rose-400" : "bg-rose-100 text-rose-700",
    warning: theme === "dark" ? "bg-amber-500/10 text-amber-400" : "bg-amber-100 text-amber-700",
    info: theme === "dark" ? "bg-blue-500/10 text-blue-400" : "bg-blue-100 text-blue-700",
    outline: theme === "dark" ? "border border-white/10 text-slate-500" : "border border-slate-200 text-slate-400"
  };

  return (
    <span className={`${baseStyles} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};
