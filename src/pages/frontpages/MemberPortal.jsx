import { useEffect, useRef, useState } from "react";
import { formatName } from "../../utils/formatName.js";
import logo from "../../assets/logo-kjri.jpg";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarDays,
  Eye,
  EyeOff,
  HeartHandshake,
  House,
  Pencil,
  Plane,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
  Users,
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
  Luggage,
  LayoutGrid,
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
    visaTypes: {
      1: "Student Visa",
      2: "Work Visa",
      3: "Family Visa",
      4: "Visit Visa",
    },
  },
};

function catalogLabel(t, language, group, item) {
  if (!item) return undefined;
  const key = `catalog.${group}.${item.id}`;
  const shared = t(key);
  if (shared && shared !== key) return shared;
  return CATALOG_LABELS[language]?.[group]?.[item.id] ?? item.name;
}

// Ikon sesuai kategori WNI: 1 Mahasiswa, 2 Pekerja, 3 Keluarga, 4 Wisatawan.
const CATEGORY_ICONS = { 1: GraduationCap, 2: Briefcase, 3: Users, 4: Luggage };

function categoryIcon(category) {
  const id = category?.id ?? category?.category_id ?? category;
  return CATEGORY_ICONS[Number(id)] ?? UserRound;
}

function CategoryIcon({ category, className = "h-3.5 w-3.5" }) {
  const id = Number(category?.id ?? category?.category_id ?? category);
  if (id === 1)
    return <GraduationCap className={className} aria-hidden="true" />;
  if (id === 2) return <Briefcase className={className} aria-hidden="true" />;
  if (id === 3) return <Users className={className} aria-hidden="true" />;
  if (id === 4) return <Luggage className={className} aria-hidden="true" />;
  if (category === "all")
    return <LayoutGrid className={className} aria-hidden="true" />;
  return <UserRound className={className} aria-hidden="true" />;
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

// Samakan nilai jenis kelamin dari backend ("male"/"female") dengan pilihan form
function normalizeGender(value) {
  const text = String(value ?? "")
    .trim()
    .toLowerCase();
  if (["laki-laki", "male", "l", "m"].includes(text)) return "Laki-laki";
  if (["perempuan", "female", "p", "f"].includes(text)) return "Perempuan";
  return value ?? "";
}

function formFromProfile(profile) {
  if (!profile) return empty;

  return {
    city_id: String(profile.city_id || "1"),
    category_id: String(profile.category_id || "1"),
    visa_type_id: profile.visa_type_id ? String(profile.visa_type_id) : "",
    gender: normalizeGender(profile.gender),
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

// Semua kolom profil member wajib diisi.
// [nama field, kunci label, id bagian di form edit]
const REQUIRED_FIELDS = [
  ["nik", "member.nik", "identity"],
  ["birth_place", "member.birthPlace", "identity"],
  ["birth_date", "member.birthDate", "identity"],
  ["gender", "member.gender", "identity"],
  ["city_id", "member.city", "identity"],
  ["category_id", "member.category", "identity"],
  ["passport_number", "member.passportNumber", "passport"],
  ["passport_issue_date", "member.passportIssueDate", "passport"],
  ["passport_expiry_date", "member.passportExpiryDate", "passport"],
  ["visa_type_id", "member.visaType", "passport"],
  ["visa_start_date", "member.visaStart", "passport"],
  ["visa_end_date", "member.visaEnd", "passport"],
  ["country", "member.country", "passport"],
  ["phone", "member.phone", "passport"],
  ["institution", "member.institution", "passport"],
  ["occupation", "member.occupation", "passport"],
  ["address", "member.address", "passport"],
  ["emergency_contact_name", "member.emergencyContactName", "emergency"],
  ["emergency_contact_phone", "member.emergencyContactPhone", "emergency"],
  ["emergency_contact_address", "member.emergencyContactAddress", "emergency"],
  ["home_lat", "member.latitude", "location"],
  ["home_lng", "member.longitude", "location"],
];

const selectClass = (hasError) =>
  `w-full rounded-lg border bg-white px-3 py-2.5 text-sm outline-none transition focus:ring-2 ${
    hasError
      ? "border-rose-500 focus:border-rose-600 focus:ring-rose-100"
      : "border-slate-300 focus:border-[#0b2b62] focus:ring-blue-100"
  }`;

function ProgressRing({ value, size = 92, stroke = 8 }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset =
    circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="-rotate-90"
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="url(#mpRingGradient)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 900ms ease" }}
      />
      <defs>
        <linearGradient id="mpRingGradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// Hapus nomor di depan judul terjemahan ("1. Data ..." -> "Data ...")
function stripNumber(text) {
  return String(text ?? "").replace(/^\s*\d+\.\s*/, "");
}

function EditSectionTitle({ number, icon: Icon, title, color }) {
  return (
    <div className="flex items-center gap-3 sm:col-span-2">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${color}`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 border-b border-slate-100 pb-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {String(number).padStart(2, "0")}
        </p>
        <h3 className="text-base font-bold text-slate-900">
          {stripNumber(title)}
        </h3>
      </div>
    </div>
  );
}

function InfoItem({ icon: Icon, label, value, wide = false, action }) {
  return (
    <div
      className={`group flex min-w-0 items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 transition hover:border-blue-100 hover:bg-blue-50/50 ${wide ? "sm:col-span-2" : ""}`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#14408d] shadow-sm ring-1 ring-slate-100 transition group-hover:scale-105">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-0.5 break-words text-sm font-semibold text-slate-800">
          {value}
        </p>
      </div>
      {action}
    </div>
  );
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
  required = true,
  maxLength,
  placeholder,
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
      placeholder={placeholder}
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
  const [infoTab, setInfoTab] = useState("identity");
  const [showSensitive, setShowSensitive] = useState(false);
  const [sensitiveReveal, setSensitiveReveal] = useState(null);
  const [revealIntent, setRevealIntent] = useState(null);
  const [revealPassword, setRevealPassword] = useState("");
  const [revealError, setRevealError] = useState("");
  const [revealPending, setRevealPending] = useState(false);
  const formTopRef = useRef(null);
  const sensitiveHideTimerRef = useRef(null);
  const todayDate = getLocalTodayDate();

  // ambil profil milik akun yang sedang masuk lewat endpoint pribadi.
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
    ? (categoryCitiesQuery.data ?? [])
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
  const passportValue =
    formDraft?.passport_number ||
    sensitiveReveal?.passport_number ||
    profile?.passport_number;
  const nikValue =
    formDraft?.nik || sensitiveReveal?.nik || profile?.nik;
  const coordinateValue =
    formDraft?.home_lat && formDraft?.home_lng
      ? `${formDraft.home_lat}, ${formDraft.home_lng}`
      : profile?.home_lat != null && profile?.home_lng != null
        ? `${profile.home_lat}, ${profile.home_lng}`
        : "";
  // Teks khusus portal member (tidak menyentuh id.json/en.json bersama)
  const L = (id, en) => (language === "id" ? id : en);
  const notFilled = t("member.notFilled");
  const profileForm = formFromProfile(profile);
  const hasDocument = {
    passport: Boolean(profile?.has_passport_document),
    visa: Boolean(profile?.has_visa_document),
  };
  // Daftar kolom yang masih kosong di profil tersimpan
  const isFieldFilled = (name) => {
    if (String(profileForm?.[name] ?? "").trim() !== "") return true;
    if (String(profile?.[name] ?? "").trim() !== "") return true;

    if (name === "nik") {
      return Boolean(profile?.masked_nik || profile?.has_nik);
    }
    if (name === "passport_number") {
      return Boolean(profile?.masked_passport_number || profile?.has_passport);
    }
    if (name === "home_lat" || name === "home_lng") {
      return Boolean(
        profile?.has_home_location ||
        profile?.has_home_pin ||
        profile?.has_coordinates ||
        (profile?.home_lat != null && profile?.home_lng != null),
      );
    }
    return false;
  };

  const missingItems = profile
    ? [
        ...REQUIRED_FIELDS.filter(([name]) => !isFieldFilled(name)).map(
          ([name, labelKey, section]) => ({
            name,
            label: t(labelKey),
            section,
          }),
        ),
        ...(!hasDocument.passport
          ? [
              {
                name: "passport_document",
                label: t("member.passportDocument"),
                section: "documents",
              },
            ]
          : []),
        ...(!hasDocument.visa
          ? [
              {
                name: "visa_document",
                label: t("member.visaDocument"),
                section: "documents",
              },
            ]
          : []),
      ]
    : [];
  const totalChecks = REQUIRED_FIELDS.length + 2;
  const completenessPercent = profile
    ? Math.round(((totalChecks - missingItems.length) / totalChecks) * 100)
    : 0;
  // Kolom yang sudah terisi di form edit (untuk progress di dialog)
  const filledInForm =
    REQUIRED_FIELDS.filter(
      ([name]) =>
        Boolean(String(form[name] ?? "").trim()) || isFieldFilled(name),
    ).length +
    (hasDocument.passport || files.passport ? 1 : 0) +
    (hasDocument.visa || files.visa ? 1 : 0);
  const formPercent = Math.round((filledInForm / totalChecks) * 100);
  const visaTimeline = (() => {
    if (!profile?.visa_start_date || !profile?.visa_end_date) return null;
    const start = new Date(
      `${profile.visa_start_date.slice(0, 10)}T00:00:00`,
    ).getTime();
    const end = new Date(
      `${profile.visa_end_date.slice(0, 10)}T00:00:00`,
    ).getTime();
    if (!(end > start)) return null;
    const now = new Date(`${todayDate}T00:00:00`).getTime();
    return Math.min(
      100,
      Math.max(0, Math.round(((now - start) / (end - start)) * 100)),
    );
  })();
  const passportStatus = getVisaStatus(profile?.passport_expiry_date);
  const documentCount = Number(hasDocument.passport) + Number(hasDocument.visa);
  const myCityId = profile?.city?.id ?? profile?.city_id;
  const myCityCount = citySummary.find(
    (city) => String(city.id) === String(myCityId),
  )?.wni_count;
  const hour = new Date().getHours();
  const greeting =
    hour < 11
      ? L("Selamat pagi", "Good morning")
      : hour < 15
        ? L("Selamat siang", "Good afternoon")
        : hour < 18
          ? L("Selamat sore", "Good evening")
          : L("Selamat malam", "Good evening");
  const firstName = displayName?.split(/\s+/)[0] || t("member.wniMember");
  const toneText = {
    success: "text-emerald-600",
    warning: "text-amber-600",
    danger: "text-rose-600",
    muted: "text-slate-500",
  }[visaStatus.tone];
  const statusToneClass = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    danger: "border-rose-200 bg-rose-50 text-rose-700",
    muted: "border-slate-200 bg-slate-100 text-slate-600",
  }[visaStatus.tone];
  const visaHeroClass = {
    success: "from-emerald-500 via-emerald-600 to-teal-700",
    warning: "from-amber-400 via-amber-500 to-orange-600",
    danger: "from-rose-500 via-rose-600 to-red-700",
    muted: "from-slate-400 via-slate-500 to-slate-600",
  }[visaStatus.tone];
  const visaTip = {
    success: L(
      "Visa Anda masih berlaku. Simpan salinan dokumen di tempat aman.",
      "Your visa is valid. Keep a copy of your documents somewhere safe.",
    ),
    warning: L(
      "Visa segera berakhir. Segera urus perpanjangan sebelum tanggal berakhir.",
      "Your visa expires soon. Start the renewal before the end date.",
    ),
    danger: L(
      "Visa sudah lewat masa berlaku. Segera hubungi KJRI atau kantor imigrasi setempat.",
      "Your visa has expired. Contact KJRI or the local immigration office promptly.",
    ),
    muted: L(
      "Lengkapi tanggal visa agar kami bisa mengingatkan masa berlakunya.",
      "Add your visa dates so we can remind you before it expires.",
    ),
  }[visaStatus.tone];
  const sensitive = (value) =>
    value
      ? showSensitive
        ? value
        : maskSensitiveValue(value)
      : profile
        ? t("member.valueEncrypted")
        : notFilled;
  const genderLabel =
    profileForm.gender === "Laki-laki"
      ? t("member.male")
      : profileForm.gender === "Perempuan"
        ? t("member.female")
        : profileForm.gender || notFilled;
  const quickStats = [
    {
      key: "visa",
      icon: Plane,
      label: t("member.remainingValidity"),
      value: profile?.visa_end_date
        ? visaStatus.days < 0
          ? L("Lewat", "Expired")
          : `${visaStatus.days} ${L("hari", "days")}`
        : "—",
      hint: visaStatusLabel,
      iconClass: "bg-gradient-to-br from-sky-500 to-blue-700",
      valueClass: toneText,
    },
    {
      key: "passport",
      icon: IdCard,
      label: L("Masa berlaku paspor", "Passport validity"),
      value: profile?.passport_expiry_date
        ? passportStatus.days < 0
          ? L("Lewat", "Expired")
          : `${passportStatus.days} ${L("hari", "days")}`
        : "—",
      hint: profile?.passport_expiry_date
        ? `${L("Sampai", "Until")} ${displayDate(profile.passport_expiry_date)}`
        : notFilled,
      iconClass: "bg-gradient-to-br from-emerald-400 to-emerald-600",
      valueClass: {
        success: "text-emerald-600",
        warning: "text-amber-600",
        danger: "text-rose-600",
        muted: "text-slate-500",
      }[passportStatus.tone],
    },
    {
      key: "docs",
      icon: FileText,
      label: L("Dokumen terunggah", "Documents uploaded"),
      value: `${documentCount}/2`,
      hint:
        documentCount === 2
          ? L("Paspor & visa aman", "Passport & visa saved")
          : L("Ada dokumen yang kurang", "A document is missing"),
      iconClass: "bg-gradient-to-br from-violet-500 to-indigo-600",
      valueClass: "text-slate-900",
    },
    {
      key: "city",
      icon: Users,
      label: L("WNI di kota saya", "WNI in my city"),
      value:
        myCityCount != null
          ? Number(myCityCount).toLocaleString(
              language === "id" ? "id-ID" : "en-US",
            )
          : "—",
      hint: profile?.city?.name || t("member.cityNotSelected"),
      iconClass: "bg-gradient-to-br from-rose-400 to-rose-600",
      valueClass: "text-slate-900",
    },
  ];
  const infoTabs = [
    {
      id: "identity",
      label: L("Identitas", "Identity"),
      icon: UserRound,
      items: [
        {
          icon: IdCard,
          label: t("member.nik"),
          value: sensitive(nikValue),
          sensitive: true,
        },
        { icon: UserRound, label: t("member.gender"), value: genderLabel },
        {
          icon: CalendarDays,
          label: `${t("member.birthPlace")} / ${t("member.birthDate")}`,
          value:
            [
              profile?.birth_place,
              profile?.birth_date ? displayDate(profile.birth_date) : "",
            ]
              .filter(Boolean)
              .join(", ") || notFilled,
        },
        {
          icon: categoryIcon(profile?.category ?? profile?.category_id),
          label: t("member.category"),
          value:
            catalogLabel(t, language, "categories", profile?.category) ||
            notFilled,
        },
        {
          icon: Briefcase,
          label: t("member.occupation"),
          value: profile?.occupation || notFilled,
        },
        {
          icon: Building2,
          label: t("member.institution"),
          value: profile?.institution || notFilled,
        },
      ],
    },
    {
      id: "passport",
      label: L("Paspor & Visa", "Passport & Visa"),
      icon: Plane,
      items: [
        {
          icon: IdCard,
          label: t("member.passportNumber"),
          value: sensitive(passportValue),
          sensitive: true,
        },
        {
          icon: CalendarDays,
          label: `${t("member.passportIssueDate")} → ${t("member.passportExpiryDate")}`,
          value: `${displayDate(profile?.passport_issue_date)} → ${displayDate(profile?.passport_expiry_date)}`,
        },
        {
          icon: BadgeCheck,
          label: t("member.visaType"),
          value:
            catalogLabel(t, language, "visaTypes", profile?.visa_type) ||
            notFilled,
        },
        {
          icon: ShieldCheck,
          label: t("member.visaStatus"),
          value: visaStatusLabel,
        },
      ],
    },
    {
      id: "residence",
      label: L("Tempat tinggal", "Residence"),
      icon: House,
      items: [
        {
          icon: MapPin,
          label: t("member.city"),
          value:
            [profile?.city?.name, profile?.country]
              .filter(Boolean)
              .join(", ") || notFilled,
        },
        {
          icon: Phone,
          label: t("member.phone"),
          value: profile?.phone || notFilled,
        },
        {
          icon: House,
          label: t("member.address"),
          value: profile?.address || notFilled,
          wide: true,
        },
        {
          icon: Globe2,
          label: t("member.homeCoordinates"),
          value:
            coordinateValue ||
            (profile
              ? t("member.coordinatesProtected")
              : t("member.notMarked")),
          wide: true,
        },
      ],
    },
    {
      id: "emergency",
      label: L("Kontak darurat", "Emergency"),
      icon: HeartHandshake,
      items: [
        {
          icon: UserRound,
          label: t("member.emergencyContactName"),
          value: profile?.emergency_contact_name || notFilled,
        },
        {
          icon: Phone,
          label: t("member.emergencyContactPhone"),
          value: profile?.emergency_contact_phone || notFilled,
        },
        {
          icon: House,
          label: t("member.emergencyContactAddress"),
          value: profile?.emergency_contact_address || notFilled,
          wide: true,
        },
        {
          icon: Sparkles,
          label: t("member.email"),
          value: user?.email || notFilled,
          wide: true,
        },
      ],
    },
  ];
  const activeTab = infoTabs.find((tab) => tab.id === infoTab) ?? infoTabs[0];
  const documentItems = [
    {
      type: "passport",
      label: L("Paspor RI", "Indonesian passport"),
      available: hasDocument.passport,
    },
    {
      type: "visa",
      label: L("Visa / izin tinggal", "Visa / residence permit"),
      available: hasDocument.visa,
    },
  ];
  const editSections = [
    { id: "identity", label: t("member.identitySection") },
    { id: "passport", label: t("member.passportVisaSection") },
    { id: "emergency", label: t("member.emergencySection") },
    { id: "documents", label: t("member.documentsSection") },
    { id: "location", label: t("member.homeCoordinates") },
  ];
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

  // simpan perubahan lalu segarkan data profil yang tampil.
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
      hideSensitiveValues();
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
      formTopRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    },
  });

  useEffect(() => {
    if (!editOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saveMutation.isPending) {
        closeEdit();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [editOpen, saveMutation.isPending]);

  useEffect(
    () => () => {
      if (sensitiveHideTimerRef.current) {
        window.clearTimeout(sensitiveHideTimerRef.current);
      }
    },
    [],
  );

  function requestSensitiveReveal(intent) {
    setRevealIntent(intent);
    setRevealPassword("");
    setRevealError("");
  }

  function hideSensitiveValues() {
    if (sensitiveHideTimerRef.current) {
      window.clearTimeout(sensitiveHideTimerRef.current);
      sensitiveHideTimerRef.current = null;
    }
    setShowSensitive(false);
    setSensitiveReveal(null);
  }

  function closeRevealPrompt() {
    if (revealPending) return;
    setRevealIntent(null);
    setRevealPassword("");
    setRevealError("");
  }

  async function confirmSensitiveReveal(event) {
    event.preventDefault();
    if (!revealIntent || !revealPassword) return;

    setRevealPending(true);
    setRevealError("");
    try {
      const response = await api.get("/my-profile", {
        params: { reveal: 1 },
        headers: { "X-Profile-Reveal-Password": revealPassword },
      });
      const revealed = response.data?.data ?? {};
      const sensitiveData = {
        nik: revealed.nik ?? "",
        passport_number: revealed.passport_number ?? "",
      };

      if (revealIntent.mode === "edit") {
        sensitiveData.home_lat =
          revealed.home_lat != null ? String(revealed.home_lat) : "";
        sensitiveData.home_lng =
          revealed.home_lng != null ? String(revealed.home_lng) : "";
        const base = formDraft ?? formFromProfile(profile);
        setFormDraft({ ...base, ...sensitiveData });
        setEditOpen(true);
        if (revealIntent.sectionId) {
          window.setTimeout(
            () => scrollToSection(revealIntent.sectionId),
            120,
          );
        }
      } else {
        setSensitiveReveal(sensitiveData);
        setShowSensitive(true);
        if (sensitiveHideTimerRef.current) {
          window.clearTimeout(sensitiveHideTimerRef.current);
        }
        sensitiveHideTimerRef.current = window.setTimeout(() => {
          setShowSensitive(false);
          setSensitiveReveal(null);
          sensitiveHideTimerRef.current = null;
        }, 30_000);
      }

      setRevealIntent(null);
      setRevealPassword("");
      setRevealError("");
    } catch (requestError) {
      setRevealError(
        requestError.response?.data?.message ||
          L(
            "Kata sandi salah atau data sensitif tidak dapat dibuka.",
            "The password is incorrect or sensitive data could not be revealed.",
          ),
      );
    } finally {
      setRevealPending(false);
    }
  }

  function openEdit(sectionId) {
    setActionError("");
    setMessage("");
    requestSensitiveReveal({ mode: "edit", sectionId });
  }

  // Gulir hanya di dalam isi dialog (header dialog tetap terlihat)
  function scrollToSection(sectionId) {
    const body = formTopRef.current;
    const target = document.getElementById(`mp-section-${sectionId}`);
    if (!body || !target) return;
    body.scrollTo({
      top: Math.max(0, target.offsetTop - 12),
      behavior: "smooth",
    });
  }

  function closeEdit() {
    if (saveMutation.isPending) return;
    setEditOpen(false);
    hideSensitiveValues();
    setFieldErrors({});
    setActionError("");
    setFiles({ passport: null, visa: null });
  }

  function change(event) {
    const { name } = event.target;
    // NIK hanya boleh angka, maksimal 16 digit
    const value =
      name === "nik"
        ? event.target.value.replace(/\D/g, "").slice(0, 16)
        : event.target.value;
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

    // validasi di layar bantu cegah kiriman yang jelas belum lengkap.
    const check = validateProfileForm(form, {
      mode: "memberUpdate",
      documents: files,
      t,
    });
    // Semua kolom wajib diisi
    REQUIRED_FIELDS.forEach(([name, labelKey]) => {
      if (
        !String(form[name] ?? "").trim() &&
        !isFieldFilled(name) &&
        !check.fieldErrors[name]
      ) {
        check.fieldErrors[name] = t("validation.required", {
          field: t(labelKey),
        });
        check.hasErrors = true;
      }
    });
    // NIK harus tepat 16 digit angka
    const nik = String(form.nik || "").trim();
    if (nik && !/^[0-9]{16}$/.test(nik)) {
      check.fieldErrors.nik = t("validation.nikDigits");
      check.hasErrors = true;
    }
    if (
      form.birth_date &&
      form.birth_date >= todayDate &&
      !check.fieldErrors.birth_date
    ) {
      check.fieldErrors.birth_date = t("validation.birthDateBeforeToday");
      check.hasErrors = true;
    }
    // Dokumen wajib ada: sudah tersimpan atau dipilih sekarang
    if (
      !hasDocument.passport &&
      !files.passport &&
      !check.fieldErrors.passport_document
    ) {
      check.fieldErrors.passport_document = t("validation.required", {
        field: t("member.passportDocument"),
      });
      check.hasErrors = true;
    }
    if (!hasDocument.visa && !files.visa && !check.fieldErrors.visa_document) {
      check.fieldErrors.visa_document = t("validation.required", {
        field: t("member.visaDocument"),
      });
      check.hasErrors = true;
    }
    if (check.hasErrors) {
      setFieldErrors(check.fieldErrors);
      const summary = t("feedback.formValidationError");
      setActionError(summary);
      toast.error(summary);
      formTopRef.current?.scrollTo({ top: 0, behavior: "smooth" });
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
    ? getRequestErrorSummary(profileQuery.error, t, "member.profileLoadError")
    : "";

  const errorCount = Object.keys(fieldErrors).length;

  return (
    <main className="min-h-screen bg-[#f4f7fc] text-slate-900">
      <style>{`
        @keyframes mpRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @keyframes mpFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        @keyframes mpPop { from { opacity: 0; transform: scale(.97); } to { opacity: 1; transform: none; } }
        .mp-rise { animation: mpRise .6s cubic-bezier(.2,.7,.2,1) both; }
        .mp-float { animation: mpFloat 7s ease-in-out infinite; }
        .mp-pop { animation: mpPop .25s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .mp-rise, .mp-float, .mp-pop { animation: none; } }
      `}</style>

      <div
        className="h-1 w-full bg-gradient-to-r from-rose-600 via-rose-500 to-white"
        aria-hidden="true"
      />
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={logo}
              alt="Logo KJRI"
              className="h-10 w-10 shrink-0 rounded-full object-cover shadow-md ring-2 ring-white sm:h-11 sm:w-11"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#0b2b62]">
                {t("member.portal")}
              </p>
              <p className="truncate text-xs text-slate-500">
                {t("member.profileAndDistribution")}
              </p>
            </div>
          </div>
          <div className="flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-2.5 sm:w-auto sm:justify-end sm:gap-3 sm:border-0 sm:pt-0">
            <LanguageSwitcher />
            <div className="hidden min-w-0 items-center gap-2 rounded-md border border-slate-200 bg-white py-1 pl-1 pr-3 shadow-sm sm:flex">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0b2b62] to-[#1f63c6] text-xs font-bold text-white">
                {initials}
              </span>
              <span className="block max-w-36 truncate text-sm font-semibold">
                {displayName || t("member.wniMember")}
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex shrink-0 items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t("common.logout")}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-5 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:py-8">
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

        {/* HERO */}
        <section className="mp-rise relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b2b62] via-[#14408d] to-[#1f63c6] p-4 text-white shadow-[0_20px_50px_rgba(11,43,98,0.25)] sm:rounded-[28px] sm:p-8">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
            aria-hidden="true"
          />
          <span
            className="mp-float pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-[1px]"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-rose-400/20 blur-2xl"
            aria-hidden="true"
          />

          <div className="relative flex flex-col gap-5 sm:gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-3.5 sm:gap-5">
              <div className="relative shrink-0">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-lg font-bold ring-2 ring-white/30 backdrop-blur sm:h-20 sm:w-20 sm:rounded-3xl sm:text-2xl">
                  {initials}
                </div>
                {profile && (
                  <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 text-[#0b2b62] ring-2 ring-[#14408d] sm:-bottom-1.5 sm:-right-1.5 sm:h-7 sm:w-7 sm:ring-4">
                    <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-medium text-blue-100 sm:text-sm">
                  <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                  {greeting},
                </p>
                <h1 className="mt-0.5 truncate text-xl font-bold tracking-tight sm:text-3xl">
                  {displayName || firstName}
                </h1>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 ${
                      profile
                        ? "border-emerald-300/50 bg-emerald-400/20 text-emerald-50"
                        : "border-amber-300/50 bg-amber-400/20 text-amber-50"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-md bg-current" />
                    {profile
                      ? t("member.registeredActive")
                      : t("member.profileIncomplete")}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2.5 py-1">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {profile?.city?.name ||
                      selectedCity?.name ||
                      t("member.cityNotSelected")}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2.5 py-1">
                    <CategoryIcon
                      category={profile?.category ?? profile?.category_id}
                    />
                    {catalogLabel(
                      t,
                      language,
                      "categories",
                      profile?.category,
                    ) || t("member.categoryNotSelected")}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3.5 rounded-2xl bg-white/10 p-4 text-center ring-1 ring-white/15 backdrop-blur sm:flex-row sm:gap-5 sm:rounded-3xl sm:p-5 sm:text-left">
              <div className="relative shrink-0">
                <ProgressRing value={completenessPercent} />
                <span className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold">
                    {completenessPercent}%
                  </span>
                  <span className="text-[10px] text-blue-100">
                    {L("lengkap", "complete")}
                  </span>
                </span>
              </div>
              <div className="w-full min-w-0 sm:w-auto">
                <p className="text-sm font-semibold">
                  {L("Kelengkapan profil", "Profile completeness")}
                </p>
                <p className="mx-auto mt-0.5 max-w-[14rem] text-xs text-blue-100 sm:mx-0 sm:max-w-[12rem]">
                  {missingItems.length
                    ? L(
                        `Masih ada ${missingItems.length} data yang perlu dilengkapi.`,
                        `${missingItems.length} items still need your attention.`,
                      )
                    : L(
                        "Mantap! Profil Anda sudah lengkap.",
                        "Great! Your profile is complete.",
                      )}
                </p>
                <button
                  type="button"
                  onClick={() => openEdit(missingItems[0]?.section)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0b2b62] shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50 sm:w-auto"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  {missingItems.length
                    ? L("Lengkapi profil", "Complete profile")
                    : t("member.editProfileLocation")}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* STATISTIK CEPAT */}
        <section className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {quickStats.map(
            (
              { key, icon: Icon, label, value, hint, iconClass, valueClass },
              index,
            ) => (
              <article
                key={key}
                className="mp-rise group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:p-5"
                style={{ animationDelay: `${80 + index * 70}ms` }}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md transition group-hover:rotate-6 sm:h-10 sm:w-10 ${iconClass}`}
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                </span>
                <p className="mt-2.5 text-xs font-medium text-slate-500 sm:mt-3">
                  {label}
                </p>
                <p
                  className={`mt-0.5 text-xl font-bold tracking-tight sm:text-2xl ${valueClass}`}
                >
                  {value}
                </p>
                <p className="mt-1 truncate text-xs text-slate-400">{hint}</p>
              </article>
            ),
          )}
        </section>

        {/* DATA YANG BELUM LENGKAP */}
        {missingItems.length > 0 && (
          <section className="mp-rise flex flex-col gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#0b2b62] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#0b2b62]">
              <CircleAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">
                {L("Semua data wajib diisi", "All fields are required")}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {missingItems.slice(0, 6).map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => openEdit(item.section)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-[#0b2b62] hover:bg-white hover:text-[#0b2b62]"
                  >
                    {item.label}
                  </button>
                ))}
                {missingItems.length > 6 && (
                  <span className="rounded-md px-2 py-1 text-xs font-medium text-slate-500">
                    +{missingItems.length - 6} {L("lainnya", "more")}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => openEdit(missingItems[0]?.section)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0b2b62] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#14408d]"
            >
              {L("Lengkapi sekarang", "Complete now")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>
        )}

        <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* INFORMASI SAYA (TAB) */}
          <article
            className="mp-rise flex h-full min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6 lg:col-span-7"
            style={{ animationDelay: "120ms" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  {L("Informasi saya", "My information")}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  showSensitive
                    ? hideSensitiveValues()
                    : requestSensitiveReveal({ mode: "view" })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-[#0b2b62] hover:text-[#0b2b62]"
                aria-pressed={showSensitive}
              >
                {showSensitive ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {showSensitive
                  ? L("Sembunyikan NIK/paspor", "Hide NIK/passport")
                  : L("Tampilkan NIK/paspor", "Show NIK/passport")}
              </button>
            </div>

            <div
              role="tablist"
              aria-label={L("Informasi saya", "My information")}
              className="mt-4 flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] sm:mt-5 [&::-webkit-scrollbar]:hidden"
            >
              {infoTabs.map(({ id, label, icon: Icon }) => {
                const active = activeTab.id === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setInfoTab(id)}
                    className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition sm:flex-1 sm:text-sm ${
                      active
                        ? "bg-white text-[#0b2b62] shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>

            <div
              key={activeTab.id}
              role="tabpanel"
              className="mp-pop mt-4 grid flex-1 content-start gap-3 sm:grid-cols-2"
            >
              {activeTab.items.map((item) => (
                <InfoItem
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                  value={item.value}
                  wide={item.wide}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                openEdit(
                  activeTab.id === "residence" ? "passport" : activeTab.id,
                )
              }
              className="mt-5 inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0b2b62] shadow-sm transition hover:border-[#0b2b62] hover:bg-slate-50"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              {L("Ubah data di bagian ini", "Edit this section")}
            </button>
          </article>

          {/* VISA & DOKUMEN */}
          <article
            className="mp-rise flex h-full min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6 lg:col-span-5"
            style={{ animationDelay: "180ms" }}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold">
                {t("member.visaValidityTitle")}
              </h2>
            </div>

            <div
              className={`relative mt-4 overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-white shadow-lg sm:rounded-3xl sm:p-5 ${visaHeroClass}`}
            >
              <Plane
                className="mp-float pointer-events-none absolute -right-3 top-3 h-24 w-24 rotate-12 text-white/15"
                aria-hidden="true"
              />
              <p className="relative text-sm font-medium text-white/85">
                {t("member.remainingValidity")}
              </p>
              <p className="relative mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                {daysRemaining}
              </p>
              <p className="relative mt-1 text-xs text-white/80">
                {catalogLabel(t, language, "visaTypes", profile?.visa_type) ||
                  t("member.visaType")}
              </p>
              {visaTimeline != null && (
                <div className="relative mt-5">
                  <div className="relative h-2 rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-700"
                      style={{ width: `${visaTimeline}%` }}
                    />
                    <span
                      className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-white/30 shadow"
                      style={{ left: `${visaTimeline}%` }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-white/85">
                    <span>{displayDate(profile?.visa_start_date)}</span>
                    <span className="font-semibold">
                      {L("Hari ini", "Today")}
                    </span>
                    <span>{displayDate(profile?.visa_end_date)}</span>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-4 flex gap-2 rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              <ShieldCheck
                className={`mt-0.5 h-4 w-4 shrink-0 ${toneText}`}
                aria-hidden="true"
              />
              {visaTip}
            </p>

            <div className="mt-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <FileText
                  className="h-4 w-4 text-[#14408d]"
                  aria-hidden="true"
                />
                {L("Dokumen saya", "My documents")}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {documentItems.map(({ type, label, available }) => (
                  <li
                    key={type}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 transition ${
                      available
                        ? "border-emerald-100 bg-emerald-50/50"
                        : "border-dashed border-amber-300 bg-amber-50/40"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${available ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-600"}`}
                      >
                        {available ? (
                          <CheckCircle2
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        ) : (
                          <Upload className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-slate-800">
                          {label}
                        </span>
                        <span
                          className={`block text-[11px] ${available ? "text-emerald-700" : "text-amber-700"}`}
                        >
                          {available
                            ? L("Sudah diunggah", "Uploaded")
                            : L("Wajib diunggah", "Upload required")}
                        </span>
                      </span>
                    </span>
                    {available ? (
                      <button
                        type="button"
                        disabled={downloadingType === type}
                        onClick={() => downloadDocument(type)}
                        aria-label={`${t("member.downloadDocument")}: ${label}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-60"
                      >
                        {downloadingType === type ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Download
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        {L("Unduh", "Download")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEdit("documents")}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600"
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        {L("Unggah", "Upload")}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-auto flex gap-2 pt-4 text-xs leading-relaxed text-slate-500">
              <LockKeyhole
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              {t("member.visaRenewalReminder")}
            </p>
          </article>
        </section>

        {/* PETA SEBARAN */}
        <section
          className="mp-rise rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6"
          style={{ animationDelay: "220ms" }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0b2b62] to-[#1f63c6] text-white shadow-md">
                <Globe2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold">
                  {t("member.aggregateMapTitle")}
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {t("member.aggregateMapDescription")}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative">
                <span className="sr-only">{t("member.filterCity")}</span>
                <select
                  value={activeCityId}
                  onChange={(event) => setSelectedCityId(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3 pr-9 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:min-w-44"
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

          <div
            className="mt-4 flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label={t("member.filterCategory")}
          >
            {[{ id: "", name: t("member.allCategories") }, ...categories].map(
              (category) => {
                const active =
                  String(selectedCategoryId) === String(category.id);
                return (
                  <button
                    key={category.id || "all"}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedCategoryId(String(category.id));
                      setSelectedCityId("");
                    }}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[#0b2b62] bg-[#0b2b62] text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:border-[#0b2b62] hover:text-[#0b2b62]"
                    }`}
                  >
                    <CategoryIcon category={category.id ? category : "all"} />
                    {category.id
                      ? catalogLabel(t, language, "categories", category)
                      : category.name}
                  </button>
                );
              },
            )}
          </div>

          <FeedbackBanner
            variant="error"
            message={mapLoadError}
            className="mt-4"
          />
          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="relative self-start overflow-hidden rounded-2xl ring-1 ring-slate-200 lg:col-span-8">
              <div className="h-[280px] sm:h-[380px] lg:h-[460px]">
                {mapLoading ? (
                  <div className="flex h-full items-center justify-center bg-slate-100 text-sm text-slate-500">
                    <Loader2
                      className="mr-2 h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    {t("common.loading")}
                  </div>
                ) : mapCities.length ? (
                  <CityDistributionMap
                    cities={mapCities}
                    selectedCityId={activeCityId}
                    onSelectCity={(cityId) => setSelectedCityId(String(cityId))}
                    heightClassName="h-[280px] sm:h-[380px] lg:h-[460px]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-slate-100 px-5 text-center text-sm text-slate-500">
                    {t("member.noMapData")}
                  </div>
                )}
              </div>
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg border border-white/80 bg-white/95 px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm">
                <MapPin
                  className="h-3.5 w-3.5 text-blue-700"
                  aria-hidden="true"
                />
                {t("member.aggregateMapLegend")}
              </span>
            </div>
            <aside className="flex flex-col gap-4 lg:col-span-4">
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b2b62] to-[#1f63c6] p-5 text-white shadow-lg">
                <Users
                  className="pointer-events-none absolute -bottom-4 -right-4 h-28 w-28 text-white/10"
                  aria-hidden="true"
                />
                <p className="text-xs font-medium uppercase tracking-wider text-blue-100">
                  {t("member.selectedRegionStatistics")}
                </p>
                <p className="mt-2 text-xl font-bold">
                  {mapCity?.name || t("member.cityNotSelected")}
                </p>
                <p className="text-sm text-blue-100">
                  {mapCity?.province ||
                    profile?.country ||
                    t("member.countryNotAvailable")}
                </p>
                <p className="mt-4 text-5xl font-bold tracking-tight">
                  {Number(mapCity?.wni_count || 0).toLocaleString(
                    language === "id" ? "id-ID" : "en-US",
                  )}
                </p>
                <p className="text-sm text-blue-100">
                  {t("member.totalWniRecorded")} · {t("member.people")}
                </p>
              </div>
              <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                {[...mapCities]
                  .sort(
                    (a, b) =>
                      Number(b.wni_count || 0) - Number(a.wni_count || 0),
                  )
                  .slice(0, 4)
                  .map((city, index) => {
                    const max = Math.max(
                      1,
                      ...mapCities.map((item) => Number(item.wni_count || 0)),
                    );
                    const active = String(city.id) === String(activeCityId);
                    return (
                      <li key={city.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedCityId(String(city.id))}
                          className={`w-full rounded-lg px-3 py-2 text-left transition ${
                            active
                              ? "border border-slate-200 bg-white shadow-2xs"
                              : "border border-transparent hover:bg-white/80"
                          }`}
                        >
                          <span className="flex items-center justify-between text-xs sm:text-sm">
                            <span className="font-semibold text-slate-800">
                              <span className="mr-2 text-xs font-medium text-slate-400">
                                #{index + 1}
                              </span>
                              {city.name}
                            </span>
                            <span className="font-bold text-[#0b2b62]">
                              {Number(city.wni_count || 0).toLocaleString(
                                language === "id" ? "id-ID" : "en-US",
                              )}
                            </span>
                          </span>
                          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-200/80">
                            <span
                              className={`block h-full rounded-full transition-all duration-300 ${
                                active ? "bg-[#0b2b62]" : "bg-[#0b2b62]/65"
                              }`}
                              style={{
                                width: `${(Number(city.wni_count || 0) / max) * 100}%`,
                              }}
                            />
                          </span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
              <p className="flex gap-2 text-xs leading-relaxed text-slate-500">
                <LockKeyhole
                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                {t("member.aggregateMapPrivacy")}
              </p>
            </aside>
          </div>
        </section>

        {/* DIALOG EDIT PROFIL */}
        {editOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-2 backdrop-blur-sm sm:p-5">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="member-edit-dialog-title"
              className="mp-pop flex max-h-[calc(100dvh-1rem)] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:max-h-[calc(100vh-2.5rem)]"
            >
              <div className="relative border-b border-slate-200 bg-[#0b2b62] px-4 py-3 text-white sm:px-6 sm:py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2
                      id="member-edit-dialog-title"
                      className="text-base font-bold sm:text-lg"
                    >
                      {t("member.editProfileLocation")}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={closeEdit}
                    disabled={saveMutation.isPending}
                    aria-label={t("common.close")}
                    className="rounded-xl p-2 text-white/80 transition hover:bg-white/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-blue-100">
                    <span>
                      {L(
                        `${filledInForm} dari ${totalChecks} data terisi`,
                        `${filledInForm} of ${totalChecks} filled`,
                      )}
                    </span>
                    <span className="font-semibold text-white">
                      {formPercent}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-white transition-all duration-500"
                      style={{ width: `${formPercent}%` }}
                    />
                  </div>
                </div>
                <nav
                  className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  aria-label={L("Bagian formulir", "Form sections")}
                >
                  {editSections.map((section, index) => (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => scrollToSection(section.id)}
                      className="whitespace-nowrap rounded-lg bg-white/15 px-3 py-1 text-xs font-medium text-white transition hover:bg-white/25"
                    >
                      {index + 1}. {stripNumber(section.label)}
                    </button>
                  ))}
                </nav>
              </div>

              <div
                ref={formTopRef}
                className="relative min-h-0 flex-1 overflow-y-auto bg-slate-50 p-3 sm:p-5"
              >
                <div>
                  <FeedbackBanner
                    variant="error"
                    message={
                      actionError && errorCount
                        ? `${actionError} (${errorCount} ${L("kolom", "fields")})`
                        : actionError
                    }
                    onDismiss={() => setActionError("")}
                    className="mb-4"
                  />
                </div>
                {profileQuery.isPending ? (
                  <p
                    role="status"
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    {t("member.profileLoading")}
                  </p>
                ) : (
                  <form
                    id="member-edit-form"
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-5"
                  >
                    <section
                      id="mp-section-identity"
                      className="grid scroll-mt-4 gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 sm:p-5"
                    >
                      <EditSectionTitle
                        number={1}
                        icon={UserRound}
                        title={t("member.identitySection")}
                        color="bg-gradient-to-br from-[#0b2b62] to-[#1f63c6]"
                      />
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
                        required={!isFieldFilled("nik")}
                        placeholder={L(
                          isFieldFilled("nik"),
                          "Wajib 16 digit angka",
                          "Required, 16 digits",
                        )}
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
                        required
                        error={fieldErrors.gender}
                      >
                        <select
                          name="gender"
                          value={form.gender || ""}
                          onChange={change}
                          required
                          className={selectClass(fieldErrors.gender)}
                        >
                          <option value="" disabled hidden>
                            {L("Pilih jenis kelamin", "Select gender")}
                          </option>
                          <option value="Perempuan">
                            {t("member.female")}
                          </option>
                          <option value="Laki-laki">{t("member.male")}</option>
                        </select>
                      </FormField>
                      <FormField
                        label={t("member.city")}
                        name="city_id"
                        required
                        error={fieldErrors.city_id}
                      >
                        <select
                          name="city_id"
                          value={form.city_id}
                          onChange={change}
                          required
                          className={selectClass(fieldErrors.city_id)}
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
                        required
                        error={fieldErrors.category_id}
                      >
                        <select
                          name="category_id"
                          value={form.category_id}
                          onChange={change}
                          required
                          className={selectClass(fieldErrors.category_id)}
                        >
                          {categories.map((item) => (
                            <option key={item.id} value={item.id}>
                              {catalogLabel(t, language, "categories", item)}
                            </option>
                          ))}
                        </select>
                      </FormField>
                    </section>

                    <section
                      id="mp-section-passport"
                      className="grid scroll-mt-4 gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 sm:p-5"
                    >
                      <EditSectionTitle
                        number={2}
                        icon={Plane}
                        title={t("member.passportVisaSection")}
                        color="bg-gradient-to-br from-sky-500 to-blue-700"
                      />
                      <MemberFormField
                        form={form}
                        onChange={change}
                        label={t("member.passportNumber")}
                        name="passport_number"
                        error={fieldErrors.passport_number}
                      />
                      <FormField
                        label={t("member.visaType")}
                        name="visa_type_id"
                        required
                        error={fieldErrors.visa_type_id}
                      >
                        <select
                          name="visa_type_id"
                          value={form.visa_type_id}
                          onChange={change}
                          required
                          className={selectClass(fieldErrors.visa_type_id)}
                        >
                          <option value="" disabled hidden>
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
                        label={t("member.passportIssueDate")}
                        name="passport_issue_date"
                        type="date"
                        max={todayDate}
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
                        placeholder="+86 138 0013 8000"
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
                      <div className="sm:col-span-2">
                        <FormField
                          label={t("member.address")}
                          name="address"
                          required
                          error={fieldErrors.address}
                        >
                          <textarea
                            name="address"
                            value={form.address || ""}
                            onChange={change}
                            rows={3}
                            required
                            className={selectClass(fieldErrors.address)}
                          />
                        </FormField>
                      </div>
                    </section>

                    <section
                      id="mp-section-emergency"
                      className="grid scroll-mt-4 gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 sm:p-5"
                    >
                      <EditSectionTitle
                        number={3}
                        icon={HeartHandshake}
                        title={t("member.emergencySection")}
                        color="bg-gradient-to-br from-rose-400 to-rose-600"
                      />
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
                        placeholder="+62 812-3456-7890"
                        error={fieldErrors.emergency_contact_phone}
                      />
                      <div className="sm:col-span-2">
                        <MemberFormField
                          form={form}
                          onChange={change}
                          label={t("member.emergencyContactAddress")}
                          name="emergency_contact_address"
                          error={fieldErrors.emergency_contact_address}
                        />
                      </div>
                    </section>

                    <section
                      id="mp-section-documents"
                      className="grid scroll-mt-4 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 sm:p-5"
                    >
                      <EditSectionTitle
                        number={4}
                        icon={FileText}
                        title={t("member.documentsSection")}
                        color="bg-[#0b2b62]"
                      />
                      {[
                        ["passport", "passport_document", "passportDocument"],
                        ["visa", "visa_document", "visaDocument"],
                      ].map(([type, inputName, labelKey]) => {
                        const docError = fieldErrors[inputName];
                        const saved = hasDocument[type];
                        const picked = files[type];
                        return (
                          <div key={type} className="flex flex-col">
                            <label
                              className={`flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
                                docError
                                  ? "border-rose-400 bg-rose-50/50"
                                  : picked
                                    ? "border-[#1f63c6] bg-blue-50/60"
                                    : saved
                                      ? "border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100/70"
                                      : "border-slate-300 bg-slate-50 hover:border-[#0b2b62] hover:bg-blue-50/40"
                              }`}
                            >
                              <input
                                type="file"
                                name={inputName}
                                accept=".pdf,.jpg,.jpeg,.png"
                                className="sr-only"
                                onChange={(event) => {
                                  const selected =
                                    event.target.files?.[0] || null;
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
                              />
                              <span
                                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                                  saved && !picked
                                    ? "bg-slate-200/80 text-slate-600"
                                    : "bg-white text-[#0b2b62] shadow-sm"
                                }`}
                              >
                                {saved && !picked ? (
                                  <CheckCircle2
                                    className="h-5 w-5"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Upload
                                    className="h-5 w-5"
                                    aria-hidden="true"
                                  />
                                )}
                              </span>
                              <span className="mt-2 text-sm font-semibold text-slate-800">
                                {t(`member.${labelKey}`)}{" "}
                                <span className="text-rose-600">*</span>
                              </span>
                              <span className="mt-1 max-w-full truncate text-xs text-slate-500">
                                {picked
                                  ? picked.name
                                  : saved
                                    ? L(
                                        "Sudah tersimpan · klik untuk mengganti",
                                        "Saved · click to replace",
                                      )
                                    : L(
                                        "Klik untuk memilih berkas",
                                        "Click to choose a file",
                                      )}
                              </span>
                              <span className="mt-1 text-[10px] text-slate-400">
                                PDF, JPG, PNG · maks 5 MB
                              </span>
                            </label>
                            {docError && (
                              <p
                                role="alert"
                                className="mt-1 text-xs font-medium text-rose-600"
                              >
                                {docError}
                              </p>
                            )}
                            {saved && (
                              <button
                                type="button"
                                disabled={downloadingType === type}
                                onClick={() => downloadDocument(type)}
                                className="mt-2 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#0b2b62] hover:underline disabled:opacity-60"
                              >
                                {downloadingType === type ? (
                                  <Loader2
                                    className="h-3.5 w-3.5 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Download
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                {downloadingType === type
                                  ? t("feedback.preparingFile")
                                  : t("member.downloadDocument")}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </section>

                    <section
                      id="mp-section-location"
                      className="grid scroll-mt-4 gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 sm:p-5"
                    >
                      <EditSectionTitle
                        number={5}
                        icon={MapPin}
                        title={t("member.homeCoordinates")}
                        color="bg-gradient-to-br from-emerald-400 to-teal-600"
                      />
                      <p className="-mt-2 text-sm text-slate-500 sm:col-span-2">
                        {t("member.privateMapNote")}
                      </p>
                      <div
                        className={`h-64 overflow-hidden rounded-2xl sm:col-span-2 ${
                          fieldErrors.home_lat || fieldErrors.home_lng
                            ? "ring-2 ring-rose-400"
                            : "ring-1 ring-slate-200"
                        }`}
                      >
                        {selectedCity && (
                          <HomeCoordinatePickerMap
                            city={selectedCity}
                            coordinates={{
                              lat: form.home_lat,
                              lng: form.home_lng,
                            }}
                            onChoose={({ lat, lng }) => {
                              setFormDraft((current) => {
                                const currentForm =
                                  current ?? formFromProfile(profile);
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
                  </form>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-3.5">
                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                  <button
                    type="button"
                    onClick={closeEdit}
                    disabled={saveMutation.isPending}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 sm:w-auto"
                  >
                    {L("Batal", "Cancel")}
                  </button>
                  <button
                    type="submit"
                    form="member-edit-form"
                    disabled={saveMutation.isPending || profileQuery.isPending}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b2b62] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14408d] disabled:opacity-60 sm:w-auto sm:px-5"
                  >
                    {saveMutation.isPending ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {saveMutation.isPending
                        ? t("member.saving")
                        : t("member.saveChanges")}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {revealIntent && (
          <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <form
              role="dialog"
              aria-modal="true"
              aria-labelledby="member-reveal-dialog-title"
              onSubmit={confirmSensitiveReveal}
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#0b2b62]">
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="member-reveal-dialog-title"
                    className="text-lg font-bold text-slate-900"
                  >
                    {L("Konfirmasi kata sandi", "Confirm your password")}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {revealIntent.mode === "edit"
                      ? L(
                          "Masukkan kata sandi akun untuk memuat NIK, nomor paspor, dan lokasi yang tersimpan ke formulir edit.",
                          "Enter your account password to load the saved NIK, passport number, and location into the edit form.",
                        )
                      : L(
                          "Masukkan kata sandi akun untuk melihat NIK dan nomor paspor selama 30 detik.",
                          "Enter your account password to reveal your NIK and passport number for 30 seconds.",
                        )}
                  </p>
                </div>
              </div>

              <label
                htmlFor="member-reveal-password"
                className="mt-5 block text-sm font-semibold text-slate-700"
              >
                {L("Kata sandi akun", "Account password")}
              </label>
              <input
                id="member-reveal-password"
                type="password"
                autoComplete="current-password"
                autoFocus
                required
                value={revealPassword}
                onChange={(event) => setRevealPassword(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
              {revealError && (
                <p role="alert" className="mt-2 text-sm text-rose-700">
                  {revealError}
                </p>
              )}

              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeRevealPrompt}
                  disabled={revealPending}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:w-auto"
                >
                  {L("Batal", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={revealPending || !revealPassword}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b2b62] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#14408d] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {revealPending && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  {revealPending
                    ? L("Memeriksa…", "Checking…")
                    : L("Konfirmasi", "Confirm")}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      <footer className="mt-6 border-t border-slate-200/80 bg-white/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            © {todayDate.slice(0, 4)} KJRI China · {t("member.portal")}
          </span>
          <span className="flex items-center gap-1.5">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            {L(
              "Data pribadi Anda dilindungi dan hanya diakses petugas berwenang.",
              "Your personal data is protected and only accessed by authorized officers.",
            )}
          </span>
        </div>
      </footer>
    </main>
  );
}
