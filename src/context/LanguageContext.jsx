import { useEffect, useMemo, useState } from "react";
import id from "../i18n/locales/id.json";
import en from "../i18n/locales/en.json";
import { LanguageContext } from "./LanguageContextValue.js";
const dictionaries = { id, en };

function findTranslation(dictionary, key) {
  return key.split(".").reduce((value, part) => value?.[part], dictionary);
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() =>
    localStorage.getItem("kjri-language") === "en" ? "en" : "id",
  );

  // ingat bahasa pilihan dan beri tahu browser bahasa halaman yang aktif.
  useEffect(() => {
    localStorage.setItem("kjri-language", language);
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      // cari teks sesuai bahasa, lalu ganti bagian dinamis seperti nama atau jumlah.
      t: (key, variables = {}) => {
        const template =
          findTranslation(dictionaries[language], key) ??
          findTranslation(id, key) ??
          key;
        return Object.entries(variables).reduce(
          (message, [name, value]) =>
            message.replaceAll(`{{${name}}}`, String(value)),
          template,
        );
      },
    }),
    [language],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
