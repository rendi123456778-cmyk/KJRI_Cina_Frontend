import { useLanguage } from "../../context/useLanguage.js";

export default function LanguageSwitcher({ className = "" }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <label className={`inline-flex items-center gap-2 text-[0.8125rem] font-medium text-slate-600 ${className}`}>
      <span className="hidden sm:inline">{t("common.language")}</span>
      <select aria-label={t("common.language")} value={language} onChange={(event) => setLanguage(event.target.value)} className="max-w-[116px] truncate rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:max-w-none sm:px-2.5 sm:py-2 sm:text-[0.8125rem]">
        <option value="id">Bahasa Indonesia</option>
        <option value="en">English</option>
      </select>
    </label>
  );
}

