import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Language = "vi" | "en";
type Translator = (vi: string, en: string) => string;

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: Translator;
}

const STORAGE_KEY = "eduplatform-lang";
const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialLanguage(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "vi";
  } catch {
    return "vi";
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const changeLanguage = useCallback((next: Language) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // State still updates when storage is unavailable.
    }
    setLang(next);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Language selection still works for the current session when storage is unavailable.
    }
    document.documentElement.lang = lang;
    document.title = lang === "vi" ? "EduPlatform | Nền tảng học tập" : "EduPlatform | Learning platform";
  }, [lang]);

  const value = useMemo<LanguageContextValue>(() => ({
    lang,
    setLang: changeLanguage,
    toggleLang: () => changeLanguage(lang === "vi" ? "en" : "vi"),
    t: (vi, en) => lang === "vi" ? vi : en,
  }), [changeLanguage, lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within a LanguageProvider");
  return context;
}
