import React from "react";
import { useTheme } from "next-themes";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "premium" | "glass";
}

export const Card: React.FC<CardProps> = ({ children, className = "", variant = "premium" }) => {
  const { resolvedTheme: theme } = useTheme();
  const baseStyles = "rounded-[2.5rem] overflow-hidden transition-all duration-500 shadow-lg";
  
  const variants = {
    default: theme === "dark" 
      ? "bg-slate-900/40 border-white/5" 
      : "bg-white border-slate-50",
    premium: theme === "dark"
      ? "bg-slate-900/60 border-white/10 shadow-2xl shadow-black/20"
      : "bg-white border-slate-50 shadow-[0_20px_50px_rgba(37,99,235,0.04)]",
    glass: theme === "dark"
      ? "bg-slate-950/40 backdrop-blur-xl border border-white/5"
      : "bg-white/70 backdrop-blur-xl border border-white/20"
  };

  return (
    <div className={`${baseStyles} ${variants[variant]} ${className}`}>
      {children}
    </div>
  );
};

export const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => {
  const { resolvedTheme: theme } = useTheme();
  return (
    <div className={`px-8 py-6 border-b ${theme === "dark" ? "border-white/5" : "border-slate-50"} ${className}`}>{children}</div>
  );
};

export const CardContent: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`p-8 ${className}`}>{children}</div>
);
