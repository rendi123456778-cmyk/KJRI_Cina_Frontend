import ExportMenu from "../../components/common/ExportMenu.jsx";
import { exportProfiles, fetchAllProfiles } from "../../utils/exportWni.js";
import Pagination from "../../components/common/Pagination.jsx";
import { formatName } from "../../utils/formatName.js";
import { useEffect, useRef, useState } from "react";
import {
  Briefcase,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  IdCard,
  Loader2,
  MapPin,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import api from "../../utils/api";
import {
  buildProfileFormData,
  categories,
  cities,
  getLocalTodayDate,
  getVisaStatus,
  visaTypes,
} from "../../utils/catalog.js";
import {
  extractBlobErrorMessage,
  extractFieldErrors,
  getRequestErrorSummary,
} from "../../utils/errorMessages.js";
import { validateProfileForm } from "../../utils/profileValidation.js";
import FormField from "../../components/forms/FormField.jsx";
import FeedbackBanner from "../../components/common/FeedbackBanner.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import HomeCoordinatePickerMap from "../../components/maps/HomeCoordinatePickerMap.jsx";
import HomePinMap from "../../components/maps/HomePinMap.jsx";
import ResponsiveTable from "../../components/tables/ResponsiveTable.jsx";
import { useLanguage } from "../../context/useLanguage.js";
import { useToast } from "../../context/toastStore.js";
import { WNI_CITIES_QUERY_KEY } from "../../context/WniDataQuery.js";
import { useMapFilterStore } from "../../stores/useMapFilterStore.js";

const emptyFilters = {
  search: "",
  city_id: "",
  category_id: "",
  visa_type_id: "",
  visa_status: "",
};

const emptyForm = {
  name: "",
  email: "",
  password: "",
  city_id: "1",
  category_id: "1",
  visa_type_id: "",
  nik: "",
  birth_place: "",
  birth_date: "",
  gender: "",
  passport_number: "",
  passport_issue_date: "",
  passport_expiry_date: "",
  country: "China",
  address: "",
  phone: "",
  institution: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  emergency_contact_address: "",
  occupation: "",
  visa_start_date: "",
  visa_end_date: "",
  home_lat: "",
  home_lng: "",
  tags: [],
};

function maskSensitiveId(value, visibleStart = 4, visibleEnd = 4) {
  const id = String(value ?? "");
  if (id.length <= visibleStart + visibleEnd) {
    return `${id.slice(0, 1)}${"*".repeat(Math.max(id.length - 2, 0))}${id.slice(-1)}`;
  }
  return `${id.slice(0, visibleStart)}${"*".repeat(id.length - visibleStart - visibleEnd)}${id.slice(-visibleEnd)}`;
}

export default function AdminProfiles({
  profileAction,
  onProfileActionHandled,
}) {
  const { t, language } = useLanguage();
  const toast = useToast();
  const queryClient = useQueryClient();
  const selectedCityId = useMapFilterStore((state) => state.selectedCityId);
  const setSelectedCityId = useMapFilterStore(
    (state) => state.setSelectedCityId,
  );
  const initialFilters = { ...emptyFilters, city_id: selectedCityId };
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [isNikVisible, setIsNikVisible] = useState(false);
  const [isPassportNumberVisible, setIsPassportNumberVisible] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selectedDocuments, setSelectedDocuments] = useState({
    passport: null,
    visa: null,
  });
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState("");
  const [loadingProfileId, setLoadingProfileId] = useState(null);
  const modalScrollRef = useRef(null);
  const todayDate = getLocalTodayDate();

  // daftar dan filter profil diambil dari api sesuai pilihan admin.
  const profilesQuery = useQuery({
    queryKey: ["admin", "profiles", appliedFilters, page],
    queryFn: async () => {
      const params = Object.fromEntries(
        Object.entries(appliedFilters).filter(([, value]) => value !== ""),
      );
      const response = await api.get("/admin/profiles", {
        params: { ...params, page },
      });
      return response.data.data ?? null;
    },
    placeholderData: keepPreviousData,
  });

  const profiles = profilesQuery.data?.data ?? [];
  const pagination = profilesQuery.data ?? null;
  const formCity = cities.find(
    (city) => String(city.id) === String(form.city_id),
  );
  const loading = profilesQuery.isLoading || profilesQuery.isFetching;
  const pageError = profilesQuery.error
    ? getRequestErrorSummary(profilesQuery.error, t, "profiles.loadError")
    : "";
  const activeFilterCount = Object.values(appliedFilters).filter(
    (value) => value !== "",
  ).length;
  const hasDraftFilterChanges = Object.values(filters).some(
    (value) => value !== "",
  );

  function populateEditForm(profile) {
    setEditing(profile);
    setFormError("");
    setFieldErrors({});
    setForm({
      name: profile.user?.name || "",
      email: profile.user?.email || "",
      password: "",
      city_id: String(profile.city_id || "1"),
      category_id: String(profile.category_id || "1"),
      visa_type_id: profile.visa_type_id ? String(profile.visa_type_id) : "",
      nik: profile.nik ?? "",
      birth_place: profile.birth_place ?? "",
      birth_date: profile.birth_date?.slice(0, 10) || "",
      gender: profile.gender ?? "",
      passport_number: profile.passport_number ?? "",
      passport_issue_date: profile.passport_issue_date?.slice(0, 10) || "",
      passport_expiry_date: profile.passport_expiry_date?.slice(0, 10) || "",
      country: profile.country ?? "China",
      address: profile.address ?? "",
      phone: profile.phone ?? "",
      institution: profile.institution ?? "",
      emergency_contact_name: profile.emergency_contact_name ?? "",
      emergency_contact_phone: profile.emergency_contact_phone ?? "",
      emergency_contact_address: profile.emergency_contact_address ?? "",
      occupation: profile.occupation ?? "",
      visa_start_date: profile.visa_start_date?.slice(0, 10) || "",
      visa_end_date: profile.visa_end_date?.slice(0, 10) || "",
      home_lat: profile.home_lat != null ? String(profile.home_lat) : "",
      home_lng: profile.home_lng != null ? String(profile.home_lng) : "",
      tags: Array.isArray(profile.tags) ? profile.tags : [],
    });
    setSelectedDocuments({ passport: null, visa: null });
    setFormOpen(true);
  }

  useEffect(() => {
    if (!profileAction?.id) return undefined;
    let cancelled = false;
    api
      .get(`/admin/profiles/${profileAction.id}`)
      .then((response) => {
        if (cancelled) return;
        const profile = response.data.data;
        if (profileAction.action === "edit") populateEditForm(profile);
        else {
          setIsNikVisible(false);
          setIsPassportNumberVisible(false);
          setDetail(profile);
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          const message = getRequestErrorSummary(
            requestError,
            t,
            "profiles.detailError",
          );
          setError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (!cancelled) onProfileActionHandled?.(null);
      });
    return () => {
      cancelled = true;
    };
  }, [profileAction, onProfileActionHandled, t, toast]);

  async function invalidateProfileData() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "profiles"] }),
      queryClient.invalidateQueries({
        queryKey: ["admin", "dashboard", "summary"],
      }),
      queryClient.invalidateQueries({ queryKey: WNI_CITIES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ["admin", "city-pins"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "all-home-pins"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "visa-records"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "visa-expiring"] }),
    ]);
  }

  // sesudah simpan, data tabel disegarkan biar perubahan langsung kelihatan.
  const saveProfileMutation = useMutation({
    mutationFn: async ({ body, profileId }) => {
      if (profileId) return api.post(`/admin/profiles/${profileId}`, body);
      return api.post("/admin/profiles", body);
    },
    onSuccess: async () => {
      const wasEditing = Boolean(editing);
      const uploadedDocs = Boolean(
        selectedDocuments.passport || selectedDocuments.visa,
      );
      setFormOpen(false);
      setFormError("");
      setFieldErrors({});
      await invalidateProfileData();
      const baseMsg = wasEditing
        ? t("feedback.profileUpdated")
        : t("feedback.profileCreated");
      toast.success(
        uploadedDocs
          ? `${baseMsg} ${t("feedback.documentsUploaded")}`
          : baseMsg,
      );
    },
  });

  const deleteProfileMutation = useMutation({
    mutationFn: (profileId) => api.delete(`/admin/profiles/${profileId}`),
    onSuccess: invalidateProfileData,
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: ({ profileId, documentType }) =>
      api.delete(`/admin/profiles/${profileId}/${documentType}-document`),
    onSuccess: invalidateProfileData,
  });

  function loadProfiles(nextPage = 1, nextFilters = filters) {
    setPage(nextPage);
    setAppliedFilters({ ...nextFilters });
  }

  function resetFilters() {
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setSelectedCityId("");
    setPage(1);
    toast.info(t("feedback.filtersReset"));
  }

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "city_id" ? { home_lat: "", home_lng: "" } : {}),
    }));
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function closeModal() {
    setFormOpen(false);
    setFormError("");
    setFieldErrors({});
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setFieldErrors({});
    setSelectedDocuments({ passport: null, visa: null });
    setFormOpen(true);
  }

  async function openEdit(profile) {
    setError("");
    setLoadingProfileId(profile.id);
    try {
      // daftar profil hanya memuat sebagian kolom; selalu ambil detail lengkap sebelum mengisi form edit.
      const response = await api.get(`/admin/profiles/${profile.id}`);
      populateEditForm(response.data.data);
    } catch (requestError) {
      const message = getRequestErrorSummary(
        requestError,
        t,
        "profiles.detailError",
      );
      setError(message);
      toast.error(message);
    } finally {
      setLoadingProfileId(null);
    }
  }

  async function submitForm(event) {
    event.preventDefault();
    setFormError("");
    setFieldErrors({});

    // cek form dulu sebelum mengirim data dan dokumen ke server.
    const check = validateProfileForm(form, {
      mode: editing ? "adminEdit" : "adminCreate",
      documents: selectedDocuments,
      t,
    });
    if (check.hasErrors) {
      setFieldErrors(check.fieldErrors);
      const summary = t("feedback.formValidationError");
      setFormError(summary);
      toast.error(summary);
      modalScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const body = buildProfileFormData(form, Object.keys(emptyForm), {
      skipPasswordIfEmpty: Boolean(editing),
      documents: selectedDocuments,
      method: editing ? "PUT" : null,
    });

    try {
      await saveProfileMutation.mutateAsync({ body, profileId: editing?.id });
    } catch (requestError) {
      const mappedFields = extractFieldErrors(requestError, t);
      if (Object.keys(mappedFields).length > 0) {
        setFieldErrors(mappedFields);
      }
      const summary = getRequestErrorSummary(
        requestError,
        t,
        "profiles.saveError",
      );
      setFormError(summary);
      toast.error(summary);
      modalScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function showDetail(profile) {
    setError("");
    setIsNikVisible(false);
    setIsPassportNumberVisible(false);
    setLoadingProfileId(profile.id);
    try {
      const response = await api.get(`/admin/profiles/${profile.id}`);
      setDetail(response.data.data);
    } catch (requestError) {
      const message = getRequestErrorSummary(
        requestError,
        t,
        "profiles.detailError",
      );
      setError(message);
      toast.error(message);
    } finally {
      setLoadingProfileId(null);
    }
  }

  async function confirmDeleteAction() {
    if (!confirmTarget) return;
    setError("");

    if (confirmTarget.type === "profile") {
      const targetProfile = confirmTarget.profile;
      const name =
        formatName(targetProfile.user?.name) || targetProfile.user?.email || "";
      try {
        await deleteProfileMutation.mutateAsync(targetProfile.id);
        if (detail?.id === targetProfile.id) {
          setIsNikVisible(false);
          setIsPassportNumberVisible(false);
          setDetail(null);
        }
        if (editing?.id === targetProfile.id) closeModal();
        setConfirmTarget(null);
        toast.success(t("feedback.profileDeleted", { name }));
      } catch (requestError) {
        const message = getRequestErrorSummary(
          requestError,
          t,
          "profiles.deleteError",
        );
        setError(message);
        toast.error(message);
        setConfirmTarget(null);
      }
      return;
    }

    if (confirmTarget.type === "document") {
      const { profile: targetProfile, documentType } = confirmTarget;
      const docLabel =
        documentType === "passport"
          ? t("profiles.passportShort")
          : t("profiles.visaShort");
      try {
        await deleteDocumentMutation.mutateAsync({
          profileId: targetProfile.id,
          documentType,
        });
        const flagKey =
          documentType === "passport"
            ? "has_passport_document"
            : "has_visa_document";
        const nameKey =
          documentType === "passport"
            ? "passport_document_name"
            : "visa_document_name";
        if (detail?.id === targetProfile.id) {
          setDetail((current) =>
            current
              ? { ...current, [flagKey]: false, [nameKey]: null }
              : current,
          );
        }
        if (editing?.id === targetProfile.id) {
          setEditing((current) =>
            current
              ? { ...current, [flagKey]: false, [nameKey]: null }
              : current,
          );
        }
        setConfirmTarget(null);
        toast.success(t("feedback.documentDeleted", { type: docLabel }));
      } catch (requestError) {
        const message = getRequestErrorSummary(
          requestError,
          t,
          "profiles.deleteDocumentError",
        );
        setError(message);
        toast.error(message);
        setConfirmTarget(null);
      }
    }
  }

  async function downloadDocument(profile, documentType) {
    const key = `${profile.id}-${documentType}`;
    setDownloadingKey(key);
    const toastId = toast.loading(t("feedback.preparingFile"));
    try {
      const response = await api.get(
        `/admin/profiles/${profile.id}/${documentType}-document`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      const contentType = response.headers["content-type"] || "";
      const extension = contentType.includes("pdf")
        ? ".pdf"
        : contentType.includes("png")
          ? ".png"
          : ".jpg";
      const savedName =
        documentType === "passport"
          ? profile.passport_document_name
          : profile.visa_document_name;
      link.download =
        savedName || `${documentType}-wni-${profile.id}${extension}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.update(toastId, {
        type: "success",
        message: t("feedback.downloadSuccess"),
      });
    } catch (requestError) {
      const message = await extractBlobErrorMessage(
        requestError,
        t,
        "profiles.downloadError",
      );
      setError(message);
      toast.update(toastId, { type: "error", message });
    } finally {
      setDownloadingKey("");
    }
  }

  async function handleExport(format) {
    setError("");
    setExporting(true);
    const toastId = toast.loading(t("feedback.preparingFile"));
    try {
      const params = Object.fromEntries(
        Object.entries(appliedFilters).filter(([, value]) => value !== ""),
      );
      exportProfiles(await fetchAllProfiles(api, params), format);
      toast.update(toastId, {
        type: "success",
        message: t("feedback.exportSuccess"),
      });
    } catch (requestError) {
      const message = getRequestErrorSummary(
        requestError,
        t,
        "profiles.exportError",
      );
      setError(message);
      toast.update(toastId, { type: "error", message });
    } finally {
      setExporting(false);
    }
  }

  function displayDate(value) {
    if (!value) return t("profiles.notProvided");
    return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
      dateStyle: "medium",
    }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
  }

  function visaStatusLabel(status) {
    if (status.tone === "danger") return t("profiles.expired");
    if (status.tone === "warning") return t("profiles.expiring");
    if (status.tone === "success") return t("profiles.active");
    return t("profiles.notProvided");
  }

  const isConfirmLoading =
    deleteProfileMutation.isPending || deleteDocumentMutation.isPending;

  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{t("profiles.breadcrumb")}</p>
          <h1 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
            {t("profiles.title")}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportMenu
            busy={exporting}
            label={t("profiles.export")}
            busyLabel={t("feedback.preparingFile")}
            onSelect={handleExport}
          />
          <button
            type="button"
            onClick={openCreate}
            className="rounded-lg bg-[#0b2b62] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14408d]"
          >
            + {t("profiles.add")}
          </button>
        </div>
      </header>

      <FeedbackBanner
        variant="error"
        message={error || pageError}
        onDismiss={() => setError("")}
      />

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form
          className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-5"
          onSubmit={(event) => {
            event.preventDefault();
            loadProfiles(1, filters);
          }}
        >
          <input
            aria-label={t("profiles.searchName")}
            placeholder={t("profiles.searchName")}
            value={filters.search}
            onChange={(event) =>
              setFilters({ ...filters, search: event.target.value })
            }
            className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0b2b62] focus:outline-none"
          />
          <select
            aria-label={t("profiles.city")}
            value={filters.city_id}
            onChange={(event) => {
              const cityId = event.target.value;
              setFilters({ ...filters, city_id: cityId });
              setSelectedCityId(cityId);
            }}
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
          >
            <option value="">{t("profiles.allCities")}</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
          <select
            aria-label={t("profiles.category")}
            value={filters.category_id}
            onChange={(event) =>
              setFilters({ ...filters, category_id: event.target.value })
            }
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
          >
            <option value="">{t("profiles.allCategories")}</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            aria-label={t("profiles.visaType")}
            value={filters.visa_type_id}
            onChange={(event) =>
              setFilters({ ...filters, visa_type_id: event.target.value })
            }
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
          >
            <option value="">{t("profiles.allVisas")}</option>
            {visaTypes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              aria-label={t("profiles.status")}
              value={filters.visa_status}
              onChange={(event) =>
                setFilters({ ...filters, visa_status: event.target.value })
              }
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">{t("profiles.allStatuses")}</option>
              <option value="active">{t("profiles.active")}</option>
              <option value="expiring">{t("profiles.expiring")}</option>
              <option value="expired">{t("profiles.expired")}</option>
            </select>
            <button
              type="submit"
              className="min-h-[42px] rounded-lg bg-[#0b2b62] px-4 text-sm font-semibold text-white hover:bg-[#14408d]"
            >
              {t("profiles.search")}
            </button>
          </div>
        </form>
        {(activeFilterCount > 0 || hasDraftFilterChanges) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span>
              {activeFilterCount > 0
                ? t("common.activeFilters", { count: activeFilterCount })
                : t("profiles.subtitle")}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t("common.resetFilter")}
            </button>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="divide-y divide-slate-100 md:hidden">
          {profiles.map((profile) => {
            const status = getVisaStatus(profile.visa_end_date);
            const rowLoading = loadingProfileId === profile.id;
            return (
              <article key={profile.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => showDetail(profile)}
                      className="text-left text-sm font-bold text-[#0b2b62] hover:underline"
                    >
                      {formatName(profile.user?.name)}
                    </button>
                    <p className="mt-0.5 break-all text-xs text-slate-500">
                      {profile.user?.email}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${status.tone === "danger" ? "bg-rose-50 text-rose-700" : status.tone === "warning" ? "bg-amber-50 text-amber-800" : status.tone === "success" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
                  >
                    {visaStatusLabel(status)}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-2.5 rounded-lg bg-slate-50 p-3 text-xs">
                  <div>
                    <dt className="text-slate-400">{t("profiles.city")}</dt>
                    <dd className="mt-0.5 font-semibold text-slate-800">
                      {profile.city?.name || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">{t("profiles.category")}</dt>
                    <dd className="mt-0.5 font-semibold text-slate-800">
                      {profile.category?.name || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">{t("profiles.visaType")}</dt>
                    <dd className="mt-0.5 font-semibold text-slate-800">
                      {profile.visa_type?.name || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">{t("profiles.expiry")}</dt>
                    <dd className="mt-0.5 font-semibold text-slate-800">
                      {displayDate(profile.visa_end_date)}
                    </dd>
                    <dd className="text-[11px] text-slate-500">
                      {status.days == null
                        ? t("profiles.notProvided")
                        : status.days < 0
                          ? t("profiles.daysOverdue", {
                              days: Math.abs(status.days),
                            })
                          : t("profiles.daysLeft", { days: status.days })}
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  <button
                    type="button"
                    disabled={
                      !profile.has_passport_document ||
                      downloadingKey === `${profile.id}-passport`
                    }
                    onClick={() => downloadDocument(profile, "passport")}
                    title={t("profiles.downloadPassport")}
                    aria-label={t("profiles.downloadPassport")}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#0b2b62] disabled:opacity-40"
                  >
                    {downloadingKey === `${profile.id}-passport` ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <IdCard className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={
                      !profile.has_visa_document ||
                      downloadingKey === `${profile.id}-visa`
                    }
                    onClick={() => downloadDocument(profile, "visa")}
                    title={t("profiles.downloadVisa")}
                    aria-label={t("profiles.downloadVisa")}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#0b2b62] disabled:opacity-40"
                  >
                    {downloadingKey === `${profile.id}-visa` ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <FileDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={rowLoading}
                    onClick={() => showDetail(profile)}
                    title={t("profiles.view")}
                    aria-label={t("profiles.view")}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#0b2b62] disabled:opacity-50"
                  >
                    {rowLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={rowLoading}
                    onClick={() => openEdit(profile)}
                    title={t("profiles.edit")}
                    aria-label={t("profiles.edit")}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#0b2b62] disabled:opacity-50"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmTarget({ type: "profile", profile })
                    }
                    title={t("profiles.delete")}
                    aria-label={t("profiles.delete")}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-100 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
          {!loading && profiles.length === 0 && (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              <p>{t("profiles.noResults")}</p>
              {(activeFilterCount > 0 || hasDraftFilterChanges) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("common.resetFilter")}
                </button>
              )}
            </div>
          )}
        </div>
        <div className="hidden md:block">
        <ResponsiveTable>
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("profiles.nameEmail")}</th>
                <th className="px-4 py-3">{t("profiles.city")}</th>
                <th className="px-4 py-3">{t("profiles.category")}</th>
                <th className="px-4 py-3">{t("profiles.visaType")}</th>
                <th className="px-4 py-3">{t("profiles.expiry")}</th>
                <th className="px-4 py-3">{t("profiles.status")}</th>
                <th className="px-4 py-3">{t("profiles.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profiles.map((profile) => {
                const status = getVisaStatus(profile.visa_end_date);
                const rowLoading = loadingProfileId === profile.id;
                return (
                  <tr key={profile.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => showDetail(profile)}
                        className="font-semibold text-[#0b2b62] hover:underline"
                      >
                        {formatName(profile.user?.name)}
                      </button>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {profile.user?.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">{profile.city?.name || "—"}</td>
                    <td className="px-4 py-3">
                      {profile.category?.name || "—"}
                    </td>
                    <td className="px-4 py-3">
                      {profile.visa_type?.name || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <strong className="block">
                        {displayDate(profile.visa_end_date)}
                      </strong>
                      <span className="text-sm text-slate-500">
                        {status.days == null
                          ? t("profiles.notProvided")
                          : status.days < 0
                            ? t("profiles.daysOverdue", {
                                days: Math.abs(status.days),
                              })
                            : t("profiles.daysLeft", { days: status.days })}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-sm font-medium ${status.tone === "danger" ? "bg-rose-50 text-rose-700" : status.tone === "warning" ? "bg-amber-50 text-amber-800" : status.tone === "success" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
                      >
                        {visaStatusLabel(status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={
                            !profile.has_passport_document ||
                            downloadingKey === `${profile.id}-passport`
                          }
                          onClick={() => downloadDocument(profile, "passport")}
                          title={t("profiles.downloadPassport")}
                          aria-label={t("profiles.downloadPassport")}
                          className="inline-flex items-center justify-center rounded-lg border p-2.5 transition hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-50 border-slate-200 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-[#0b2b62]"
                        >
                          {downloadingKey === `${profile.id}-passport` ? (
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <IdCard className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={
                            !profile.has_visa_document ||
                            downloadingKey === `${profile.id}-visa`
                          }
                          onClick={() => downloadDocument(profile, "visa")}
                          title={t("profiles.downloadVisa")}
                          aria-label={t("profiles.downloadVisa")}
                          className="inline-flex items-center justify-center rounded-lg border p-2.5 transition hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-50 border-slate-200 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-[#0b2b62]"
                        >
                          {downloadingKey === `${profile.id}-visa` ? (
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <FileDown className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={rowLoading}
                          onClick={() => showDetail(profile)}
                          title={t("profiles.view")}
                          aria-label={t("profiles.view")}
                          className="inline-flex items-center justify-center rounded-lg border p-2.5 transition hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-50 border-slate-200 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-[#0b2b62]"
                        >
                          {rowLoading ? (
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={rowLoading}
                          onClick={() => openEdit(profile)}
                          title={t("profiles.edit")}
                          aria-label={t("profiles.edit")}
                          className="inline-flex items-center justify-center rounded-lg border p-2.5 transition hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-50 border-slate-200 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-[#0b2b62]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({ type: "profile", profile })
                          }
                          title={t("profiles.delete")}
                          aria-label={t("profiles.delete")}
                          className="inline-flex items-center justify-center rounded-lg border p-2.5 transition hover:-translate-y-0.5 hover:shadow-sm disabled:opacity-50 border-rose-100 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && profiles.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    <p>{t("profiles.noResults")}</p>
                    {(activeFilterCount > 0 || hasDraftFilterChanges) && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("common.resetFilter")}
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </ResponsiveTable>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
          <span>
            {loading
              ? t("profiles.loading")
              : `${pagination?.from ?? 0}–${pagination?.to ?? 0} ${t("profiles.showing")} ${pagination?.total ?? 0} ${t("profiles.profilesUnit")}`}
          </span>
          <Pagination
            current={pagination?.current_page}
            last={pagination?.last_page}
            disabled={loading}
            onChange={(nextPage) => loadProfiles(nextPage)}
            previousLabel={t("profiles.previous")}
            nextLabel={t("profiles.next")}
          />
        </footer>
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-2 sm:p-6">
          <section
            ref={modalScrollRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-form-title"
            className="max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:max-h-[calc(100vh-3rem)] sm:p-7"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 id="profile-form-title" className="mt-1 text-xl font-bold">
                  {editing
                    ? t("profiles.editTitle")
                    : t("profiles.createTitle")}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label={t("profiles.close")}
                className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>
            <FeedbackBanner
              variant="error"
              message={formError}
              onDismiss={() => setFormError("")}
              className="mt-3"
            />
            <form
              onSubmit={submitForm}
              noValidate
              className="mt-5 grid gap-4 sm:grid-cols-2"
            >
              <h3 className="border-b border-slate-200 pb-2 text-base font-semibold sm:col-span-2">
                {t("profiles.identitySection")}
              </h3>
              <FormField
                label={t("profiles.fullName")}
                name="name"
                value={form.name}
                onChange={updateForm}
                required
                error={fieldErrors.name}
              />
              <FormField
                label={t("profiles.email")}
                name="email"
                value={form.email}
                onChange={updateForm}
                type="email"
                required
                error={fieldErrors.email}
              />
              {!editing && (
                <FormField
                  label={t("profiles.initialPassword")}
                  name="password"
                  value={form.password}
                  onChange={updateForm}
                  type="password"
                  required
                  error={fieldErrors.password}
                />
              )}
              <FormField
                label={t("profiles.nik")}
                name="nik"
                value={form.nik}
                onChange={updateForm}
                maxLength={16}
                error={fieldErrors.nik}
              />
              <FormField
                label={t("profiles.birthPlace")}
                name="birth_place"
                value={form.birth_place}
                onChange={updateForm}
                error={fieldErrors.birth_place}
              />
              <FormField
                label={t("profiles.birthDate")}
                name="birth_date"
                value={form.birth_date}
                onChange={updateForm}
                type="date"
                max={todayDate}
                error={fieldErrors.birth_date}
              />
              <FormField
                label={t("profiles.city")}
                name="city_id"
                value={form.city_id}
                onChange={updateForm}
                required
                error={fieldErrors.city_id}
              >
                <select
                  name="city_id"
                  value={form.city_id}
                  onChange={updateForm}
                  required
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${fieldErrors.city_id ? "border-rose-500" : "border-slate-300"}`}
                >
                  {cities.map((city) => (
                    <option value={city.id} key={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField
                label={t("profiles.category")}
                name="category_id"
                value={form.category_id}
                onChange={updateForm}
                required
                error={fieldErrors.category_id}
              >
                <select
                  name="category_id"
                  value={form.category_id}
                  onChange={updateForm}
                  required
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${fieldErrors.category_id ? "border-rose-500" : "border-slate-300"}`}
                >
                  {categories.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField
                label={t("profiles.visaType")}
                name="visa_type_id"
                value={form.visa_type_id}
                onChange={updateForm}
                error={fieldErrors.visa_type_id}
              >
                <select
                  name="visa_type_id"
                  value={form.visa_type_id}
                  onChange={updateForm}
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${fieldErrors.visa_type_id ? "border-rose-500" : "border-slate-300"}`}
                >
                  <option value="">{t("profiles.notSelected")}</option>
                  {visaTypes.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField
                label={t("profiles.gender")}
                name="gender"
                value={form.gender}
                onChange={updateForm}
                error={fieldErrors.gender}
              >
                <select
                  name="gender"
                  value={form.gender}
                  onChange={updateForm}
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${fieldErrors.gender ? "border-rose-500" : "border-slate-300"}`}
                >
                  <option value="">{t("profiles.notSelected")}</option>
                  <option value="Perempuan">{t("profiles.female")}</option>
                  <option value="Laki-laki">{t("profiles.male")}</option>
                </select>
              </FormField>
              <h3 className="mt-2 border-b border-slate-200 pb-2 text-base font-semibold sm:col-span-2">
                {t("profiles.passportVisaSection")}
              </h3>
              <FormField
                label={t("profiles.passportNumber")}
                name="passport_number"
                value={form.passport_number}
                onChange={updateForm}
                error={fieldErrors.passport_number}
              />
              <FormField
                label={t("profiles.passportIssueDate")}
                name="passport_issue_date"
                value={form.passport_issue_date}
                onChange={updateForm}
                type="date"
                error={fieldErrors.passport_issue_date}
              />
              <FormField
                label={t("profiles.passportExpiryDate")}
                name="passport_expiry_date"
                value={form.passport_expiry_date}
                onChange={updateForm}
                type="date"
                error={fieldErrors.passport_expiry_date}
              />
              <FormField
                label={t("profiles.country")}
                name="country"
                value={form.country}
                onChange={updateForm}
                error={fieldErrors.country}
              />
              <FormField
                label={t("profiles.occupation")}
                name="occupation"
                value={form.occupation}
                onChange={updateForm}
                error={fieldErrors.occupation}
              />
              <FormField
                label={t("profiles.institution")}
                name="institution"
                value={form.institution}
                onChange={updateForm}
                error={fieldErrors.institution}
              />
              <FormField
                label={t("profiles.visaStart")}
                name="visa_start_date"
                value={form.visa_start_date}
                onChange={updateForm}
                type="date"
                error={fieldErrors.visa_start_date}
              />
              <FormField
                label={t("profiles.visaEnd")}
                name="visa_end_date"
                value={form.visa_end_date}
                onChange={updateForm}
                type="date"
                error={fieldErrors.visa_end_date}
              />
              <h3 className="mt-2 border-b border-slate-200 pb-2 text-base font-semibold sm:col-span-2">
                {t("profiles.residenceContactSection")}
              </h3>
              <FormField
                label={t("profiles.phone")}
                name="phone"
                value={form.phone}
                onChange={updateForm}
                error={fieldErrors.phone}
              />
              <FormField
                label={t("profiles.address")}
                name="address"
                value={form.address}
                onChange={updateForm}
                error={fieldErrors.address}
              />
              <FormField
                label={t("profiles.emergencyContactName")}
                name="emergency_contact_name"
                value={form.emergency_contact_name}
                onChange={updateForm}
                error={fieldErrors.emergency_contact_name}
              />
              <FormField
                label={t("profiles.emergencyContactPhone")}
                name="emergency_contact_phone"
                value={form.emergency_contact_phone}
                onChange={updateForm}
                error={fieldErrors.emergency_contact_phone}
              />
              <FormField
                label={t("profiles.emergencyContactAddress")}
                name="emergency_contact_address"
                value={form.emergency_contact_address}
                onChange={updateForm}
                error={fieldErrors.emergency_contact_address}
              />
              <div className="space-y-2 sm:col-span-2">
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">
                    {t("profiles.homeCoordinates")}
                  </h4>
                  <p className="mt-1 text-sm text-slate-500">
                    {t("profiles.clickMapHint", { city: formCity?.name || "" })}
                  </p>
                </div>
                {formCity && (
                  <div className="h-64 overflow-hidden rounded-xl border border-slate-200">
                    <HomeCoordinatePickerMap
                      city={formCity}
                      coordinates={{ lat: form.home_lat, lng: form.home_lng }}
                      onChoose={({ lat, lng }) => {
                        setForm((current) => ({
                          ...current,
                          home_lat: lat.toFixed(6),
                          home_lng: lng.toFixed(6),
                        }));
                        setFieldErrors((current) => {
                          const next = { ...current };
                          delete next.home_lat;
                          delete next.home_lng;
                          return next;
                        });
                      }}
                    />
                  </div>
                )}
              </div>
              <FormField
                label={t("profiles.homeLatitude")}
                name="home_lat"
                value={form.home_lat}
                onChange={updateForm}
                type="number"
                step="any"
                error={fieldErrors.home_lat}
              />
              <FormField
                label={t("profiles.homeLongitude")}
                name="home_lng"
                value={form.home_lng}
                onChange={updateForm}
                type="number"
                step="any"
                error={fieldErrors.home_lng}
              />
              <h3 className="mt-2 border-b border-slate-200 pb-2 text-base font-semibold sm:col-span-2">
                {t("profiles.documentsSection")}
              </h3>
              {[
                {
                  type: "passport",
                  fieldName: "passport_document",
                  label: t("profiles.passportDocument"),
                  hasExisting: editing?.has_passport_document,
                  filename: editing?.passport_document_name,
                  downloadText: t("profiles.downloadDocument"),
                  deleteText: t("profiles.deletePassport"),
                },
                {
                  type: "visa",
                  fieldName: "visa_document",
                  label: t("profiles.visaDocument"),
                  hasExisting: editing?.has_visa_document,
                  filename: editing?.visa_document_name,
                  downloadText: t("profiles.downloadDocument"),
                  deleteText: t("profiles.deleteVisa"),
                },
              ].map((doc) => (
                <div
                  key={doc.type}
                  className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                >
                  <div className="space-y-2.5">
                    <span
                      className="line-clamp-1 block text-xs font-bold text-slate-800"
                      title={doc.label}
                    >
                      {doc.label}
                    </span>

                    <label
                      className={`group flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-3 py-3.5 text-center transition ${
                        fieldErrors[doc.fieldName]
                          ? "border-rose-400 bg-rose-50/30"
                          : "border-slate-300 bg-slate-50/60 hover:border-[#0b2b62] hover:bg-blue-50/30"
                      }`}
                    >
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0] || null;
                          setSelectedDocuments((current) => ({
                            ...current,
                            [doc.type]: file,
                          }));
                          setFieldErrors((current) => {
                            if (!current[doc.fieldName]) return current;
                            const next = { ...current };
                            delete next[doc.fieldName];
                            return next;
                          });
                        }}
                      />
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0b2b62] transition group-hover:border-[#0b2b62]">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="mt-2 text-xs font-semibold text-[#0b2b62] group-hover:underline">
                        {selectedDocuments[doc.type]
                          ? "Ganti berkas terpilih"
                          : "Klik untuk memilih berkas"}
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-400">
                        PDF, JPG, PNG (maks. 5 MB)
                      </span>
                    </label>

                    {selectedDocuments[doc.type] && (
                      <div
                        role="status"
                        className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 border-l-4 border-l-[#0b2b62] bg-slate-50/80 px-2.5 py-2"
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-emerald-600"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-semibold text-slate-500">
                            {t("profiles.fileSelected")}
                          </p>
                          <p className="truncate text-xs font-semibold text-slate-800">
                            {selectedDocuments[doc.type].name}
                          </p>
                        </div>
                      </div>
                    )}

                    {fieldErrors[doc.fieldName] && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-rose-600"
                      >
                        {fieldErrors[doc.fieldName]}
                      </p>
                    )}
                  </div>

                  {doc.hasExisting && (
                    <div className="rounded-lg border border-slate-200/90 bg-slate-50/50 p-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-[#0b2b62]">
                          <FileText
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Berkas tersimpan
                          </p>
                          <p className="truncate text-xs font-semibold text-slate-800">
                            {doc.filename || t("profiles.documentUploaded")}
                          </p>
                        </div>
                      </div>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => downloadDocument(editing, doc.type)}
                          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0b2b62] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#14408d]"
                        >
                          <FileDown
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{doc.downloadText}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({
                              type: "document",
                              profile: editing,
                              documentType: doc.type,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{doc.deleteText}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:col-span-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm sm:w-auto"
                >
                  {t("profiles.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={saveProfileMutation.isPending}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b2b62] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto"
                >
                  {saveProfileMutation.isPending && (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {saveProfileMutation.isPending
                      ? t("profiles.saving")
                      : t("profiles.save")}
                  </span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-2 backdrop-blur-sm sm:p-5">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-detail-title"
            className="flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100vh-2.5rem)]"
          >
            <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-slate-50 px-4 py-3 sm:px-6 sm:py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#081f47] text-blue-100 shadow-sm">
                  <IdCard className="h-5 w-5" />
                </span>
                <h2
                  id="profile-detail-title"
                  className="text-base font-bold text-slate-900 sm:text-lg"
                >
                  {t("profiles.detailTitle")}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsNikVisible(false);
                  setIsPassportNumberVisible(false);
                  setDetail(null);
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label={t("profiles.close")}
              >
                <X className="h-5 w-5" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/70 p-3 sm:p-6">
              <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
                <div className="space-y-4 lg:col-span-7">
                  <section className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#081f47] to-[#1e4a87] text-lg font-bold text-white ring-2 ring-blue-100">
                      {detail.user?.name
                        ?.split(/\s+/)
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {formatName(detail.user?.name)}
                        </h3>
                        <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          {t("profiles.registeredBadge")}
                        </span>
                      </div>
                      <p className="mt-1 break-all text-sm text-slate-500">
                        {detail.user?.email}
                      </p>
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      {t("profiles.identitySection")}
                    </h3>
                    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                      {[
                        [t("profiles.fullName"), formatName(detail.user?.name)],
                        [t("profiles.nik"), detail.nik, "nik"],
                        [t("profiles.birthPlace"), detail.birth_place],
                        [
                          t("profiles.birthDate"),
                          displayDate(detail.birth_date),
                        ],
                        [t("profiles.gender"), detail.gender],
                      ].map(([label, value, sensitiveType = ""]) => (
                        <div key={label}>
                          <dt className="text-xs text-slate-400">{label}</dt>
                          <dd className="mt-0.5 flex min-w-0 items-center justify-between gap-2 text-sm font-semibold text-slate-800">
                            <span className="min-w-0 break-all">
                              {value
                                ? sensitiveType === "nik" && !isNikVisible
                                  ? maskSensitiveId(value)
                                  : value
                                : t("profiles.notProvided")}
                            </span>
                            {sensitiveType === "nik" && value && (
                              <button
                                type="button"
                                onClick={() =>
                                  setIsNikVisible((visible) => !visible)
                                }
                                aria-pressed={isNikVisible}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0b2b62]"
                                aria-label={t(
                                  isNikVisible
                                    ? "profiles.hideNik"
                                    : "profiles.showNik",
                                )}
                                title={t(
                                  isNikVisible
                                    ? "profiles.hideNik"
                                    : "profiles.showNik",
                                )}
                              >
                                {isNikVisible ? (
                                  <EyeOff
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Eye className="h-4 w-4" aria-hidden="true" />
                                )}
                              </button>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      {t("profiles.passportVisaSection")}
                    </h3>
                    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                      {[
                        [
                          t("profiles.passportNumber"),
                          detail.passport_number,
                          "passport",
                        ],
                        [t("profiles.visaType"), detail.visa_type?.name],
                        [
                          t("profiles.passportValidity"),
                          `${displayDate(detail.passport_issue_date)} – ${displayDate(detail.passport_expiry_date)}`,
                        ],
                        [
                          t("profiles.visaValidity"),
                          `${displayDate(detail.visa_start_date)} – ${displayDate(detail.visa_end_date)}`,
                        ],
                      ].map(([label, value, sensitiveType = ""]) => (
                        <div key={label}>
                          <dt className="text-xs text-slate-400">{label}</dt>
                          <dd className="mt-0.5 flex min-w-0 items-center justify-between gap-2 text-sm font-semibold text-slate-800">
                            <span className="min-w-0 break-all">
                              {value
                                ? sensitiveType === "passport" &&
                                  !isPassportNumberVisible
                                  ? maskSensitiveId(value, 1, 2)
                                  : value
                                : t("profiles.notProvided")}
                            </span>
                            {sensitiveType === "passport" && value && (
                              <button
                                type="button"
                                onClick={() =>
                                  setIsPassportNumberVisible(
                                    (visible) => !visible,
                                  )
                                }
                                aria-pressed={isPassportNumberVisible}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0b2b62]"
                                aria-label={t(
                                  isPassportNumberVisible
                                    ? "profiles.hidePassportNumber"
                                    : "profiles.showPassportNumber",
                                )}
                                title={t(
                                  isPassportNumberVisible
                                    ? "profiles.hidePassportNumber"
                                    : "profiles.showPassportNumber",
                                )}
                              >
                                {isPassportNumberVisible ? (
                                  <EyeOff
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Eye className="h-4 w-4" aria-hidden="true" />
                                )}
                              </button>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                      <Briefcase className="h-4 w-4 text-slate-400" />
                      {t("profiles.activitySection")}
                    </h3>
                    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                      {[
                        [t("profiles.occupationLabel"), detail.occupation],
                        [t("profiles.institution"), detail.institution],
                        [t("profiles.phone"), detail.phone],
                        [
                          t("profiles.emergencyContactName"),
                          detail.emergency_contact_name,
                        ],
                        [
                          t("profiles.emergencyContactPhone"),
                          detail.emergency_contact_phone,
                        ],
                        [
                          t("profiles.emergencyContactAddress"),
                          detail.emergency_contact_address,
                        ],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-xs text-slate-400">{label}</dt>
                          <dd className="mt-0.5 break-words text-sm font-semibold text-slate-800">
                            {value || t("profiles.notProvided")}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>

                  <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="flex items-center gap-2 border-b border-slate-100 pb-2.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                      <FileText className="h-4 w-4 text-slate-400" />
                      {t("profiles.documentsSection")}
                    </h3>
                    {[
                      [
                        "passport",
                        detail.has_passport_document,
                        detail.passport_document_name,
                        t("profiles.passportDocument"),
                      ],
                      [
                        "visa",
                        detail.has_visa_document,
                        detail.visa_document_name,
                        t("profiles.visaDocument"),
                      ],
                    ].map(([type, exists, filename, label]) => (
                      <div
                        key={type}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="rounded-lg bg-slate-100 p-2 text-slate-500">
                            <FileText className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-700">
                              {label}
                            </p>
                            <p className="truncate text-xs text-slate-400">
                              {exists
                                ? filename || t("profiles.documentUploaded")
                                : t("profiles.documentMissing")}
                            </p>
                          </div>
                        </div>
                        {exists && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={
                                downloadingKey === `${detail.id}-${type}`
                              }
                              onClick={() => downloadDocument(detail, type)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#081f47] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                            >
                              {downloadingKey === `${detail.id}-${type}` ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <FileDown className="h-3.5 w-3.5" />
                              )}
                              {t("profiles.downloadDocument")}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmTarget({
                                  type: "document",
                                  profile: detail,
                                  documentType: type,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              {t("profiles.delete")}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </section>
                </div>

                <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <MapPin className="h-4 w-4 text-slate-500" />
                    {t("profiles.homeLocation")}
                  </h3>
                  <div className="h-56 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <HomePinMap
                      city={
                        detail.home_lat && detail.home_lng
                          ? {
                              ...detail.city,
                              center_lat: detail.home_lat,
                              center_lng: detail.home_lng,
                            }
                          : detail.city
                      }
                      pins={
                        detail.home_lat && detail.home_lng
                          ? [
                              {
                                profile_id: detail.id,
                                lat: detail.home_lat,
                                lng: detail.home_lng,
                              },
                            ]
                          : []
                      }
                      pinLabel={t("map.homePins")}
                      className="!min-h-0"
                    />
                  </div>
                  {!detail.home_lat || !detail.home_lng ? (
                    <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                      {t("profiles.locationNotProvided")}
                    </p>
                  ) : null}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      {t("profiles.fullAddress")}
                    </p>
                    <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                      {detail.address || t("profiles.notProvided")}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {detail.city?.name}
                      {detail.city?.province ? `, ${detail.city.province}` : ""}
                      {detail.country ? `, ${detail.country}` : ""}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      {t("profiles.coordinates")}
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-700">
                      {detail.home_lat && detail.home_lng
                        ? `${detail.home_lat}, ${detail.home_lng}`
                        : t("profiles.notProvided")}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      {t("profiles.applicantContact")}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                      <div>
                        <p className="text-xs text-slate-400">
                          {t("profiles.email")}
                        </p>
                        <p className="mt-0.5 break-all text-sm font-semibold text-slate-700">
                          {detail.user?.email || t("profiles.notProvided")}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">
                          {t("profiles.phone")}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-700">
                          {detail.phone || t("profiles.notProvided")}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-900">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  </div>
                </aside>
              </div>
            </div>
            <footer className="flex shrink-0 flex-col gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6 sm:py-3.5">
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {t("profiles.detailFooterStatus")}
              </p>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
                <button
                  type="button"
                  disabled={
                    !detail.has_passport_document ||
                    downloadingKey === `${detail.id}-passport`
                  }
                  onClick={() => downloadDocument(detail, "passport")}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
                >
                  {t("profiles.downloadPassport")}
                </button>
                <button
                  type="button"
                  disabled={
                    !detail.has_visa_document ||
                    downloadingKey === `${detail.id}-visa`
                  }
                  onClick={() => downloadDocument(detail, "visa")}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
                >
                  {t("profiles.downloadVisa")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsNikVisible(false);
                    setIsPassportNumberVisible(false);
                    setDetail(null);
                    void openEdit(detail);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  {t("profiles.edit")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsNikVisible(false);
                    setIsPassportNumberVisible(false);
                    setDetail(null);
                  }}
                  className="rounded-lg bg-[#081f47] px-4 py-2 text-xs font-semibold text-white"
                >
                  {t("profiles.closeDetails")}
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.type === "document"
            ? t("confirm.deleteDocumentTitle")
            : t("confirm.deleteProfileTitle")
        }
        description={
          confirmTarget?.type === "document"
            ? t("confirm.deleteDocumentDesc", {
                type:
                  confirmTarget.documentType === "passport"
                    ? t("profiles.passportShort")
                    : t("profiles.visaShort"),
                name: formatName(confirmTarget.profile?.user?.name),
              })
            : t("confirm.deleteProfileDesc")
        }
        targetName={
          confirmTarget?.type === "profile"
            ? formatName(confirmTarget.profile?.user?.name) ||
              confirmTarget.profile?.user?.email
            : ""
        }
        loading={isConfirmLoading}
        onCancel={() => !isConfirmLoading && setConfirmTarget(null)}
        onConfirm={confirmDeleteAction}
      />
    </div>
  );
}
