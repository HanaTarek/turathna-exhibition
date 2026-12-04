"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_LANG, dirOf, translations } from "@/i18n/translations";
const LanguageContext = createContext(null);
export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(DEFAULT_LANG);
  // keep <html lang dir> and <title> in sync
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = dirOf(lang);
    document.title = translations[lang].title;
  }, [lang]);
  const toggleLang = useCallback(() => setLang((l) => (l === "ar" ? "en" : "ar")), []);
  const value = useMemo(
    () => ({ lang, t: translations[lang], setLang, toggleLang, otherLang: lang === "ar" ? "en" : "ar" }),
    [lang, toggleLang],
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside <LanguageProvider>");
  return ctx;
}
