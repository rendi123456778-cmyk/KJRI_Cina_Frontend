import { formatName } from "../utils/formatName.js";
import { useState } from "react";
import { LogOut, Menu } from "lucide-react";
import AdminSidebar from "../components/common/AdminSidebar.jsx";
import LanguageSwitcher from "../components/common/LanguageSwitcher.jsx";
import { useLanguage } from "../context/useLanguage.js";

export default function PortalLayout({
  user,
  active,
  onNavigate,
  onLogout,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLanguage();
  const initials = (user?.name || "A")
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#f5f7fb] text-slate-900">
      <AdminSidebar
        open={mobileOpen}
        active={active}
        onNavigate={onNavigate}
        onClose={() => setMobileOpen(false)}
      />
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/30 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label={t("common.close")}
        />
      )}

      <div className="min-h-screen min-w-0 md:pl-64">
        <header className="sticky top-0 z-20 flex min-h-[64px] items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:min-h-[72px] sm:gap-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={t("common.openMenu")}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex min-w-0 items-center gap-1.5 sm:gap-4">
            <LanguageSwitcher className="inline-flex" />
            <div className="hidden h-9 border-l border-slate-200 sm:block" />
            <div className="hidden text-right sm:block">
              <p className="max-w-40 truncate text-sm font-bold">
                {formatName(user?.name) || t("common.adminConsole")}
              </p>
              <p className="text-sm text-slate-500">KJRI China</p>
            </div>
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0b2b62] text-xs font-bold text-white sm:h-10 sm:w-10 sm:text-sm"
              aria-label={formatName(user?.name) || t("common.adminConsole")}
              title={formatName(user?.name) || t("common.adminConsole")}
            >
              {initials}
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg p-2.5 text-slate-400 hover:bg-slate-100 hover:text-[#0b2b62]"
              aria-label={t("common.logout")}
              title={t("common.logout")}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>
        <main className="min-w-0 w-full p-3 sm:p-6 lg:p-8">
          <div key={active} className="page-animate min-w-0 w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
