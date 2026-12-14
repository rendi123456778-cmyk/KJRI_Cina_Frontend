import { formatName } from "../../utils/formatName.js";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CircleX,
  Map,
  TrendingUp,
  TriangleAlert,
  UsersRound,
} from "lucide-react";
import api from "../../utils/api";
import CityDistributionMap from "../../components/maps/CityDistributionMap.jsx";
import FeedbackBanner from "../../components/common/FeedbackBanner.jsx";
import { useLanguage } from "../../context/useLanguage.js";
import { useToast } from "../../context/toastStore.js";
import { useWniData } from "../../context/useWniData.js";
import { getRequestErrorSummary } from "../../utils/errorMessages.js";

const emptySummary = {
  total_wni: 0,
  total_cities: 0,
  visa_expiring: 0,
  visa_expired: 0,
};

export default function AdminDashboard({ onNavigate }) {
  const { t, language } = useLanguage();
  const toast = useToast();
  const { cities, citiesLoading, citiesError } = useWniData();
  const [selectedCityId, setSelectedCityId] = useState(null);
  const [distributionView, setDistributionView] = useState("map");
  const [monitoringView, setMonitoringView] = useState("visa");

  // angka ringkasan dashboard datang dari api admin.
  const summaryQuery = useQuery({
    queryKey: ["admin", "dashboard", "summary"],
    queryFn: async () =>
      (await api.get("/admin/dashboard/summary")).data.data ?? emptySummary,
  });
  // daftar visa kritis dipisah supaya bisa dimuat dan ditampilkan sendiri.
  const visaQuery = useQuery({
    queryKey: ["admin", "visa-expiring", "expiring", 1],
    queryFn: async () => {
      const response = await api.get("/admin/visa-expiring", {
        params: { status: "expiring" },
      });
      return response.data.data?.data ?? [];
    },
  });

  const summary = summaryQuery.data ?? emptySummary;
  const visaAlerts = visaQuery.data ?? [];
  const loading =
    summaryQuery.isLoading || visaQuery.isLoading || citiesLoading;
  const requestError = summaryQuery.error || visaQuery.error || citiesError;
  const error = requestError
    ? getRequestErrorSummary(requestError, t, "dashboard.loadError")
    : "";

  const activeCityId =
    selectedCityId ??
    cities.find((city) => Number(city.wni_count) > 0)?.id ??
    cities[0]?.id ??
    null;

  const selectedCity = cities.find(
    (city) => Number(city.id) === Number(activeCityId),
  );
  const cityRows = useMemo(
    () =>
      [...cities]
        .filter((city) => Number(city.wni_count) > 0)
        .sort((a, b) => Number(b.wni_count) - Number(a.wni_count)),
    [cities],
  );

  function handleSelectCity(cityId) {
    setSelectedCityId(cityId);
    const target = cities.find((c) => Number(c.id) === Number(cityId));
    if (target) {
      toast.info(
        t("feedback.citySelected", {
          city: target.name,
          count: target.wni_count ?? 0,
        }),
      );
    }
  }

  const stats = [
    {
      label: t("dashboard.totalWni"),
      value: summary.total_wni,
      description: t("dashboard.allChina"),
      unit: t("dashboard.wniUnit"),
      icon: UsersRound,
      color: "blue",
      badge: t("dashboard.registered"),
    },
    {
      label: t("dashboard.citiesWithWni"),
      value: summary.total_cities,
      description: t("dashboard.cityDistribution"),
      unit: t("dashboard.cityUnit"),
      icon: Building2,
      color: "teal",
      badge: t("dashboard.citiesRecorded"),
    },
    {
      label: t("dashboard.visaExpiring"),
      value: summary.visa_expiring,
      description: t("dashboard.within30Days"),
      unit: t("dashboard.wniUnit"),
      icon: TriangleAlert,
      color: "amber",
      badge: t("dashboard.monitor"),
    },
    {
      label: t("dashboard.visaExpired"),
      value: summary.visa_expired,
      description: t("dashboard.expiredStatus"),
      unit: t("dashboard.wniUnit"),
      icon: CircleX,
      color: "rose",
      badge: t("dashboard.followUp"),
    },
  ];
  const colorStyles = {
    blue: "bg-blue-50 text-blue-800",
    teal: "bg-teal-50 text-teal-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="min-w-0 space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {t("dashboard.title")}
          </h1>
        </div>
      </section>
      <FeedbackBanner variant="error" message={error} />
      {loading && (
        <FeedbackBanner variant="info" message={t("dashboard.loading")} />
      )}

      <section
        aria-label={t("dashboard.statistics")}
        className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 2xl:grid-cols-4"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article
              key={stat.label}
              className="stat-card min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${colorStyles[stat.color]}`}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" strokeWidth={2} />
                </span>
                <TrendingUp
                  className="mt-1 h-5 w-5 text-emerald-500"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-700">
                {stat.label}
              </p>
              <p className="mt-0.5 text-[0.8125rem] text-slate-400">
                {stat.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {loading
                    ? "—"
                    : `${Number(stat.value || 0).toLocaleString(language === "id" ? "id-ID" : "en-US")} ${stat.unit}`}
                </p>
                <span
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${colorStyles[stat.color]}`}
                >
                  {stat.badge}
                </span>
              </div>
            </article>
          );
        })}
      </section>

      <section className="grid min-w-0 items-start gap-4 sm:gap-5 2xl:grid-cols-[minmax(0,1.75fr)_minmax(330px,0.9fr)]">
        <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">
                {t("dashboard.distributionTitle")}
              </h2>
              <p className="mt-1 text-[0.8125rem] text-slate-500">
                {t("dashboard.distributionDescription")}
              </p>
            </div>
            <div className="flex w-full rounded-xl bg-slate-100 p-1 sm:w-auto">
              <button
                type="button"
                onClick={() => setDistributionView("map")}
                className={`flex-1 rounded-lg px-3 py-2 text-[0.8125rem] font-semibold sm:flex-initial ${distributionView === "map" ? "bg-white text-[#0b2b62] shadow-sm" : "text-slate-500"}`}
              >
                <span className="inline-flex items-center justify-center gap-1.5">
                  <Map className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("dashboard.mapView")}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setDistributionView("chart")}
                className={`flex-1 rounded-lg px-3 py-2 text-[0.8125rem] font-semibold sm:flex-initial ${distributionView === "chart" ? "bg-white text-[#0b2b62] shadow-sm" : "text-slate-500"}`}
              >
                <span className="inline-flex items-center justify-center gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("dashboard.chartView")}
                </span>
              </button>
            </div>
          </div>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
            {cityRows.map((city) => (
              <button
                key={city.id}
                type="button"
                onClick={() => handleSelectCity(city.id)}
                className={`shrink-0 rounded-lg px-3 py-2 text-[0.8125rem] font-semibold transition ${Number(activeCityId) === Number(city.id) ? "bg-[#0b2b62] text-white" : "bg-slate-100 text-slate-600 hover:bg-blue-50"}`}
              >
                {city.name}{" "}
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.5 ${Number(activeCityId) === Number(city.id) ? "bg-white/20 text-white" : "bg-white text-slate-500"}`}
                >
                  {city.wni_count}
                </span>
              </button>
            ))}
          </div>
          {distributionView === "map" ? (
            <div className="mt-2 min-w-0">
              <CityDistributionMap
                cities={cities}
                selectedCityId={activeCityId}
                onSelectCity={handleSelectCity}
              />
            </div>
          ) : (
            <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {t("dashboard.cityComparison")}{" "}
                  <span className="font-normal text-slate-400">
                    ({t("dashboard.totalLabel")} {summary.total_wni})
                  </span>
                </p>
                <span className="text-[11px] text-slate-500">
                  {t("dashboard.registeredWni")}
                </span>
              </div>
              <div className="overflow-x-auto pb-1">
                <div className="flex h-52 min-w-[340px] items-end justify-around gap-2 border-b border-slate-200 px-2 pt-5 sm:h-60 sm:gap-3">
                  {cityRows.slice(0, 7).map((city) => {
                    const max = Math.max(
                      ...cityRows.map((row) => Number(row.wni_count)),
                      1,
                    );
                    const height = Math.max(
                      (Number(city.wni_count) / max) * 78,
                      8,
                    );
                    return (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => handleSelectCity(city.id)}
                        className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                        aria-label={`${city.name}: ${city.wni_count} ${t("dashboard.wniUnit")}`}
                      >
                        <span className="text-[0.8125rem] font-bold text-slate-600">
                          {city.wni_count}
                        </span>
                        <span
                          className={`w-full max-w-12 rounded-t-lg transition ${Number(activeCityId) === Number(city.id) ? "bg-[#0b2b62] ring-2 ring-blue-200" : "bg-teal-500 group-hover:bg-teal-600"}`}
                          style={{ height: `${height}%` }}
                        />
                        <span
                          className={`max-w-full truncate text-xs font-semibold sm:text-[0.8125rem] ${Number(activeCityId) === Number(city.id) ? "text-[#0b2b62]" : "text-slate-600"}`}
                        >
                          {city.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <section className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  {t("dashboard.selectedCity")}
                </h3>
                <span className="rounded-md bg-white px-2 py-1 text-[0.8125rem] font-semibold text-[#0b2b62]">
                  {selectedCity?.name || "—"}
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="text-[0.8125rem] text-slate-500">
                    {t("dashboard.registeredCount")}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[#0b2b62]">
                    {selectedCity?.wni_count ?? 0}{" "}
                    <span className="text-sm font-medium">
                      {t("dashboard.people")}
                    </span>
                  </p>
                </div>
                <p className="text-right text-[0.8125rem] text-slate-500">
                  {t("dashboard.province")}
                  <br />
                  <strong className="text-slate-700">
                    {selectedCity?.province || "—"}
                  </strong>
                </p>
              </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">
                {t("dashboard.visaSummary")}
              </h3>
              <div className="mt-3 space-y-2">
                {/* Visa Aktif */}
                <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-xs">
                  <span className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-emerald-600"
                      aria-hidden="true"
                    />
                    {t("dashboard.safeOrOther")}
                  </span>
                  <strong className="text-xs font-bold text-slate-900">
                    {Math.max(
                      Number(summary.total_wni) -
                        Number(summary.visa_expiring) -
                        Number(summary.visa_expired),
                      0,
                    )}{" "}
                    {t("dashboard.wniUnit")}
                  </strong>
                </div>

                {/* Segera Berakhir <= 30 Hari */}
                <button
                  type="button"
                  onClick={() => onNavigate("Visa")}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-left text-xs transition hover:border-[#0b2b62] hover:bg-white"
                >
                  <span className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
                      aria-hidden="true"
                    />
                    {t("dashboard.expiringWithin30Days")}
                  </span>
                  <strong className="text-xs font-bold text-slate-900">
                    {summary.visa_expiring} {t("dashboard.wniUnit")}
                  </strong>
                </button>

                {/* Status Kedaluwarsa */}
                <button
                  type="button"
                  onClick={() => onNavigate("Visa")}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-left text-xs transition hover:border-[#0b2b62] hover:bg-white"
                >
                  <span className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-rose-600"
                      aria-hidden="true"
                    />
                    {t("dashboard.expiredStatus")}
                  </span>
                  <strong className="text-xs font-bold text-slate-900">
                    {summary.visa_expired} {t("dashboard.wniUnit")}
                  </strong>
                </button>
              </div>
            </section>
          </div>
          <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <span className="text-[0.8125rem] text-slate-400">
              {t("dashboard.aggregateNotice")}
            </span>
            <button
              type="button"
              onClick={() => onNavigate("Data WNI")}
              className="w-full rounded-lg bg-[#0b2b62] px-4 py-2.5 text-center text-[0.8125rem] font-bold text-white hover:bg-[#143b78] sm:w-auto"
            >
              <span className="inline-flex items-center justify-center gap-2">
                {t("dashboard.viewWniList")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </div>
        </article>

        <aside className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">
                {t("dashboard.quickMonitoring")}
              </h2>
              <p className="mt-1 text-[0.8125rem] text-slate-500">
                {t("dashboard.attentionDescription")}
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[0.8125rem] font-semibold text-[#0b2b62]">
              {t("dashboard.live")}
            </span>
          </div>
          <div className="mt-4 flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMonitoringView("visa")}
              aria-pressed={monitoringView === "visa"}
              className={`flex-1 rounded-md py-2 text-[0.8125rem] font-semibold ${monitoringView === "visa" ? "bg-white text-[#0b2b62] shadow-sm" : "text-slate-500"}`}
            >
              {t("nav.visa")}
            </button>
            <button
              type="button"
              onClick={() => setMonitoringView("city")}
              aria-pressed={monitoringView === "city"}
              className={`flex-1 rounded-md py-2 text-[0.8125rem] font-semibold ${monitoringView === "city" ? "bg-white text-[#0b2b62] shadow-sm" : "text-slate-500"}`}
            >
              {t("dashboard.cityTab")}
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {monitoringView === "visa" &&
              visaAlerts.slice(0, 4).map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">
                        {formatName(item.user?.name) ||
                          t("dashboard.nameUnavailable")}
                      </p>
                      <p className="mt-1 truncate text-[0.8125rem] text-slate-500">
                        {item.city?.name || t("dashboard.cityMissing")} ·{" "}
                        {item.category?.name || t("dashboard.wniUnit")}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">
                      {t("dashboard.soon")}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[0.8125rem]">
                    <span className="text-slate-500">
                      {item.visa_type?.name || t("dashboard.visaMissing")}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {item.visa_end_date
                        ? new Intl.DateTimeFormat(
                            language === "id" ? "id-ID" : "en-US",
                            { dateStyle: "medium" },
                          ).format(
                            new Date(
                              `${item.visa_end_date.slice(0, 10)}T00:00:00`,
                            ),
                          )
                        : t("dashboard.notFilled")}
                    </span>
                  </div>
                </article>
              ))}
            {monitoringView === "visa" &&
              !loading &&
              visaAlerts.length === 0 && (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  {t("dashboard.noVisaAlerts")}
                </p>
              )}
            {monitoringView === "city" &&
              cityRows.slice(0, 6).map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => handleSelectCity(city.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${Number(activeCityId) === Number(city.id) ? "border-blue-200 bg-blue-50" : "border-slate-200 hover:bg-slate-50"}`}
                >
                  <span>
                    <span className="block text-sm font-bold text-slate-800">
                      {city.name}
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-500">
                      {city.province}
                    </span>
                  </span>
                  <span className="text-right text-sm font-bold text-[#0b2b62]">
                    {city.wni_count} {t("dashboard.wniUnit")}
                  </span>
                </button>
              ))}
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigate(monitoringView === "visa" ? "Visa" : "Peta Sebaran")
            }
            className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <span className="inline-flex items-center justify-center gap-2">
              {monitoringView === "visa"
                ? t("dashboard.manageVisa")
                : t("dashboard.openMap")}{" "}
              (
              {monitoringView === "visa"
                ? summary.visa_expiring + summary.visa_expired
                : cityRows.length}{" "}
              {t(
                monitoringView === "visa"
                  ? "dashboard.cases"
                  : "dashboard.cityUnit",
              )}
              )
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
        </aside>
      </section>
    </div>
  );
}
