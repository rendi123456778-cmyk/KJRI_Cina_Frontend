import { useLanguage } from "../../context/LanguageContext.jsx";

export default function LanguageSwitcher({ className = "" }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <label className={`inline-flex items-center gap-2 text-xs font-medium text-slate-600 ${className}`}>
      <span>{t("common.language")}</span>
      <select aria-label={t("common.language")} value={language} onChange={(event) => setLanguage(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
        <option value="id">Bahasa Indonesia</option>
        <option value="en">English</option>
      </select>
    </label>
  );
}

