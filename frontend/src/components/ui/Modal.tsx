import React from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export const Modal: React.FC<ModalProps> = ({ 
  isOpen, 
  onClose, 
  title, 
  subtitle, 
  children,
  maxWidth = "max-w-2xl"
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={onClose}></div>
      
      <div className={`relative bg-white dark:bg-slate-900 dark:text-white rounded-[3rem] w-full ${maxWidth} shadow-[0_50px_100px_rgba(0,0,0,0.4)] overflow-hidden animate-card-enter border border-slate-100 dark:border-white/10`}>
        {/* Modal Header */}
        <div className="px-10 py-8 bg-slate-900 text-white relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-[80px] -mr-32 -mt-32"></div>
          <div className="relative z-10 flex justify-between items-start">
            <div>
              <h3 className="text-2xl font-black tracking-tight mb-2">{title}</h3>
              {subtitle && <p className="text-xs text-blue-400 font-bold uppercase tracking-widest">{subtitle}</p>}
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-xl transition-all"
            >
              <X size={24} />
            </button>
          </div>
        </div>
        
        <div className="relative z-10">
          {children}
        </div>
      </div>
    </div>
  );
};
