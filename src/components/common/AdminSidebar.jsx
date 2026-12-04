import {
  LayoutDashboard,
  MapPinned,
  UsersRound,
  CalendarDays,
  ShieldCheck,
  Plus,
  X,
} from "lucide-react";
import { useLanguage } from "../../context/useLanguage.js";

const links = [
  { page: "Ringkasan", label: "nav.summary", icon: LayoutDashboard },
  { page: "Peta Sebaran", label: "nav.map", icon: MapPinned },
  { page: "Data WNI", label: "nav.profiles", icon: UsersRound },
  { page: "Visa", label: "nav.visa", icon: CalendarDays },
];

export default function AdminSidebar({ open, active, onNavigate, onClose }) {
  const { t } = useLanguage();

  return (
    <aside
      className={`${open ? "fixed inset-y-0 left-0 z-40 flex shadow-2xl" : "hidden"} w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 md:fixed md:inset-y-0 md:flex md:shadow-none`}
      aria-label={t("common.mainMenu")}
    >
      <div className="flex items-center gap-3 px-2 pb-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b2b62] text-white shadow-sm">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <p className="text-base font-bold tracking-tight text-slate-900">
            KJRI China
          </p>
          <p className="text-sm text-slate-500">
            {t("common.adminConsole")}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
          aria-label={t("common.close")}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="border-t border-slate-100" />
      <p className="mb-3 mt-7 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
        {t("common.mainMenu")}
      </p>
      <nav className="space-y-1">
        {links.map(({ page, label, icon: Icon }) => (
          <button
            key={page}
            type="button"
            onClick={() => {
              onNavigate(page);
              onClose();
            }}
            aria-current={active === page ? "page" : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-[0.9375rem] font-semibold transition-colors ${
              active === page
                ? "border border-blue-100 bg-blue-50 text-[#0b2b62]"
                : "text-slate-600 hover:bg-slate-50 hover:text-[#0b2b62]"
            }`}
          >
            <Icon className="h-5 w-5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
            {t(label)}
          </button>
        ))}
      </nav>

      <div className="mt-auto rounded-2xl bg-[#0b2b62] p-4 text-white shadow-sm">
        <p className="flex items-center gap-2 text-sm font-bold">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("common.newData")}
        </p>
        <p className="mt-1 text-sm leading-5 text-blue-100">
          {t("common.newDataDescription")}
        </p>
        <button
          type="button"
          onClick={() => {
            onNavigate("Data WNI");
            onClose();
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-white px-3 py-2.5 text-sm font-bold text-[#0b2b62] hover:bg-blue-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("common.addWni")}
        </button>
      </div>
    </aside>
  );
}
