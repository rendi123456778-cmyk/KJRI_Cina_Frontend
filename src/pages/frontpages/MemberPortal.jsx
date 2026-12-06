import { useEffect, useRef, useState } from "react";
import { formatName } from "../../utils/formatName.js";
import logo from "../../assets/logo-kjri.jpg";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  Download,
  Globe2,
  GraduationCap,
  IdCard,
  Loader2,
  LockKeyhole,
  LogOut,
  MapPin,
  Phone,
  CheckCircle2,
  CircleAlert,
  FileText,
  X,
} from "lucide-react";
import api from "../../utils/api.js";
import {
  buildProfileFormData,
  categories,
  cities,
  getVisaStatus,
  getLocalTodayDate,
  visaTypes,
} from "../../utils/catalog.js";
import {
  extractBlobErrorMessage,
  extractFieldErrors,
  getRequestErrorSummary,
} from "../../utils/errorMessages.js";
import { validateProfileForm } from "../../utils/profileValidation.js";
import CityDistributionMap from "../../components/maps/CityDistributionMap.jsx";
import HomeCoordinatePickerMap from "../../components/maps/HomeCoordinatePickerMap.jsx";
import FormField from "../../components/forms/FormField.jsx";
import FeedbackBanner from "../../components/common/FeedbackBanner.jsx";
import { useLanguage } from "../../context/useLanguage.js";
import { useToast } from "../../context/toastStore.js";
import LanguageSwitcher from "../../components/common/LanguageSwitcher.jsx";
import { useWniData } from "../../context/useWniData.js";
import { WNI_CITIES_QUERY_KEY } from "../../context/WniDataQuery.js";

// Terjemahan nama kategori & jenis visa khusus portal member.
// Kalau nanti tim menambahkan "catalog" di id.json/en.json, terjemahan
// bersama itu otomatis dipakai lebih dulu. Kalau belum ada terjemahan,
// tampil nama asli dari backend.
const CATALOG_LABELS = {
  en: {
    categories: { 1: "Student", 2: "Worker", 3: "Family", 4: "Tourist" },
    visaTypes: { 1: "Student Visa", 2: "Work Visa", 3: "Family Visa", 4: "Visit Visa" },
  },
};

function catalogLabel(t, language, group, item) {
  if (!item) return undefined;
  const key = `catalog.${group}.${item.id}`;
  const shared = t(key);
  if (shared && shared !== key) return shared;
  return CATALOG_LABELS[language]?.[group]?.[item.id] ?? item.name;
}

const empty = {
  city_id: "1",
  category_id: "1",
  visa_type_id: "",
  gender: "",
  occupation: "",
  nik: "",
  birth_place: "",
  birth_date: "",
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
  visa_start_date: "",
  visa_end_date: "",
  home_lat: "",
  home_lng: "",
  tags: [],
};

function dateValue(value) {
  return value?.slice(0, 10) || "";
}

function maskSensitiveValue(value) {
  const text = String(value ?? "");
  if (!text) return "";
  const visible = text.slice(-4);
  return `${"•".repeat(Math.max(4, Math.min(text.length - visible.length, 8)))}${visible}`;
}

function formFromProfile(profile) {
  if (!profile) return empty;

  return {
    city_id: String(profile.city_id || "1"),
    category_id: String(profile.category_id || "1"),
    visa_type_id: profile.visa_type_id ? String(profile.visa_type_id) : "",
    gender: profile.gender ?? "",
    occupation: profile.occupation ?? "",
    nik: profile.nik ?? "",
    birth_place: profile.birth_place ?? "",
    birth_date: dateValue(profile.birth_date),
    passport_number: profile.passport_number ?? "",
    passport_issue_date: dateValue(profile.passport_issue_date),
    passport_expiry_date: dateValue(profile.passport_expiry_date),
    country: profile.country ?? "China",
    address: profile.address ?? "",
    phone: profile.phone ?? "",
    institution: profile.institution ?? "",
    emergency_contact_name: profile.emergency_contact_name ?? "",
    emergency_contact_phone: profile.emergency_contact_phone ?? "",
    emergency_contact_address: profile.emergency_contact_address ?? "",
    visa_start_date: dateValue(profile.visa_start_date),
    visa_end_date: dateValue(profile.visa_end_date),
    home_lat: profile.home_lat != null ? String(profile.home_lat) : "",
    home_lng: profile.home_lng != null ? String(profile.home_lng) : "",
    tags: Array.isArray(profile.tags) ? profile.tags : [],
  };
}

