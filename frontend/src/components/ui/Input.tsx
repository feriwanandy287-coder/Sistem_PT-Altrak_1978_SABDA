import React, { useId } from "react";
import { useTheme } from "next-themes";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({ label, icon, className = "", id, name, ...props }) => {
  const { resolvedTheme: theme } = useTheme();
  const defaultId = useId();
  const inputId = id || defaultId;
  const inputName = name || inputId;
  
  return (
    <div className="space-y-2 w-full">
      {label && (
        <label htmlFor={inputId} className="flex items-center text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">
          {icon && <span className="mr-2">{icon}</span>}
          {label}
        </label>
      )}
      <input 
        id={inputId} 
        name={inputName} 
        className={`w-full px-6 py-4 rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500/30 ${
          theme === "dark" 
            ? "bg-white/5 border-white/10 text-white placeholder:text-slate-600" 
            : "bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300"
        } ${className}`}
        {...props}
      />
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  icon?: React.ReactNode;
  options: { label: string; value: string | number }[];
}

export const Select: React.FC<SelectProps> = ({ label, icon, options, className = "", id, name, ...props }) => {
  const { resolvedTheme: theme } = useTheme();
  const defaultId = useId();
  const selectId = id || defaultId;
  const selectName = name || selectId;

  return (
    <div className="space-y-2 w-full">
      {label && (
        <label htmlFor={selectId} className="flex items-center text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">
          {icon && <span className="mr-2">{icon}</span>}
          {label}
        </label>
      )}
      <div className="relative">
        <select 
          id={selectId} 
          name={selectName} 
          className={`w-full px-6 py-4 rounded-2xl text-sm font-black transition-all outline-none appearance-none cursor-pointer focus:ring-4 focus:ring-blue-500/10 ${
            theme === "dark" 
              ? "bg-white/5 border-white/10 text-white" 
              : "bg-slate-50 border-slate-100 text-slate-700"
          } ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className={theme === "dark" ? "bg-slate-900 text-white" : ""}>{opt.label}</option>
          ))}
        </select>
        <div className={`absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none ${theme === "dark" ? "text-slate-600" : "text-slate-400"}`}>
           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" />
           </svg>
        </div>
      </div>
    </div>
  );
};

