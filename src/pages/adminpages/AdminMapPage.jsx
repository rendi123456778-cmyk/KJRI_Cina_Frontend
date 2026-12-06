import { formatName } from "../../utils/formatName.js";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, MapPinned, UserRound } from "lucide-react";
import api from "../../utils/api";
import HomePinMap from "../../components/maps/HomePinMap.jsx";
import FeedbackBanner from "../../components/common/FeedbackBanner.jsx";
import { useLanguage } from "../../context/useLanguage.js";
import { useToast } from "../../context/toastStore.js";
import { useWniData } from "../../context/useWniData.js";
import { getVisaStatus } from "../../utils/catalog.js";
import { getRequestErrorSummary } from "../../utils/errorMessages.js";
import { useMapFilterStore } from "../../stores/useMapFilterStore.js";

export default function AdminMapPage({ onNavigate, onOpenProfile }) {
  const { t, language } = useLanguage();
  const toast = useToast();
  const { cities, citiesLoading, citiesError } = useWniData();
  const selectedCityId = useMapFilterStore((state) => state.selectedCityId);
  const setSelectedCityId = useMapFilterStore((state) => state.setSelectedCityId);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [error, setError] = useState("");

  const defaultCityId =
    cities.length > 0
      ? String(
          cities.find((city) => Number(city.wni_count) > 0)?.id ?? cities[0].id,
        )
      : "";
  const cityId = selectedCityId || defaultCityId;

  // pin alamat hanya diminta dari endpoint admin untuk kota terpilih.
  const pinsQuery = useQuery({
    queryKey: ["admin", "city-pins", cityId],
    enabled: Boolean(cityId),
    queryFn: async () =>
      (await api.get(`/admin/cities/${cityId}/pins`)).data.data ?? [],
  });

  const pins = pinsQuery.data ?? [];
  const loading = pinsQuery.isLoading || pinsQuery.isFetching;
  const pageError =
    error ||
    (citiesError
      ? getRequestErrorSummary(citiesError, t, "map.loadCitiesError")
      : "") ||
    (pinsQuery.error
      ? getRequestErrorSummary(pinsQuery.error, t, "map.loadPinsError")
      : "");

  function selectCity(city) {
    setError("");
    setSelectedProfile(null);
    setSelectedCityId(String(city.id));
    toast.info(
      t("feedback.citySelected", {
        city: city.name,
        count: city.wni_count ?? 0,
      }),
    );
  }

  async function openProfile(pin) {
    // pin cuma bawa id, detailnya baru diminta saat admin memilihnya.
    setError("");
    setLoadingProfile(true);
    try {
      const response = await api.get(
        `/admin/profiles/${pin.profile_id ?? pin.id}`,
      );
      setSelectedProfile(response.data.data);
    } catch (requestError) {
      const message = getRequestErrorSummary(
        requestError,
        t,
        "map.profileError",
      );
      setError(message);
      toast.error(message);
    } finally {
      setLoadingProfile(false);
    }
  }

  const selectedCity = cities.find((city) => String(city.id) === cityId);
  const activePin = selectedProfile
    ? pins.find((pin) => Number(pin.profile_id) === Number(selectedProfile.id))
    : null;
  const selectedVisaStatus = selectedProfile
    ? getVisaStatus(selectedProfile.visa_end_date)
    : null;
  const selectedStatusLabel =
    selectedVisaStatus?.tone === "danger"
      ? t("profiles.expired")
      : selectedVisaStatus?.tone === "warning"
        ? t("profiles.expiring")
        : selectedVisaStatus?.tone === "success"
          ? t("profiles.active")
          : t("profiles.notProvided");

  function displayDate(value) {
    if (!value) return t("map.notFilled");
    return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
      dateStyle: "medium",
    }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => onNavigate?.("Ringkasan")}
            className="mb-2 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("map.backDashboard")}
          </button>
          <p className="text-sm text-slate-500">{t("map.breadcrumb")}</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {t("map.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t("map.subtitle")}</p>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600">
          {t("map.selectedCity")}: {selectedCity?.name || t("map.chooseCity")}
        </span>
      </header>

      <FeedbackBanner
        variant="error"
        message={pageError}
        onDismiss={() => setError("")}
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {cities.map((city) => (
          <button
            key={city.id}
            type="button"
            onClick={() => selectCity(city)}
            aria-pressed={String(city.id) === cityId}
            className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${String(city.id) === cityId ? "bg-[#0b2b62] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-blue-50"}`}
          >
            {city.name}{" "}
            <span
              className={`ml-1 rounded-full px-2 py-0.5 text-xs ${String(city.id) === cityId ? "bg-white/20" : "bg-slate-100"}`}
            >
              {city.wni_count}
            </span>
          </button>
        ))}
      </div>

      <section className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                {t("map.interactive")}
              </p>
              <h2 className="mt-1 text-lg font-bold">
                {selectedCity?.name || t("map.chooseCity")}
              </h2>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-[#0b2b62]">
              {pins.length} {t("map.homePins")} · {selectedCity?.wni_count ?? 0}{" "}
              {t("dashboard.wniUnit")}
            </span>
          </div>
          <div className="relative h-[calc(100vh-290px)] min-h-[420px]">
            {selectedCity && (
              <HomePinMap
                city={selectedCity}
                pins={pins}
                onSelectPin={openProfile}
                pinLabel={t("map.homePins")}
              />
            )}
            {!loading && !citiesLoading && pins.length === 0 && (
              <div className="absolute bottom-5 left-1/2 z-[500] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl border border-slate-200 bg-white/95 p-4 text-center shadow-lg">
                <MapPinned
                  className="mx-auto h-5 w-5 text-[#0b2b62]"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm font-semibold">{t("map.noPins")}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {t("map.noPinsHint")}
                </p>
              </div>
            )}
            {(loading || citiesLoading || loadingProfile) && (
              <p
                role="status"
                className="absolute left-4 top-4 z-[500] inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm text-slate-600 shadow"
              >
                <Loader2 className="h-4 w-4 animate-spin text-[#0b2b62]" aria-hidden="true" />
                <span>
                  {t(
                    loadingProfile
                      ? "profiles.loadingDetail"
                      : citiesLoading
                        ? "map.loadingCities"
                        : "map.loadingPins",
                  )}
                </span>
              </p>
            )}
          </div>
          <p className="border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
            {t("map.privacyNotice")}
          </p>
        </article>

        <aside className="flex min-h-[320px] flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                {t("map.profilePin")}
              </p>
              <h2 className="mt-1 text-lg font-bold">
                {formatName(selectedProfile?.user?.name) || t("map.savedLocations")}
              </h2>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
              {pins.length} {t("map.homePins")}
            </span>
          </div>
          {selectedProfile ? (
            <>
              <div className="mt-4 flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0b2b62] text-base font-bold text-white">
                  {formatName(selectedProfile.user?.name)
                    .split(/\s+/)
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("") || (
                    <UserRound className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {formatName(selectedProfile.user?.name)}
                  </p>
                  <p className="truncate text-sm text-slate-500">
                    {selectedProfile.user?.email}
                  </p>
                </div>
                <span
                  className={`ml-auto rounded-full px-2 py-1 text-xs font-semibold ${selectedVisaStatus?.tone === "danger" ? "bg-rose-50 text-rose-700" : selectedVisaStatus?.tone === "warning" ? "bg-amber-50 text-amber-800" : selectedVisaStatus?.tone === "success" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
                >
                  {selectedStatusLabel}
                </span>
              </div>
              <dl className="mt-5 space-y-4 text-sm">
                {[
                  [t("map.city"), selectedProfile.city?.name],
                  [t("map.category"), selectedProfile.category?.name],
                  [t("map.occupation"), selectedProfile.occupation],
                  [t("map.visaType"), selectedProfile.visa_type?.name],
                  [
                    t("map.visaExpiry"),
                    displayDate(selectedProfile.visa_end_date),
                  ],
                  [
                    t("map.homeCoordinates"),
                    activePin ? `${activePin.lat}, ${activePin.lng}` : "—",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3"
                  >
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="max-w-[60%] break-words text-right font-semibold text-slate-800">
                      {value || t("map.notFilled")}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-auto grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_auto]">
                <button
                  type="button"
                  onClick={() => onOpenProfile?.(selectedProfile.id, "detail")}
                  className="rounded-xl bg-[#0b2b62] px-4 py-3 text-sm font-semibold text-white hover:bg-[#14408d]"
                >
                  {t("map.openProfile")}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProfile?.(selectedProfile.id, "edit")}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t("map.editProfile")}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedProfile(null)}
                  className="text-sm font-medium text-slate-500 hover:text-slate-800 sm:col-span-2"
                >
                  <ArrowLeft className="mr-1 inline h-4 w-4" aria-hidden="true" />
                  {t("map.backToPins")}
                </button>
              </div>
              <p className="mt-3 text-sm leading-5 text-slate-500">
                {t("map.sensitiveNotice")}
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm text-slate-500">
                {t("map.selectPinHint")}
              </p>
              <div className="mt-4 max-h-[calc(100vh-390px)] space-y-2 overflow-y-auto">
                {pins.map((pin) => {
                  const latitude = Number(pin.lat ?? pin.home_lat);
                  const longitude = Number(pin.lng ?? pin.home_lng);
                  return (
                    <button
                      type="button"
                      key={pin.profile_id ?? pin.id}
                      disabled={loadingProfile}
                      onClick={() => openProfile(pin)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50 disabled:opacity-60"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0b2b62]">
                          <MapPinned className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span>
                          <span className="block text-sm font-bold text-slate-800">
                            {t("map.homeOfProfile", {
                              id: pin.profile_id ?? pin.id,
                            })}
                          </span>
                          <span className="mt-0.5 block text-sm text-slate-500">
                            {Number.isFinite(latitude)
                              ? latitude.toFixed(5)
                              : "—"}
                            ,{" "}
                            {Number.isFinite(longitude)
                              ? longitude.toFixed(5)
                              : "—"}
                          </span>
                        </span>
                      </span>
                      <span className="text-[#0b2b62]">→</span>
                    </button>
                  );
                })}
                {!loading && pins.length === 0 && (
                  <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                    {t("map.noCityPins")}
                  </p>
                )}
                {loading && (
                  <p
                    role="status"
                    className="p-5 text-center text-sm text-slate-500"
                  >
                    {t("map.loadingPins")}
                  </p>
                )}
              </div>
            </>
          )}
        </aside>
      </section>
    </div>
  );
}
