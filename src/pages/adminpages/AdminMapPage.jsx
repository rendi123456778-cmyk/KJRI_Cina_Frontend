import { formatName } from "../../utils/formatName.js";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  MapPinned,
  UserRound,
  Pencil,
  Eye,
} from "lucide-react";
import api from "../../utils/api";
import {
  AdminMapCanvas,
  CITY_ZOOM_LIMIT,
} from "../../components/maps/AdminExplorerMap.jsx";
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
  const storedCityId = useMapFilterStore((state) => state.selectedCityId);
  const setStoredCityId = useMapFilterStore((state) => state.setSelectedCityId);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [selectedPinId, setSelectedPinId] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [zoom, setZoom] = useState(4);
  const [mapInstance, setMapInstance] = useState(null);
  const [error, setError] = useState("");

  const defaultCityId = useMemo(
    () =>
      cities.length
        ? String(
            cities.find((city) => Number(city.wni_count) > 0)?.id ??
              cities[0].id,
          )
        : "",
    [cities],
  );
  const cityId = storedCityId || defaultCityId;
  const selectedCity = cities.find(
    (city) => String(city.id) === String(cityId),
  );

  // Endpoint admin mengirim koordinat rumah lintas kota, tanpa NIK atau data profil sensitif.
  const pinsQuery = useQuery({
    queryKey: ["admin", "all-home-pins"],
    queryFn: async () => (await api.get("/admin/home-pins")).data.data ?? [],
  });
  const pins = pinsQuery.data ?? [];
  const loading = citiesLoading || pinsQuery.isLoading || pinsQuery.isFetching;
  const pageError =
    error ||
    (citiesError
      ? getRequestErrorSummary(citiesError, t, "map.loadCitiesError")
      : "") ||
    (pinsQuery.error
      ? getRequestErrorSummary(pinsQuery.error, t, "map.loadPinsError")
      : "");

  function selectCity(city, targetZoom = CITY_ZOOM_LIMIT + 1) {
    setError("");
    setSelectedPinId(null);
    setSelectedProfile(null);
    setStoredCityId(String(city.id));
    mapInstance?.flyTo(
      [Number(city.center_lat), Number(city.center_lng)],
      targetZoom,
      { duration: 0.7 },
    );
    toast.info(
      t("feedback.citySelected", {
        city: city.name,
        count: city.wni_count ?? 0,
      }),
    );
  }
  const visiblePins = selectedCity
    ? pins.filter(
        (pin) =>
          String(pin.city_id ?? pin.city?.id ?? "") ===
            String(selectedCity.id) ||
          String(pin.city?.name ?? pin.city ?? "").toLowerCase() ===
            String(selectedCity.name ?? "").toLowerCase(),
      )
    : pins;
  async function openProfile(pin) {
    setError("");
    setSelectedPinId(pin.profile_id);
    const pinCity = cities.find(
      (city) => String(city.id) === String(pin.city_id),
    );
    if (pinCity) setStoredCityId(String(pinCity.id));
    mapInstance?.flyTo([Number(pin.lat), Number(pin.lng)], 14, {
      duration: 0.6,
    });
    setLoadingProfile(true);
    try {
      const response = await api.get(`/admin/profiles/${pin.profile_id}`);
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
  const mobilePanelHeight = selectedProfile
    ? "max-h-[44vh]"
    : zoom >= CITY_ZOOM_LIMIT
      ? "max-h-[36vh]"
      : "max-h-[22vh]";

  function displayDate(value) {
    if (!value) return t("map.notFilled");
    return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
      dateStyle: "medium",
    }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
  }

  return (
    <div className="relative -mx-3 -my-3 h-[calc(100dvh_-_64px)] min-h-[420px] overflow-hidden bg-slate-200 sm:-mx-6 sm:-my-6 sm:h-[calc(100dvh_-_72px)] sm:min-h-[560px] lg:-mx-8 lg:-my-8">
      <AdminMapCanvas
        cities={cities}
        pins={pins}
        selectedCityId={cityId}
        selectedPinId={selectedPinId}
        onSelectCity={(city) => {
          setSelectedPinId(null);
          setSelectedProfile(null);
          setStoredCityId(String(city.id));
        }}
        onSelectPin={openProfile}
        onZoomChange={setZoom}
        onMapReady={setMapInstance}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] flex justify-between p-3 sm:p-5">
        <header className="pointer-events-auto w-full max-w-md rounded-xl border border-slate-200/80 bg-white/95 p-2.5 shadow-md backdrop-blur sm:p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="hidden text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:block">
                {t("map.breadcrumb")}
              </p>
              <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                {t("map.title")}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.("Ringkasan")}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-[#0b2b62] hover:text-[#0b2b62]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t("map.backDashboard")}
            </button>
          </div>

          {/* Baris kota yang bisa digeser horizontal */}
          <div
            onWheel={(e) => {
              if (e.deltaY !== 0) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            className="mt-2.5 hidden max-w-full cursor-grab items-center gap-1.5 overflow-x-auto pb-1.5 active:cursor-grabbing [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 hover:[&::-webkit-scrollbar-thumb]:bg-slate-400 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:h-1 sm:flex"
          >
            {cities.map((city) => {
              const isSelected = String(city.id) === String(cityId);
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => selectCity(city)}
                  aria-pressed={isSelected}
                  className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    isSelected
                      ? "bg-[#0b2b62] text-white shadow-xs"
                      : "border border-slate-200 bg-slate-50/80 text-slate-600 hover:border-[#0b2b62] hover:bg-white hover:text-[#0b2b62]"
                  }`}
                >
                  {city.name}{" "}
                  <span
                    className={`ml-0.5 ${isSelected ? "opacity-80" : "text-slate-400"}`}
                  >
                    {city.wni_count}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="mt-2 block sm:hidden">
            <span className="sr-only">{t("map.chooseCity")}</span>
            <select
              value={cityId}
              onChange={(event) => {
                const city = cities.find(
                  (item) => String(item.id) === event.target.value,
                );
                if (city) selectCity(city);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name} · {city.wni_count} {t("dashboard.wniUnit")}
                </option>
              ))}
            </select>
          </label>
        </header>
        <div className="pointer-events-auto hidden rounded-full border border-white/80 bg-white/95 px-3.5 py-2 text-sm font-medium text-slate-600 shadow-lg backdrop-blur sm:block">
          {zoom < CITY_ZOOM_LIMIT
            ? t("map.cityAggregateMode")
            : t("map.homePinMode")}
        </div>
      </div>

      <FeedbackBanner
        variant="error"
        message={pageError}
        onDismiss={() => setError("")}
        className="absolute left-3 right-3 top-28 z-[1100] sm:left-5 sm:right-[25rem] sm:top-44"
      />

      <aside
        className={`absolute bottom-2 left-2 right-2 z-[1000] ${mobilePanelHeight} overflow-hidden rounded-2xl border border-white/80 bg-white/95 shadow-xl backdrop-blur sm:bottom-5 sm:left-auto sm:right-5 sm:top-5 sm:max-h-none sm:w-80`}
      >
        <div className="flex h-full min-h-0 flex-col p-3 sm:p-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 sm:pb-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                {selectedProfile
                  ? t("map.profilePin")
                  : t("map.savedLocations")}
              </p>
              <h2 className="mt-1 truncate text-base font-bold text-slate-900">
                {selectedProfile
                  ? formatName(selectedProfile.user?.name)
                  : selectedCity?.name || t("map.chooseCity")}
              </h2>
            </div>
            <span className="shrink-0 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#0b2b62]">
              {zoom < CITY_ZOOM_LIMIT
                ? `${cities.length} ${t("dashboard.cityUnit")}`
                : `${visiblePins.length} ${t("map.homePins")}`}
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {selectedProfile ? (
              <div className="pt-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0b2b62] text-sm font-bold text-white">
                    {formatName(selectedProfile.user?.name)
                      .split(/\s+/)
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("") || <UserRound className="h-5 w-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {formatName(selectedProfile.user?.name)}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {selectedProfile.user?.email}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${selectedVisaStatus?.tone === "danger" ? "bg-rose-50 text-rose-700" : selectedVisaStatus?.tone === "warning" ? "bg-amber-50 text-amber-800" : selectedVisaStatus?.tone === "success" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
                  >
                    {selectedStatusLabel}
                  </span>
                </div>
                <dl className="mt-4 space-y-2.5 text-xs sm:text-sm">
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
                      className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2"
                    >
                      <dt className="text-slate-500">{label}</dt>
                      <dd className="max-w-[60%] break-words text-right font-semibold text-slate-800">
                        {value || t("map.notFilled")}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenProfile?.(selectedProfile.id, "detail")
                    }
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0b2b62] px-3 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#14408d]"
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t("map.openProfile")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProfile?.(selectedProfile.id, "edit")}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0b2b62] hover:bg-slate-50 hover:text-[#0b2b62]"
                  >
                    <Pencil
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t("map.editProfile")}</span>
                  </button>
                </div>
                <div className="mt-2.5 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPinId(null);
                      setSelectedProfile(null);
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-100/80 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/70 hover:text-[#0b2b62]"
                  >
                    <ArrowLeft
                      className="mr-1 inline h-4 w-4"
                      aria-hidden="true"
                    />
                    {t("map.backToPins")}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="py-2 text-xs leading-4 text-slate-500 sm:py-3 sm:leading-5">
                  {zoom < CITY_ZOOM_LIMIT
                    ? t("map.selectCityHint")
                    : t("map.selectPinHint")}
                </p>
                {zoom >= CITY_ZOOM_LIMIT && (
                  <div className="space-y-2">
                    {visiblePins.map((pin) => (
                      <button
                        key={pin.profile_id}
                        type="button"
                        disabled={loadingProfile}
                        onClick={() => openProfile(pin)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-2.5 text-left hover:border-blue-200 hover:bg-blue-50 disabled:opacity-60"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <MapPinned
                            className="h-4 w-4 shrink-0 text-[#0b2b62]"
                            aria-hidden="true"
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold text-slate-800 sm:text-sm">
                              {formatName(pin.name) ||
                                t("map.homeOfProfile", { id: pin.profile_id })}
                            </span>
                            <span className="block truncate text-[11px] text-slate-500">
                              {pin.city_name}
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 text-[#0b2b62]">→</span>
                      </button>
                    ))}
                    {!loading && pins.length === 0 && (
                      <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                        {t("map.noCityPins")}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          {loading && (
            <p
              role="status"
              className="flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500"
            >
              <Loader2
                className="h-4 w-4 animate-spin text-[#0b2b62]"
                aria-hidden="true"
              />
              {t("map.loadingPins")}
            </p>
          )}
        </div>
      </aside>

      <div className="absolute left-3 top-[7.75rem] z-[999] rounded-full bg-white/90 px-2 py-1 text-[10px] text-slate-500 shadow sm:bottom-5 sm:left-5 sm:top-auto sm:px-3 sm:py-1.5 sm:text-xs">
        ©{" "}
        <a href="https://www.openstreetmap.org/copyright" className="underline">
          <span className="sm:hidden">OSM</span>
          <span className="hidden sm:inline">OpenStreetMap contributors</span>
        </a>
      </div>
    </div>
  );
}
