import { useState } from "react";
import { useLanguage } from "../context/LanguageContext.jsx";
import LanguageSwitcher from "../components/common/LanguageSwitcher.jsx";

const links = [
  ["Ringkasan", "▦"],
  ["Peta Sebaran", "⌖"],
  ["Data WNI", "♧"],
  ["Visa", "▤"],
];

export default function PortalLayout({ user, active, onNavigate, onLogout, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLanguage();
  const initials = (user?.name || "A").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  function navigate(label) {
    onNavigate(label);
    setMobileOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="min-h-screen">
        <aside className={`${mobileOpen ? "fixed inset-y-0 left-0 z-40 flex shadow-2xl" : "hidden"} w-[296px] shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 md:fixed md:inset-y-0 md:flex md:shadow-none`}>
          <div className="flex items-center gap-3 px-2 pb-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b2b62] text-xl text-white shadow-md">♢</div>
            <div><p className="text-[15px] font-bold tracking-tight">KJRI China</p><p className="text-xs text-slate-500">{t("common.adminConsole")}</p></div>
            <button type="button" onClick={() => setMobileOpen(false)} className="ml-auto rounded-lg px-2 py-1 text-slate-500 md:hidden" aria-label={t("common.close")}>×</button>
          </div>
          <div className="border-t border-slate-100" />
          <p className="mb-3 mt-8 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{t("common.mainMenu")}</p>
          <nav aria-label="Menu admin" className="space-y-1">
            {links.map(([label, icon]) => (
              <button key={label} type="button" onClick={() => navigate(label)} aria-current={active === label ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition ${active === label ? "border border-blue-100 bg-blue-50 text-[#0b2b62]" : "text-slate-600 hover:bg-slate-50 hover:text-[#0b2b62]"}`}>
                <span className="w-5 text-center text-lg" aria-hidden="true">{icon}</span>{label === "Ringkasan" ? t("nav.summary") : label === "Peta Sebaran" ? t("nav.map") : label === "Data WNI" ? t("nav.profiles") : t("nav.visa")}
                {label === "Visa" && <span className="ml-auto rounded-full bg-[#0b2b62] px-2 py-0.5 text-[10px] text-white">!</span>}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-2xl bg-[#0b2b62] p-4 text-white shadow-sm">
            <p className="text-sm font-bold">{`＋ ${t("common.newData")}`}</p>
            <p className="mt-1 text-xs leading-5 text-blue-100">{t("common.newDataDescription")}</p>
            <button type="button" onClick={() => navigate("Data WNI")} className="mt-4 w-full rounded-lg bg-white px-3 py-2.5 text-sm font-bold text-[#0b2b62] hover:bg-blue-50">{`＋ ${t("common.addWni")}`}</button>
          </div>
        </aside>

        <div className="min-h-screen md:pl-[296px]">
          <header className="sticky top-0 z-20 flex min-h-[72px] items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button type="button" className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 md:hidden" onClick={() => setMobileOpen((value) => !value)} aria-label={t("common.openMenu")}>☰</button>
              <div className="flex h-10 w-full max-w-[445px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5">
                <span className="text-xl leading-none text-slate-400" aria-hidden="true">⌕</span><span className="truncate text-sm text-slate-400">{t("common.searchWni")}</span>
              </div>
            </div>
            <div className="flex items-center gap-3 sm:gap-4">
              <LanguageSwitcher className="hidden md:inline-flex" />
              <button type="button" className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 sm:flex" aria-label={t("common.notifications")}>♧</button>
              <div className="hidden h-9 border-l border-slate-200 sm:block" />
              <div className="hidden text-right sm:block"><p className="max-w-40 truncate text-sm font-bold">{user?.name || "Admin Konsuler"}</p><p className="text-xs text-slate-500">KJRI China</p></div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0b2b62] text-sm font-bold text-white">{initials}</div>
              <button type="button" onClick={onLogout} className="rounded-lg px-2 py-2 text-lg text-slate-400 hover:bg-slate-100 hover:text-[#0b2b62]" aria-label={t("common.logout")}>⇥</button>
            </div>
          </header>
          <main className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}


