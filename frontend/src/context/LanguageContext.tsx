"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { translation_id, TranslationType } from "@/locales/translation_id";
import { translation_en } from "@/locales/translation_en";

export type Language = "ID" | "EN";

interface LanguageContextType {
  language: Language;
  changeLanguage: (lang: Language) => void;
  t: TranslationType;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>("ID");

  // Load persistence language selection from localStorage
  useEffect(() => {
    const savedLanguage = localStorage.getItem("sas-language") as Language;
    if (savedLanguage === "ID" || savedLanguage === "EN") {
      setLanguage(savedLanguage);
    }
  }, []);

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem("sas-language", lang);
  };

  const t = language === "ID" ? translation_id : translation_en;

  return (
    <LanguageContext.Provider value={{ language, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