function MemberFormField({
  form,
  onChange,
  label,
  name,
  type = "text",
  step,
  max,
  error,
  required,
  maxLength,
}) {
  return (
    <FormField
      label={label}
      name={name}
      value={form[name]}
      onChange={onChange}
      type={type}
      step={step}
      max={max}
      error={error}
      required={required}
      maxLength={maxLength}
    />
  );
}

export default function MemberPortal({ user, onLogout }) {
  const { t, language } = useLanguage();
  const toast = useToast();
  const { cities: citySummary, citiesError, citiesLoading } = useWniData();
  const queryClient = useQueryClient();
  const [formDraft, setFormDraft] = useState(null);
  const [files, setFiles] = useState({ passport: null, visa: null });
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [downloadingType, setDownloadingType] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [selectedCityId, setSelectedCityId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const formTopRef = useRef(null);
  const todayDate = getLocalTodayDate();

  const profileQuery = useQuery({
    queryKey: ["member", "profile"],
    queryFn: async () => {
      try {
        return (await api.get("/my-profile")).data.data;
      } catch (error) {
        if (error.response?.status === 404) return null;
        throw error;
      }
    },
  });
  const profile = profileQuery.data;
  const form = formDraft ?? formFromProfile(profile);
  const selectedCity = cities.find(
    (city) => String(city.id) === String(form.city_id),
  );
  const categoryCitiesQuery = useQuery({
    queryKey: ["member", "map-cities", selectedCategoryId],
    queryFn: async () => {
      const response = await api.get("/map/cities", {
        params: { category_id: selectedCategoryId },
      });
      return response.data.data ?? [];
    },
    enabled: Boolean(user?.id && selectedCategoryId),
  });
  const mapCities = selectedCategoryId
    ? categoryCitiesQuery.data ?? []
    : citySummary;
  const activeCityId =
    mapCities.find((city) => String(city.id) === String(selectedCityId))?.id ??
    mapCities.find((city) => Number(city.wni_count) > 0)?.id ??
    mapCities[0]?.id ??
    "";
  const mapCity = mapCities.find(
    (city) => String(city.id) === String(activeCityId),
  );
  const visaStatus = getVisaStatus(profile?.visa_end_date);
  const visaStatusLabel = {
    success: t("member.visaActive"),
    warning: t("member.visaExpiring"),
    danger: t("member.visaExpired"),
    muted: t("member.notFilled"),
  }[visaStatus.tone];
  const daysRemaining = !profile?.visa_end_date
    ? t("member.visaDateMissing")
    : visaStatus.days < 0
      ? t("member.daysPast", { days: Math.abs(visaStatus.days) })
      : t("member.daysRemaining", { days: visaStatus.days });
  const dateFormatter = new Intl.DateTimeFormat(
    language === "id" ? "id-ID" : "en-US",
    { dateStyle: "medium" },
  );
  const displayDate = (value) =>
    value
      ? dateFormatter.format(new Date(`${value.slice(0, 10)}T00:00:00`))
      : t("member.notFilled");
  const displayName = formatName(user?.name);
  const initials =
    displayName
      ?.split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "WN";
  const passportValue = formDraft?.passport_number || profile?.passport_number;
  const nikValue = formDraft?.nik || profile?.nik;
  const coordinateValue =
    formDraft?.home_lat && formDraft?.home_lng
      ? `${formDraft.home_lat}, ${formDraft.home_lng}`
      : profile?.home_lat != null && profile?.home_lng != null
        ? `${profile.home_lat}, ${profile.home_lng}`
        : "";
  // Teks khusus portal member (tidak menyentuh id.json/en.json bersama)
  const L = (id, en) => (language === "id" ? id : en);
  const completenessChecks = [
    profile?.passport_number,
    profile?.nik,
    profile?.phone,
    profile?.address,
    profile?.city?.id ?? profile?.city_id,
    profile?.category?.id ?? profile?.category_id,
    profile?.visa_type?.id ?? profile?.visa_type_id,
    profile?.visa_end_date,
    profile?.home_lat != null && profile?.home_lng != null,
    profile?.has_passport_document,
    profile?.has_visa_document,
  ];
  const completenessPercent = profile
    ? Math.round(
        (completenessChecks.filter(Boolean).length / completenessChecks.length) * 100,
      )
    : 0;
  const visaProgress = (() => {
    if (!profile?.visa_start_date || !profile?.visa_end_date) return null;
    const start = new Date(`${profile.visa_start_date.slice(0, 10)}T00:00:00`).getTime();
    const end = new Date(`${profile.visa_end_date.slice(0, 10)}T00:00:00`).getTime();
    if (!(end > start)) return null;
    const now = new Date(`${todayDate}T00:00:00`).getTime();
    const ratio = (now - start) / (end - start);
    return Math.min(100, Math.max(0, Math.round(ratio * 100)));
  })();
  const documentItems = [
    {
      type: "passport",
      label: L("Paspor RI", "Indonesian passport"),
      available: Boolean(profile?.has_passport_document),
    },
    {
      type: "visa",
      label: L("Visa / izin tinggal", "Visa / residence permit"),
      available: Boolean(profile?.has_visa_document),
    },
  ];
  const statusToneClass = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    danger: "border-rose-200 bg-rose-50 text-rose-700",
    muted: "border-slate-200 bg-slate-100 text-slate-600",
  }[visaStatus.tone];
  const notFilled = t("member.notFilled");
  const addressSummary = profile?.address
    ? `${profile.address.slice(0, 76)}${profile.address.length > 76 ? "…" : ""}`
    : notFilled;
  const privateValue = (value) =>
    value
      ? maskSensitiveValue(value)
      : profile
        ? t("member.valueEncrypted")
        : notFilled;
  const summaryCards = [
    {
      title: t("member.summaryPassportNik"),
      accent: "navy",
      icon: IdCard,
      lines: [
        {
          label: t("member.passportNumber"),
          value: privateValue(passportValue),
        },
        { label: t("member.nik"), value: privateValue(nikValue) },
      ],
    },
    {
      title: t("member.summaryResidence"),
      accent: "rose",
      icon: MapPin,
      lines: [
        {
          label: t("member.city"),
          value: [profile?.city?.name, profile?.country]
            .filter(Boolean)
            .join(", ") || notFilled,
        },
        { label: t("member.address"), value: addressSummary },
      ],
    },
    {
      title: t("member.summaryCategory"),
      accent: "navy",
      icon: GraduationCap,
      lines: [
        {
          label: t("member.category"),
          value: catalogLabel(t, language, "categories", profile?.category) || notFilled,
        },
        {
          label: t("member.institution"),
          value: profile?.institution || notFilled,
        },
      ],
    },
    {
      title: t("member.summaryVisa"),
      accent: "blue",
      icon: CalendarDays,
      lines: [
        {
          label: t("member.visaType"),
          value: catalogLabel(t, language, "visaTypes", profile?.visa_type) || notFilled,
        },
        { label: t("member.visaStatus"), value: visaStatusLabel },
      ],
    },
    {
      title: t("member.summaryContact"),
      accent: "blue",
      icon: Phone,
      lines: [
        { label: t("member.phone"), value: profile?.phone || notFilled },
        { label: t("member.email"), value: user?.email || notFilled },
      ],
    },
    {
      title: t("member.summaryCoordinates"),
      accent: "rose",
      icon: Globe2,
      lines: [
        {
          label: t("member.homeCoordinates"),
          value:
            coordinateValue ||
            (profile ? t("member.coordinatesProtected") : t("member.notMarked")),
        },
      ],
    },
  ];
  // Warna aksen kartu ringkasan (ditulis lengkap agar terbaca Tailwind).
  const accentClass = {
    navy: { icon: "bg-blue-50 text-[#0b2b62]", bar: "bg-[#0b2b62]" },
    blue: { icon: "bg-blue-50 text-blue-700", bar: "bg-blue-600" },
    rose: { icon: "bg-rose-50 text-rose-700", bar: "bg-rose-500" },
  };
  const visaHeroClass = {
    success: "from-emerald-600 to-emerald-700",
    warning: "from-amber-500 to-amber-600",
    danger: "from-rose-500 to-rose-600",
    muted: "from-slate-400 to-slate-500",
  }[visaStatus.tone];
  const mapLoadError = categoryCitiesQuery.error
    ? getRequestErrorSummary(
        categoryCitiesQuery.error,
        t,
        "member.mapLoadError",
      )
    : citiesError
      ? getRequestErrorSummary(citiesError, t, "member.mapLoadError")
      : "";
  const mapLoading = selectedCategoryId
      ? categoryCitiesQuery.isPending
      : citiesLoading;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body = buildProfileFormData(form, Object.keys(empty), {
        documents: files,
        method: "PUT",
      });
      return (await api.post("/my-profile", body)).data.data;
    },
    onSuccess: async (updatedProfile) => {
      const uploadedDocs = Boolean(files.passport || files.visa);
      setFormDraft(form);
      queryClient.setQueryData(["member", "profile"], {
        ...updatedProfile,
        nik: form.nik,
        passport_number: form.passport_number,
        home_lat: form.home_lat,
        home_lng: form.home_lng,
      });
      await queryClient.invalidateQueries({ queryKey: WNI_CITIES_QUERY_KEY });
      setFiles({ passport: null, visa: null });
      setFieldErrors({});
      setActionError("");
      setEditOpen(false);
      const successText = uploadedDocs
        ? `${t("feedback.profileUpdated")} ${t("feedback.documentsUploaded")}`
        : t("feedback.profileUpdated");
      setMessage(successText);
      toast.success(successText);
    },
    onError: (error) => {
      const mappedFields = extractFieldErrors(error, t);
      if (Object.keys(mappedFields).length > 0) {
        setFieldErrors(mappedFields);
      }
      const summary = getRequestErrorSummary(
        error,
        t,
        "member.profileSaveError",
      );
      setActionError(summary);
      toast.error(summary);
      formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
  });

  useEffect(() => {
    if (!editOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saveMutation.isPending) {
        setEditOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [editOpen, saveMutation.isPending]);

  function change(event) {
    const { name, value } = event.target;
    setFormDraft((current) => {
      const currentForm = current ?? formFromProfile(profile);
      return {
        ...currentForm,
        [name]: value,
        ...(name === "city_id" ? { home_lat: "", home_lng: "" } : {}),
      };
    });
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
    setMessage("");
    setActionError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setActionError("");

    const check = validateProfileForm(form, {
      mode: "memberUpdate",
      documents: files,
      t,
    });
    // NIK wajib diisi dan harus tepat 16 digit angka.
    const nik = String(form.nik || "").trim();
    if (!nik) {
      check.fieldErrors.nik = t("validation.required", { field: t("member.nik") });
      check.hasErrors = true;
    } else if (!/^[0-9]{16}$/.test(nik)) {
      check.fieldErrors.nik = t("validation.nikDigits");
      check.hasErrors = true;
    }
    if (check.hasErrors) {
      setFieldErrors(check.fieldErrors);
      const summary = t("feedback.formValidationError");
      setActionError(summary);
      toast.error(summary);
      formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    setFieldErrors({});
    saveMutation.mutate();
  }

  async function downloadDocument(type) {
    setActionError("");
    setDownloadingType(type);
    const toastId = toast.loading(t("feedback.preparingFile"));
    try {
      const response = await api.get(`/my-profile/${type}-document`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      const contentType = response.headers["content-type"] || "";
      const extension = contentType.includes("pdf")
        ? ".pdf"
        : contentType.includes("png")
          ? ".png"
          : contentType.includes("jpeg") || contentType.includes("jpg")
            ? ".jpg"
            : "";
      const savedName =
        type === "passport"
          ? profile?.passport_document_name
          : profile?.visa_document_name;
      link.download =
        savedName || `${type}-wni-${profile?.id || "dokumen"}${extension}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.update(toastId, {
        type: "success",
        message: t("feedback.downloadSuccess"),
      });
    } catch (error) {
      const errorMsg = await extractBlobErrorMessage(
        error,
        t,
        "member.documentDownloadError",
      );
      setActionError(errorMsg);
      toast.update(toastId, { type: "error", message: errorMsg });
    } finally {
      setDownloadingType("");
    }
  }

  const profileLoadError = profileQuery.error
    ? getRequestErrorSummary(
        profileQuery.error,
        t,
        "member.profileLoadError",
      )
    : "";

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#e8eef9] via-slate-50 to-white text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={logo}
              alt="Logo KJRI"
              className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white shadow-md"
            />
            <div>
              <p className="text-sm font-bold">{t("member.portal")}</p>
              <p className="text-sm text-slate-500">{t("member.profileAndDistribution")}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <LanguageSwitcher />
            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0b2b62] text-xs font-bold text-white">
                {initials}
              </span>
              <span className="min-w-0">
                <span className="block max-w-36 truncate text-sm font-semibold">
                  {displayName || t("member.wniMember")}
                </span>
                <span className="block max-w-36 truncate text-xs text-slate-500">
                  {profile?.city?.name || selectedCity?.name || t("member.cityNotSelected")}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t("common.logout")}
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
        <FeedbackBanner variant="error" message={profileLoadError} />
        {!profileQuery.isPending && profile === null && (
          <FeedbackBanner
            variant="info"
            message={t("validation.profileNotFound")}
          />
        )}
        <FeedbackBanner
          variant="success"
          message={message}
          onDismiss={() => setMessage("")}
        />
        <section className="grid items-stretch gap-5 lg:grid-cols-12">
          <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
            <div className="relative flex flex-col gap-5 overflow-hidden bg-gradient-to-br from-[#0b2b62] via-[#14408d] to-[#1f63c6] p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <span className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10" aria-hidden="true" />
              <span className="pointer-events-none absolute -bottom-20 right-40 h-40 w-40 rounded-full bg-white/5" aria-hidden="true" />
              <div className="relative flex min-w-0 items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-xl font-bold text-white ring-2 ring-white/30">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate text-2xl font-bold">
                      {displayName || t("member.wniMember")}
                    </h1>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        profile
                          ? "border-emerald-300/60 bg-emerald-400/20 text-emerald-100"
                          : "border-amber-300/60 bg-amber-400/20 text-amber-100"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {profile
                        ? t("member.registeredActive")
                        : t("member.profileIncomplete")}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs font-medium">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {profile?.city?.name || selectedCity?.name || t("member.cityNotSelected")}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1">
                      <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                      {catalogLabel(t, language, "categories", profile?.category) || t("member.categoryNotSelected")}
                    </span>
                  </div>
                  {profile && (
                    <div className="mt-3 max-w-xs">
                      <div className="flex items-center justify-between text-[11px] font-medium text-white/80">
                        <span>{L("Kelengkapan profil", "Profile completeness")}</span>
                        <span className="font-bold text-white">{completenessPercent}%</span>
                      </div>
                      <div
                        className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/20"
                        role="progressbar"
                        aria-valuenow={completenessPercent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={L("Kelengkapan profil", "Profile completeness")}
                      >
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-white transition-all duration-700"
                          style={{ width: `${completenessPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActionError("");
                  setMessage("");
                  setEditOpen(true);
                }}
                className="relative inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#0b2b62] shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#14408d]"
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                {t("member.editProfileLocation")}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
              {summaryCards.map(({ title, icon: Icon, lines, accent }) => (
                <article
                  key={title}
                  className="relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 pt-5 transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className={`absolute inset-x-0 top-0 h-1 ${accentClass[accent].bar}`} aria-hidden="true" />
                  <div className="flex items-center gap-2.5">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${accentClass[accent].icon}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
                  </div>
                  <dl className="mt-3 space-y-2">
                    {lines.map(({ label, value }) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-xs text-slate-500">{label}</dt>
                        <dd className="break-words text-sm font-medium text-slate-800">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </div>
          </article>

          <article className="flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#14408d]">
                  <CalendarDays className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="text-base font-bold">{t("member.visaValidityTitle")}</h2>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${statusToneClass}`}
              >
                {visaStatusLabel}
              </span>
            </div>
            <div className={`relative mt-5 overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-md ${visaHeroClass}`}>
              <span className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/15" aria-hidden="true" />
              <span className="relative block text-sm font-medium text-white/85">
                {t("member.remainingValidity")}
              </span>
              <strong className="relative mt-1 block text-2xl font-bold">
                {daysRemaining}
              </strong>
              {visaProgress != null && (
                <div className="relative mt-3">
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-700"
                      style={{ width: `${visaProgress}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-white/80">
                    {L(
                      `${visaProgress}% masa berlaku sudah terpakai`,
                      `${visaProgress}% of the validity period used`,
                    )}
                  </p>
                </div>
              )}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                <p className="text-xs text-blue-700">{t("member.visaStartDate")}</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {displayDate(profile?.visa_start_date)}
                </p>
              </div>
              <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3">
                <p className="text-xs text-rose-700">{t("member.visaEndDate")}</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {displayDate(profile?.visa_end_date)}
                </p>
              </div>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <FileText className="h-4 w-4 text-[#14408d]" aria-hidden="true" />
                {L("Dokumen saya", "My documents")}
              </h3>
              <ul className="mt-3 space-y-2">
                {documentItems.map(({ type, label, available }) => (
                  <li
                    key={type}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {available ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <CircleAlert className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-slate-800">{label}</span>
                        <span className={`block text-[11px] ${available ? "text-emerald-700" : "text-amber-700"}`}>
                          {available
                            ? L("Sudah diunggah", "Uploaded")
                            : L("Belum diunggah", "Not uploaded yet")}
                        </span>
                      </span>
                    </span>
                    {available ? (
                      <button
                        type="button"
                        disabled={downloadingType === type}
                        onClick={() => downloadDocument(type)}
                        aria-label={`${t("member.downloadDocument")}: ${label}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-100 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0b2b62] transition hover:bg-blue-50 disabled:opacity-60"
                      >
                        {downloadingType === type ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {L("Unduh", "Download")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError("");
                          setMessage("");
                          setEditOpen(true);
                        }}
                        className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                      >
                        {L("Unggah", "Upload")}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-auto flex gap-2 pt-4 text-xs leading-relaxed text-slate-500">
              <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {t("member.visaRenewalReminder")}
            </p>
          </article>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0b2b62] to-[#1f63c6] text-white shadow-md">
                <Globe2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
              <h2 className="text-lg font-bold">{t("member.aggregateMapTitle")}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {t("member.aggregateMapDescription")}
              </p>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative">
                <span className="sr-only">{t("member.filterCategory")}</span>
                <select
                  value={selectedCategoryId}
                  onChange={(event) => {
                    setSelectedCategoryId(event.target.value);
                    setSelectedCityId("");
                  }}
                  className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-3 pr-9 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:min-w-44"
                >
                  <option value="">{t("member.allCategories")}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {catalogLabel(t, language, "categories", category)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
              </label>
              <label className="relative">
                <span className="sr-only">{t("member.filterCity")}</span>
                <select
                  value={activeCityId}
                  onChange={(event) => setSelectedCityId(event.target.value)}
                  className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-3 pr-9 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:min-w-44"
                  disabled={!mapCities.length}
                >
                  {mapCities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
              </label>
            </div>
          </div>
          <FeedbackBanner
            variant="error"
            message={mapLoadError}
            className="mt-4"
          />
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            <div className="relative overflow-hidden rounded-xl lg:col-span-8">
              <div className="h-[340px]">
                {mapLoading ? (
                  <div className="flex h-full items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    {t("common.loading")}
                  </div>
                ) : mapCities.length ? (
                  <CityDistributionMap
                    cities={mapCities}
                    selectedCityId={activeCityId}
                    onSelectCity={(cityId) => setSelectedCityId(String(cityId))}
                    heightClassName="h-[340px]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center rounded-xl bg-slate-100 px-5 text-center text-sm text-slate-500">
                    {t("member.noMapData")}
                  </div>
                )}
              </div>
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg border border-white/80 bg-white/95 px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm">
                <MapPin className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                {t("member.aggregateMapLegend")}
              </span>
            </div>
            <aside className="flex flex-col rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50 to-white p-4 lg:col-span-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-700">
                  {t("member.selectedRegionStatistics")}
                </h3>
                <p className="mt-3 text-xl font-bold text-slate-900">
                  {mapCity?.name || t("member.cityNotSelected")}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {mapCity?.province || profile?.country || t("member.countryNotAvailable")}
                </p>
              </div>
              <div className="relative mt-5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b2b62] to-[#1f63c6] p-4 text-white shadow-md">
                <span className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10" aria-hidden="true" />
                <p className="text-sm text-blue-100">{t("member.totalWniRecorded")}</p>
                <p className="mt-2 text-4xl font-bold">
                  {Number(mapCity?.wni_count || 0).toLocaleString(
                    language === "id" ? "id-ID" : "en-US",
                  )}
                  <span className="ml-2 text-base font-medium text-blue-100">
                    {t("member.people")}
                  </span>
                </p>
              </div>
              <p className="mt-auto flex gap-2 pt-5 text-xs leading-relaxed text-slate-500">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                {t("member.aggregateMapPrivacy")}
              </p>
            </aside>
          </div>
        </section>

        {editOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-2 backdrop-blur-sm sm:p-5">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="member-edit-dialog-title"
              className="my-auto flex max-h-[calc(100vh-1rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-2xl sm:max-h-[calc(100vh-2.5rem)]"
            >
              <div className="flex items-start justify-between border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
                <div>
                  <h2
                    id="member-edit-dialog-title"
                    className="text-lg font-bold text-slate-900"
                  >
                    {t("member.editProfileLocation")}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {t("member.onlyOwnProfile")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  disabled={saveMutation.isPending}
                  aria-label={t("common.close")}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          <article
            ref={formTopRef}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-[#14408d]">
                {t("member.profileData")}
              </p>
              <h2 className="mt-1 text-xl font-bold">
                {t("member.updateProfile")}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {t("member.onlyOwnProfile")}
              </p>
            </div>
            <FeedbackBanner
              variant="error"
              message={actionError}
              onDismiss={() => setActionError("")}
              className="mt-4"
            />
            {profileQuery.isPending ? (
              <p role="status" className="py-10 text-sm text-slate-500">
                {t("member.profileLoading")}
              </p>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-6">
                <section className="grid gap-4 sm:grid-cols-2">
                  <h3 className="border-b border-slate-100 pb-2 text-base font-semibold sm:col-span-2">
                    {t("member.identitySection")}
                  </h3>
                  <FormField
                    label={t("member.name")}
                    value={displayName}
                    onChange={() => {}}
                    readOnly
                  />
                  <FormField
                    label={t("member.email")}
                    value={user?.email}
                    onChange={() => {}}
                    type="email"
                    readOnly
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.nik")}
                    name="nik"
                    maxLength={16}
                    required
                    error={fieldErrors.nik}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.birthPlace")}
                    name="birth_place"
                    error={fieldErrors.birth_place}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.birthDate")}
                    name="birth_date"
                    type="date"
                    max={todayDate}
                    error={fieldErrors.birth_date}
                  />
                  <FormField
                    label={t("member.gender")}
                    name="gender"
                    value={form.gender}
                    onChange={change}
                    error={fieldErrors.gender}
                  >
                    <select
                      name="gender"
                      value={form.gender || ""}
                      onChange={change}
                      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${fieldErrors.gender ? "border-rose-500" : "border-slate-300"}`}
                    >
                      <option value="">{t("member.notFilled")}</option>
                      <option value="Perempuan">{t("member.female")}</option>
                      <option value="Laki-laki">{t("member.male")}</option>
                    </select>
                  </FormField>
                  <FormField
                    label={t("member.city")}
                    name="city_id"
                    value={form.city_id}
                    onChange={change}
                    required
                    error={fieldErrors.city_id}
                  >
                    <select
                      name="city_id"
                      value={form.city_id}
                      onChange={change}
                      required
                      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${fieldErrors.city_id ? "border-rose-500" : "border-slate-300"}`}
                    >
                      {cities.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.name}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField
                    label={t("member.category")}
                    name="category_id"
                    value={form.category_id}
                    onChange={change}
                    required
                    error={fieldErrors.category_id}
                  >
                    <select
                      name="category_id"
                      value={form.category_id}
                      onChange={change}
                      required
                      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${fieldErrors.category_id ? "border-rose-500" : "border-slate-300"}`}
                    >
                      {categories.map((item) => (
                        <option key={item.id} value={item.id}>
                          {catalogLabel(t, language, "categories", item)}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </section>
                <section className="grid gap-4 sm:grid-cols-2">
                  <h3 className="border-b border-slate-100 pb-2 text-base font-semibold sm:col-span-2">
                    {t("member.passportVisaSection")}
                  </h3>
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.passportNumber")}
                    name="passport_number"
                    error={fieldErrors.passport_number}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.passportIssueDate")}
                    name="passport_issue_date"
                    type="date"
                    error={fieldErrors.passport_issue_date}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.passportExpiryDate")}
                    name="passport_expiry_date"
                    type="date"
                    error={fieldErrors.passport_expiry_date}
                  />
                  <FormField
                    label={t("member.visaType")}
                    name="visa_type_id"
                    value={form.visa_type_id}
                    onChange={change}
                    error={fieldErrors.visa_type_id}
                  >
                    <select
                      name="visa_type_id"
                      value={form.visa_type_id}
                      onChange={change}
                      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${fieldErrors.visa_type_id ? "border-rose-500" : "border-slate-300"}`}
                    >
                      <option value="" disabled>
                        {t("auth.selectVisa")}
                      </option>
                      {visaTypes.map((item) => (
                        <option key={item.id} value={item.id}>
                          {catalogLabel(t, language, "visaTypes", item)}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.visaStart")}
                    name="visa_start_date"
                    type="date"
                    error={fieldErrors.visa_start_date}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.visaEnd")}
                    name="visa_end_date"
                    type="date"
                    error={fieldErrors.visa_end_date}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.country")}
                    name="country"
                    error={fieldErrors.country}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.phone")}
                    name="phone"
                    error={fieldErrors.phone}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.institution")}
                    name="institution"
                    error={fieldErrors.institution}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.occupation")}
                    name="occupation"
                    error={fieldErrors.occupation}
                  />
                  <FormField
                    label={t("member.address")}
                    name="address"
                    value={form.address}
                    onChange={change}
                    error={fieldErrors.address}
                  >
                    <textarea
                      name="address"
                      value={form.address || ""}
                      onChange={change}
                      rows={3}
                      className={`w-full rounded-lg border px-3 py-2.5 text-sm sm:col-span-2 ${fieldErrors.address ? "border-rose-500" : "border-slate-300"}`}
                    />
                  </FormField>
                </section>
                <section className="grid gap-4 sm:grid-cols-2">
                  <h3 className="border-b border-slate-100 pb-2 text-base font-semibold sm:col-span-2">
                    {t("member.emergencySection")}
                  </h3>
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.emergencyContactName")}
                    name="emergency_contact_name"
                    error={fieldErrors.emergency_contact_name}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.emergencyContactPhone")}
                    name="emergency_contact_phone"
                    error={fieldErrors.emergency_contact_phone}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.emergencyContactAddress")}
                    name="emergency_contact_address"
                    error={fieldErrors.emergency_contact_address}
                  />
                </section>
                <section className="grid gap-4 sm:grid-cols-2">
                  <h3 className="border-b border-slate-100 pb-2 text-base font-semibold sm:col-span-2">
                    {t("member.documentsSection")}
                  </h3>
                  {[
                    [
                      "passport",
                      "passport_document",
                      "passportDocument",
                      "has_passport_document",
                    ],
                    [
                      "visa",
                      "visa_document",
                      "visaDocument",
                      "has_visa_document",
                    ],
                  ].map(([type, inputName, labelKey, existsKey]) => (
                    <div
                      key={type}
                      className={`space-y-2 rounded-xl border p-4 ${fieldErrors[inputName] ? "border-rose-400 bg-rose-50/40" : "border-slate-200 bg-slate-50"}`}
                    >
                      <label className="block text-sm font-medium">
                        {t(`member.${labelKey}`)}
                        <input
                          type="file"
                          name={inputName}
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(event) => {
                            const selected = event.target.files?.[0] || null;
                            setFiles((current) => ({
                              ...current,
                              [type]: selected,
                            }));
                            setFieldErrors((current) => {
                              if (!current[inputName]) return current;
                              const next = { ...current };
                              delete next[inputName];
                              return next;
                            });
                          }}
                          className="mt-2 block w-full rounded-lg border border-slate-200 bg-white p-2 text-sm"
                        />
                      </label>
                      {fieldErrors[inputName] && (
                        <p role="alert" className="text-xs font-medium text-rose-600">
                          {fieldErrors[inputName]}
                        </p>
                      )}
                      {profile?.[existsKey] && (
                        <button
                          type="button"
                          disabled={downloadingType === type}
                          onClick={() => downloadDocument(type)}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b2b62] hover:underline disabled:opacity-60"
                        >
                          {downloadingType === type ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Download className="h-4 w-4" aria-hidden="true" />
                          )}
                          <span>
                            {downloadingType === type
                              ? t("feedback.preparingFile")
                              : t("member.downloadDocument")}
                          </span>
                        </button>
                      )}
                    </div>
                  ))}
                </section>
                <section className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <h3 className="text-base font-semibold">
                      {t("member.homeCoordinates")}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {t("member.privateMapNote")}
                    </p>
                  </div>
                  <div className="h-64 overflow-hidden rounded-xl sm:col-span-2">
                    {selectedCity && (
                      <HomeCoordinatePickerMap
                        city={selectedCity}
                        coordinates={{ lat: form.home_lat, lng: form.home_lng }}
                        onChoose={({ lat, lng }) => {
                          setFormDraft((current) => {
                            const currentForm = current ?? formFromProfile(profile);
                            return {
                              ...currentForm,
                              home_lat: lat.toFixed(6),
                              home_lng: lng.toFixed(6),
                            };
                          });
                          setFieldErrors((current) => {
                            const next = { ...current };
                            delete next.home_lat;
                            delete next.home_lng;
                            return next;
                          });
                        }}
                      />
                    )}
                  </div>
                  <p className="text-sm text-slate-500 sm:col-span-2">
                    {t("member.clickMapHint")}
                  </p>
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.latitude")}
                    name="home_lat"
                    type="number"
                    step="any"
                    error={fieldErrors.home_lat}
                  />
                  <MemberFormField
                    form={form}
                    onChange={change}
                    label={t("member.longitude")}
                    name="home_lng"
                    type="number"
                    step="any"
                    error={fieldErrors.home_lng}
                  />
                </section>
                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={saveMutation.isPending}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0b2b62] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14408d] disabled:opacity-60"
                  >
                    {saveMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {saveMutation.isPending
                        ? t("member.saving")
                        : t("member.saveChanges")}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </article>
          </div>
          </div>
          </div>
        )}
      </div>
      <footer className="mt-4 border-t border-slate-200/80 bg-white/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {todayDate.slice(0, 4)} KJRI China · {t("member.portal")}</span>
          <span className="flex items-center gap-1.5">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            {language === "id"
              ? "Data pribadi Anda dilindungi dan hanya diakses petugas berwenang."
              : "Your personal data is protected and only accessed by authorized officers."}
          </span>
        </div>
      </footer>
    </main>
  );
}