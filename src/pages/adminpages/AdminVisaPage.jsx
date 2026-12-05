import { formatName } from "../../utils/formatName.js";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarClock,
  Download,
  Eye,
  FileWarning,
  Loader2,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import api from "../../utils/api";
import { cities, getVisaStatus, visaTypes } from "../../utils/catalog.js";
import {
  extractBlobErrorMessage,
  getRequestErrorSummary,
} from "../../utils/errorMessages.js";
import FeedbackBanner from "../../components/common/FeedbackBanner.jsx";
import { useLanguage } from "../../context/useLanguage.js";
import { useToast } from "../../context/toastStore.js";

const emptySummary = { total_wni: 0, visa_expiring: 0, visa_expired: 0 };
const emptyFilters = { search: "", city_id: "", visa_type_id: "" };

export default function AdminVisaPage({ onOpenProfile }) {
  const { t, language } = useLanguage();
  const toast = useToast();
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [actionError, setActionError] = useState("");
  const [exporting, setExporting] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ["admin", "dashboard", "summary"],
    queryFn: async () =>
      (await api.get("/admin/dashboard/summary")).data.data ?? emptySummary,
  });
  const visaQuery = useQuery({
    queryKey: ["admin", "visa-records", status, appliedFilters, page],
    queryFn: async () => {
      const params = Object.fromEntries(
        Object.entries(appliedFilters).filter(([, value]) => value !== ""),
      );
      if (status !== "all") params.visa_status = status;
      const response = await api.get("/admin/profiles", {
        params: { ...params, page },
      });
      return response.data.data ?? null;
    },
    placeholderData: (previousData) => previousData,
  });

  const summary = summaryQuery.data ?? emptySummary;
  const rows = visaQuery.data?.data ?? [];
  const pagination = visaQuery.data ?? null;
  const loading = visaQuery.isLoading || visaQuery.isFetching;
  const error =
    actionError ||
    (visaQuery.error
      ? getRequestErrorSummary(visaQuery.error, t, "visaPage.loadError")
      : "");

  const hasActiveFilters =
    status !== "all" ||
    Object.values(appliedFilters).some((v) => v !== "") ||
    Object.values(filters).some((v) => v !== "");

  function resetAllFilters() {
    setStatus("all");
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setPage(1);
    setActionError("");
    toast.info(t("feedback.filtersReset"));
  }

  async function exportCsv() {
    setActionError("");
    setExporting(true);
    const toastId = toast.loading(t("feedback.preparingFile"));
    try {
      const params = Object.fromEntries(
        Object.entries(appliedFilters).filter(([, value]) => value !== ""),
      );
      if (status !== "all") params.visa_status = status;
      const response = await api.get("/admin/profiles/export", {
        params,
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `wni-visa-${status}.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.update(toastId, {
        type: "success",
        message: t("feedback.exportSuccess"),
      });
    } catch (requestError) {
      const message = await extractBlobErrorMessage(
        requestError,
        t,
        "visaPage.exportError",
      );
      setActionError(message);
      toast.update(toastId, { type: "error", message });
    } finally {
      setExporting(false);
    }
  }

  function displayDate(value) {
    if (!value) return "—";
    return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
      dateStyle: "medium",
    }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
  }

  const stats = [
    {
      label: t("visaPage.totalTracked"),
      value: summary.total_wni,
      icon: ShieldCheck,
      tone: "blue",
    },
    {
      label: t("visaPage.expiring"),
      value: summary.visa_expiring,
      icon: FileWarning,
      tone: "amber",
    },
    {
      label: t("visaPage.expired"),
      value: summary.visa_expired,
      icon: XCircle,
      tone: "rose",
    },
  ];
  const iconTones = {
    blue: "bg-blue-50 text-blue-800",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{t("visaPage.breadcrumb")}</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {t("visaPage.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("visaPage.subtitle")}
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {exporting ? t("feedback.preparingFile") : t("visaPage.export")}
          </span>
        </button>
      </header>

      <FeedbackBanner
        variant="error"
        message={error}
        onDismiss={() => setActionError("")}
      />

      <section
        className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
        aria-label={t("visaPage.statusFilter")}
      >
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <article
            key={label}
            className="stat-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconTones[tone]}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-semibold text-slate-700">{label}</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              {Number(value || 0).toLocaleString(
                language === "id" ? "id-ID" : "en-US",
              )}
            </p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={t("visaPage.statusFilter")}
          >
            {[
              ["all", t("visaPage.all")],
              ["expiring", t("visaPage.expiringLabel")],
              ["expired", t("visaPage.expiredLabel")],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={status === value}
                onClick={() => {
                  setStatus(value);
                  setPage(1);
                }}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${status === value ? "bg-[#0b2b62] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
              >
                {label} (
                {value === "all"
                  ? summary.total_wni
                  : value === "expired"
                    ? summary.visa_expired
                    : summary.visa_expiring}
                )
              </button>
            ))}
          </div>
          <p className="inline-flex items-center gap-2 text-sm text-slate-500">
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            {t("visaPage.within30Days")}
          </p>
        </div>

        <form
          className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.4fr)_1fr_1fr_auto_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setAppliedFilters({ ...filters });
            setPage(1);
          }}
        >
          <label className="relative">
            <span className="sr-only">{t("visaPage.search")}</span>
            <Search
              className="absolute left-3 top-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              value={filters.search}
              onChange={(event) =>
                setFilters({ ...filters, search: event.target.value })
              }
              placeholder={t("visaPage.search")}
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm"
            />
          </label>
          <select
            aria-label={t("visaPage.city")}
            value={filters.city_id}
            onChange={(event) =>
              setFilters({ ...filters, city_id: event.target.value })
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
          >
            <option value="">{t("visaPage.allCities")}</option>
            {cities.map((city) => (
              <option value={city.id} key={city.id}>
                {city.name}
              </option>
            ))}
          </select>
          <select
            aria-label={t("visaPage.type")}
            value={filters.visa_type_id}
            onChange={(event) =>
              setFilters({ ...filters, visa_type_id: event.target.value })
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
          >
            <option value="">{t("visaPage.allVisaTypes")}</option>
            {visaTypes.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-[#0b2b62] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14408d]"
          >
            {t("visaPage.searchButton")}
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t("common.resetFilter")}
            </button>
          )}
        </form>
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          {rows.map((row) => {
            const visaStatus = getVisaStatus(row.visa_end_date);
            const tone =
              visaStatus.tone === "danger"
                ? "rose"
                : visaStatus.tone === "warning"
                  ? "amber"
                  : visaStatus.tone === "success"
                    ? "emerald"
                    : "slate";
            const statusLabel =
              tone === "rose"
                ? t("visaPage.expiredLabel")
                : tone === "amber"
                  ? t("visaPage.expiringLabel")
                  : tone === "emerald"
                    ? t("profiles.active")
                    : t("profiles.notProvided");
            return (
              <article
                key={row.id}
                className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {formatName(row.user?.name) || "—"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {row.city?.name || "—"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-sm font-medium ${tone === "rose" ? "bg-rose-50 text-rose-700" : tone === "amber" ? "bg-amber-50 text-amber-800" : tone === "emerald" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
                  >
                    {statusLabel}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm">
                  <div>
                    <p className="text-slate-500">{t("visaPage.type")}</p>
                    <p className="mt-1 font-medium">
                      {row.visa_type?.name || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">{t("visaPage.expiryDate")}</p>
                    <p className="mt-1 font-semibold">
                      {displayDate(row.visa_end_date)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenProfile?.(row.id, "detail")}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b2b62] hover:underline"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    {t("visaPage.viewProfile")}
                  </button>
                </div>
              </article>
            );
          })}
          {!loading && rows.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500 sm:col-span-2">
              <p>{t("visaPage.noResults")}</p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("common.resetFilter")}
                </button>
              )}
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
          <span>
            {loading
              ? t("visaPage.loading")
              : `${pagination?.total ?? 0} ${t("visaPage.count")}`}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!pagination?.prev_page_url || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40"
            >
              {t("visaPage.previous")}
            </button>
            <button
              type="button"
              disabled={!pagination?.next_page_url || loading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40"
            >
              {t("visaPage.next")}
            </button>
          </div>
        </footer>
      </section>

      <p className="text-sm leading-6 text-slate-500">{t("visaPage.note")}</p>
    </div>
  );
}
