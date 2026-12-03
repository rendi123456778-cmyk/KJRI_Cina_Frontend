import { createContext, useContext, useEffect, useMemo, useState } from "react";
import id from "../i18n/locales/id.json";
import en from "../i18n/locales/en.json";

const LanguageContext = createContext(null);
const dictionaries = { id, en };

function findTranslation(dictionary, key) {
  return key.split(".").reduce((value, part) => value?.[part], dictionary);
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => localStorage.getItem("kjri-language") === "en" ? "en" : "id");

  useEffect(() => {
    localStorage.setItem("kjri-language", language);
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (key) => findTranslation(dictionaries[language], key) ?? findTranslation(id, key) ?? key,
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage harus digunakan di dalam LanguageProvider.");
  return context;
}
