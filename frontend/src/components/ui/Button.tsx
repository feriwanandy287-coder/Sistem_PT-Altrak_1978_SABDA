import React from "react";
import { useTheme } from "next-themes";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "success";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = "primary", 
  size = "md", 
  isLoading = false,
  className = "",
  disabled,
  ...props 
}) => {
  const { resolvedTheme: theme } = useTheme();
  const baseStyles = "inline-flex items-center justify-center rounded-2xl font-black uppercase tracking-widest transition-all duration-300 active:scale-[0.97] hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50 disabled:pointer-events-none";
  
  const variants = {
    primary: theme === "dark"
      ? "bg-white text-slate-900 hover:bg-slate-100 shadow-lg shadow-white/5"
      : "bg-slate-900 text-white hover:bg-black shadow-lg shadow-slate-900/10",
    secondary: "bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-600/20",
    outline: theme === "dark"
      ? "bg-transparent border border-white/10 text-slate-400 hover:border-white/30 hover:text-white"
      : "bg-transparent border-2 border-slate-200 text-slate-500 hover:border-slate-900 hover:text-slate-900",
    danger: "bg-rose-500/10 text-rose-500 hover:bg-rose-600 hover:text-white",
    success: "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-600 hover:text-white",
    ghost: theme === "dark"
      ? "bg-transparent text-slate-400 hover:bg-white/5 hover:text-white"
      : "bg-transparent text-slate-500 hover:bg-slate-100"
  };

  const sizes = {
    sm: "px-4 py-2 text-[8px]",
    md: "px-6 py-3.5 text-[10px]",
    lg: "px-10 py-5 text-[12px]",
    icon: "p-3"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={isLoading || disabled}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin h-4 w-4 mr-2" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      ) : null}
      {children}
    </button>
  );
};
