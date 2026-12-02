import { createContext, useContext, useState, useCallback } from "react";
import { translations } from "../i18n/translations";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(
    () => localStorage.getItem("lang") || "en"
  );

  const switchLang = useCallback((code) => {
    setLang(code);
    localStorage.setItem("lang", code);
  }, []);

  // Translate helper: t("nav.home") => "Home" or "ዋና ገጽ"
  const t = useCallback((key) => {
    const keys = key.split(".");
    let val = translations;
    for (const k of keys) {
      val = val?.[k];
      if (!val) return key;
    }
    return val?.[lang] || val?.en || key;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, switchLang, t, isAmharic: lang === "am" }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLang = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
  return ctx;
};
