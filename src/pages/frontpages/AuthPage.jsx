import { useMemo, useRef, useState } from "react";
import { useAuth } from "../../context/useAuth.js";
import { useLanguage } from "../../context/useLanguage.js";
import { useToast } from "../../context/toastStore.js";
import { useWniData } from "../../context/useWniData.js";
import { usePageMetadata } from "../../hooks/usePageMetadata.js";
import IndonesiaBackdrop from "../../components/common/IndonesiaBackdrop.jsx";
import logo from "../../assets/logo-kjri.jpg";
import LandingPage from "./LandingPage.jsx";
import LanguageSwitcher from "../../components/common/LanguageSwitcher.jsx";
import FeedbackBanner from "../../components/common/FeedbackBanner.jsx";
import HomeCoordinatePickerMap from "../../components/maps/HomeCoordinatePickerMap.jsx";
import {
  buildProfileFormData,
  categories,
  cities as fallbackCities,
  getLocalTodayDate,
  visaTypes,
} from "../../utils/catalog.js";
import {
  extractFieldErrors,
  getRequestErrorSummary,
} from "../../utils/errorMessages.js";
import { validateProfileForm } from "../../utils/profileValidation.js";
import {
  BadgeCheck,
  FileText,
  IdCard,
  Loader2,
  LockKeyhole,
  MapPin,
  UserRound,
  Eye,
  EyeOff,
} from "lucide-react";

const initialForm = {
  email: "",
  password: "",
  password_confirmation: "",
  name: "",
  nik: "",
  birth_place: "",
  birth_date: "",
  gender: "",
  passport_number: "",
  passport_issue_date: "",
  passport_expiry_date: "",
  city_id: "1",
  category_id: "1",
  visa_type_id: "",
  visa_start_date: "",
  visa_end_date: "",
  country: "China",
  address: "",
  phone: "",
  occupation: "",
  institution: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  emergency_contact_address: "",
  home_lat: "",
  home_lng: "",
};

const baseInputClass =
  "mt-1 w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2";
const normalInputClass = `${baseInputClass} border-slate-200 focus:border-[#0b2b62] focus:ring-blue-100`;
const errorInputClass = `${baseInputClass} border-rose-500 focus:border-rose-600 focus:ring-rose-100`;
const labelClass = "block text-xs font-semibold text-slate-700";

function SectionHeading({ number, icon: Icon, title, step }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-[#0b2b62]">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 className="text-sm font-bold text-slate-900">
          {number}. {title}
        </h2>
      </div>
      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500">
        {step} / 05
      </span>
    </div>
  );
}

export default function AuthPage() {
  const { login, register, authNoticeKey, clearAuthNotice } = useAuth();
  const { t, language } = useLanguage();
  const toast = useToast();
  const { cities: apiCities } = useWniData();
  const [mode, setMode] = useState(authNoticeKey ? "login" : "home");
  const [form, setForm] = useState(initialForm);
  const [documents, setDocuments] = useState({ passport: null, visa: null });
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const formTopRef = useRef(null);
  const todayDate = getLocalTodayDate();
  const [showPassword, setShowPassword] = useState(false);

  usePageMetadata({
    title:
      mode === "home"
        ? language === "id"
          ? "Sistem Pendataan WNI di China | KJRI China"
          : "Indonesian Citizen Registry in China | KJRI China"
        : mode === "login"
          ? language === "id"
            ? "Masuk | KJRI China"
            : "Login | KJRI China"
          : language === "id"
            ? "Pendaftaran WNI | KJRI China"
            : "WNI Registration | KJRI China",
    description:
      mode === "home"
        ? language === "id"
          ? "Portal pendataan WNI di China: daftar profil, kelola dokumen paspor dan visa, serta pantau masa berlaku visa."
          : "Registry for Indonesian citizens in China: register, manage passport and visa documents, and track visa validity."
        : mode === "login"
          ? language === "id"
            ? "Masuk ke portal pendataan WNI KJRI China."
            : "Login to the KJRI China Indonesian citizen registration portal."
          : language === "id"
            ? "Daftarkan akun dan data WNI pada portal KJRI China."
            : "Register your account and Indonesian citizen profile with KJRI China.",
    robots: "index, follow",
  });
  const cityOptions = useMemo(
    () => (apiCities.length ? apiCities : fallbackCities),
    [apiCities],
  );
  const selectedCity =
    cityOptions.find((city) => String(city.id) === String(form.city_id)) ||
    cityOptions[0];

  function switchMode(nextMode) {
    setMode(nextMode);
    window.scrollTo({ top: 0 });
    setForm(initialForm);
    setDocuments({ passport: null, visa: null });
    setAgreed(false);
    setError("");
    setFieldErrors({});
    clearAuthNotice?.();
  }

  function change(event) {
    const { name } = event.target;
    // NIK hanya boleh angka, maksimal 16 digit
    const value =
      name === "nik"
        ? event.target.value.replace(/\D/g, "").slice(0, 16)
        : event.target.value;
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

  async function submit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    clearAuthNotice?.();

    if (mode === "register") {
      // cek isian di browser dulu biar pengguna langsung tahu yang kurang.
      const check = validateProfileForm(form, {
        mode: "register",
        documents,
        agreed,
        t,
      });
      // Semua kolom wajib diisi (tambahan di luar profileValidation.js bersama)
      [
        ["birth_place", "profiles.birthPlace"],
        ["birth_date", "profiles.birthDate"],
        ["institution", "profiles.institution"],
        ["passport_issue_date", "profiles.passportIssueDate"],
        ["passport_expiry_date", "profiles.passportExpiryDate"],
        ["city_id", "auth.city"],
        ["category_id", "auth.category"],
      ].forEach(([name, labelKey]) => {
        if (!String(form[name] ?? "").trim() && !check.fieldErrors[name]) {
          check.fieldErrors[name] = t("validation.required", {
            field: t(labelKey),
          });
          check.hasErrors = true;
        }
      });
      // NIK wajib diisi dan harus tepat 16 digit angka
      const nikValue = String(form.nik || "").trim();
      if (!nikValue) {
        check.fieldErrors.nik = t("validation.required", {
          field: t("profiles.nik"),
        });
        check.hasErrors = true;
      } else if (!/^[0-9]{16}$/.test(nikValue)) {
        check.fieldErrors.nik = t("validation.nikDigits");
        check.hasErrors = true;
      }
      if (check.hasErrors) {
        setFieldErrors(check.fieldErrors);
        const summary = t("feedback.formValidationError");
        setError(summary);
        toast.error(summary);
        formTopRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "register") {
        // formdata bisa bawa isian teks dan berkas dalam satu kiriman.
        const payload = buildProfileFormData(form, Object.keys(initialForm), {
          documents,
        });
        await register(payload);
        toast.success(t("feedback.registerSuccess"));
      } else {
        const loggedUser = await login({
          email: form.email,
          password: form.password,
        });
        toast.success(
          t("feedback.loginSuccess", { name: loggedUser?.name || form.email }),
        );
      }
    } catch (requestError) {
      const mappedFields = extractFieldErrors(requestError, t);
      if (Object.keys(mappedFields).length > 0) {
        setFieldErrors(mappedFields);
      }
      const summary = getRequestErrorSummary(
        requestError,
        t,
        "auth.serverError",
      );
      setError(summary);
      toast.error(summary);
      formTopRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } finally {
      setLoading(false);
    }
  }

  const field = (label, name, options = {}) => {
    const fieldError = fieldErrors[name];
    const isPassword = options.type === "password";
    const resolvedType = isPassword
      ? showPassword
        ? "text"
        : "password"
      : options.type || "text";

    const inputElement = (
      <input
        className={`${fieldError ? errorInputClass : normalInputClass} ${isPassword ? "pr-10" : ""}`}
        name={name}
        type={resolvedType}
        step={options.step}
        min={options.min}
        max={options.max}
        value={form[name] ?? ""}
        onChange={change}
        required={options.required}
        minLength={options.minLength}
        maxLength={options.maxLength}
        inputMode={options.inputMode}
        pattern={options.pattern}
        placeholder={options.placeholder}
        aria-invalid={fieldError ? "true" : undefined}
        autoComplete={options.autoComplete || "off"}
      />
    );

    return (
      <label className={`${labelClass} ${options.className || ""}`} key={name}>
        <span>
          {label}
          {options.required && <span className="text-rose-600"> *</span>}
        </span>
        {options.children ? (
          options.children
        ) : isPassword ? (
          <div className="relative">
            {inputElement}
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
              }
              className="absolute inset-y-0 right-0 mt-1 flex items-center pr-3 text-slate-400 transition hover:text-[#0b2b62]"
            >
              {showPassword ? (
                <Eye className="h-4 w-4" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        ) : (
          inputElement
        )}
        {fieldError && (
          <span
            role="alert"
            className="mt-1 block text-xs font-medium text-rose-600"
          >
            {fieldError}
          </span>
        )}
      </label>
    );
  };

  const selectField = (label, name, options, placeholder, required = false) =>
    field(label, name, {
      required,
      children: (
        <select
          className={fieldErrors[name] ? errorInputClass : normalInputClass}
          name={name}
          value={form[name] ?? ""}
          onChange={change}
          required={required}
          aria-invalid={fieldErrors[name] ? "true" : undefined}
        >
          <option value="" disabled hidden>
            {placeholder}
          </option>
          {options.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      ),
    });

  const bannerMessage = error || (authNoticeKey ? t(authNoticeKey) : "");

  return (
    <main className="min-h-screen bg-[#f3f6fb] text-slate-900">
      <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-2 backdrop-blur sm:h-16 sm:flex-nowrap sm:py-0 sm:px-8">
        <a
          href="/"
          onClick={(event) => {
            event.preventDefault();
            switchMode("home");
          }}
          className="flex min-w-0 items-center gap-2 sm:gap-3"
          aria-label="KJRI China"
        >
          <img
            src={logo}
            alt="Logo Konsulat Jenderal Republik Indonesia Guangzhou"
            className="h-9 w-9 shrink-0 rounded-full object-cover sm:h-11 sm:w-11"
          />
          <span className="min-w-0">
            <span className="block truncate whitespace-nowrap text-sm font-bold leading-5 text-[#0b2b62]">
              KJRI China
            </span>
            <span className="hidden truncate text-[11px] text-slate-500 sm:block">
              {t("auth.portalSubtitle")}
            </span>
          </span>
        </a>
        <nav className="flex shrink-0 items-center gap-1.5 sm:gap-4">
          <LanguageSwitcher />
          {/* Tombol yang sedang aktif disembunyikan supaya tidak dobel */}
          {mode !== "login" && (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:text-[#0b2b62] sm:px-3 sm:py-2"
            >
              {t("auth.loginButton")}
            </button>
          )}
          {mode !== "register" && (
            <button
              type="button"
              onClick={() => switchMode("register")}
              className="whitespace-nowrap rounded-lg bg-[#0b2b62] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#081f47] sm:px-4 sm:py-2"
            >
              {t("auth.registerTitle")}
            </button>
          )}
        </nav>
      </header>

      {mode === "home" ? (
        <LandingPage
          language={language}
          onLogin={() => switchMode("login")}
          onRegister={() => switchMode("register")}
        />
      ) : mode === "login" ? (
        <IndonesiaBackdrop className="login-page flex min-h-[calc(100vh-4rem)] w-full items-center justify-center px-3 pb-16 pt-6 sm:px-4 sm:pb-32 sm:pt-10">
          <div className="login-card text-slate-900 w-full max-w-[530px] rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_28px_rgba(15,40,80,0.06)] sm:rounded-3xl sm:p-10">
            <img
              src={logo}
              alt=""
              className="login-icon mx-auto mb-3 h-20 w-20 rounded-full object-cover sm:mb-4 sm:h-24 sm:w-24"
            />
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold tracking-tight">
                {t("auth.loginTitle")}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                {t("auth.loginDescription")}
              </p>
            </div>
            <FeedbackBanner
              variant={error ? "error" : "info"}
              message={bannerMessage}
              onDismiss={() => {
                setError("");
                clearAuthNotice?.();
              }}
              className="mb-4"
            />
            <form onSubmit={submit} autoComplete="off" className="space-y-4">
              {field(t("auth.email"), "email", {
                type: "email",
                required: true,
                placeholder: "andi@example.com",
                autoComplete: "off",
              })}
              {field(t("auth.password"), "password", {
                type: "password",
                required: true,
                minLength: 8,
                placeholder: "••••••••",
                autoComplete: "new-password",
              })}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b2b62] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#081f47] disabled:opacity-60"
              >
                {loading && (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {loading ? t("auth.loading") : t("auth.loginButton")}
                </span>
              </button>
            </form>
            <p className="mt-7 text-center text-sm text-slate-500">
              {t("auth.noAccount")}{" "}
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="font-bold text-[#0b2b62] hover:underline"
              >
                {t("auth.registerLink")}
              </button>
            </p>
          </div>
          <p className="absolute inset-x-0 bottom-16 px-4 text-center text-xs drop-shadow"></p>
        </IndonesiaBackdrop>
      ) : (
        <section
          ref={formTopRef}
          className="relative mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-9"
        >
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_14px_40px_rgba(11,43,98,0.08)]">
            <div className="border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white px-4 py-4 sm:px-8 sm:py-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b2b62] text-white">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <div>
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                      {t("auth.fullRegistrationTitle")}
                    </h1>
                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                      {t("auth.fullRegistrationDescription")}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  {t("auth.haveAccount")}{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-bold text-[#0b2b62] hover:underline"
                  >
                    {t("auth.loginButton")}
                  </button>
                </p>
              </div>
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs leading-5 text-slate-700">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#0b2b62]" />
                <p>
                  <strong className="text-slate-900">
                    {t("auth.confidentialityTitle")}
                  </strong>{" "}
                  {t("auth.confidentialityNotice")}
                </p>
              </div>
            </div>
            <form
              onSubmit={submit}
              noValidate
              autoComplete="off"
              className="px-4 py-5 sm:px-8 sm:py-6"
            >
              <FeedbackBanner
                variant="error"
                message={error}
                onDismiss={() => setError("")}
                className="mb-5"
              />
              <div className="grid items-start gap-7 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                  <section>
                    <SectionHeading
                      number="1"
                      step="01"
                      icon={UserRound}
                      title={t("auth.accountSection")}
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      {field(t("auth.email"), "email", {
                        type: "email",
                        required: true,
                        placeholder: "andi@example.com",
                        className: "sm:col-span-2",
                      })}
                      {field(t("auth.password"), "password", {
                        type: "password",
                        required: true,
                        minLength: 8,
                        placeholder: t("auth.passwordHint"),
                        autoComplete: "new-password",
                      })}
                      {field(
                        t("auth.passwordConfirmation"),
                        "password_confirmation",
                        {
                          type: "password",
                          required: true,
                          minLength: 8,
                          placeholder: t("auth.passwordConfirmation"),
                          autoComplete: "new-password",
                        },
                      )}
                    </div>
                  </section>
                  <section className="border-t border-slate-100 pt-5">
                    <SectionHeading
                      number="2"
                      step="02"
                      icon={IdCard}
                      title={t("auth.identitySection")}
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      {field(t("profiles.fullName"), "name", {
                        required: true,
                        placeholder: t("auth.namePlaceholder"),
                      })}
                      {field(t("profiles.passportNumber"), "passport_number", {
                        required: true,
                        placeholder: "C9182371",
                      })}
                      {field(t("profiles.nik"), "nik", {
                        placeholder:
                          language === "id"
                            ? "Wajib 16 digit angka"
                            : "Required, 16 digits",
                        maxLength: 16,
                        minLength: 16,
                        required: true,
                        inputMode: "numeric",
                        pattern: "[0-9]{16}",
                      })}
                      {field(t("profiles.birthPlace"), "birth_place", {
                        required: true,
                        placeholder: t("auth.birthPlaceHint"),
                      })}
                      {field(t("profiles.birthDate"), "birth_date", {
                        type: "date",
                        required: true,
                        max: todayDate,
                      })}
                      {field(t("profiles.gender"), "gender", {
                        required: true,
                        children: (
                          <select
                            className={
                              fieldErrors.gender
                                ? errorInputClass
                                : normalInputClass
                            }
                            name="gender"
                            value={form.gender}
                            onChange={change}
                            required
                            aria-invalid={
                              fieldErrors.gender ? "true" : undefined
                            }
                          >
                            <option value="" disabled hidden>
                              {t("auth.selectGender")}
                            </option>
                            <option value="Laki-laki">{t("auth.male")}</option>
                            <option value="Perempuan">
                              {t("auth.female")}
                            </option>
                          </select>
                        ),
                      })}
                      {field(t("profiles.phone"), "phone", {
                        required: true,
                        placeholder: "+86 138 0013 8000",
                      })}
                      {selectField(
                        t("auth.city"),
                        "city_id",
                        cityOptions,
                        t("auth.selectCity"),
                        true,
                      )}
                      {selectField(
                        t("auth.category"),
                        "category_id",
                        categories,
                        t("auth.selectCategory"),
                        true,
                      )}
                      {field(t("profiles.occupationLabel"), "occupation", {
                        required: true,
                        placeholder: t("auth.occupationPlaceholder"),
                      })}
                      {field(t("profiles.institution"), "institution", {
                        required: true,
                        placeholder: t("auth.institutionHint"),
                        className: "sm:col-span-2",
                      })}
                    </div>
                  </section>
                  <section className="border-t border-slate-100 pt-5">
                    <SectionHeading
                      number="3"
                      step="03"
                      icon={BadgeCheck}
                      title={t("auth.visaSection")}
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      {field(
                        t("profiles.passportIssueDate"),
                        "passport_issue_date",
                        { type: "date", required: true, max: todayDate },
                      )}
                      {field(
                        t("profiles.passportExpiryDate"),
                        "passport_expiry_date",
                        { type: "date", required: true },
                      )}
                      {selectField(
                        t("auth.visaType"),
                        "visa_type_id",
                        visaTypes,
                        t("auth.selectVisa"),
                        true,
                      )}
                      {field(t("profiles.visaStart"), "visa_start_date", {
                        type: "date",
                        required: true,
                      })}
                      {field(t("profiles.visaEnd"), "visa_end_date", {
                        type: "date",
                        required: true,
                      })}
                      {field(t("profiles.country"), "country", {
                        required: true,
                        placeholder: t("auth.countryHint"),
                      })}
                    </div>
                  </section>
                  <section className="border-t border-slate-100 pt-5">
                    <SectionHeading
                      number="4"
                      step="04"
                      icon={FileText}
                      title={t("auth.documentsSection")}
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        ["passport", "passport_document", "passportDocument"],
                        ["visa", "visa_document", "visaDocument"],
                      ].map(([key, name, labelKey]) => {
                        const docError = fieldErrors[name];
                        return (
                          <div key={key}>
                            <label
                              className={`block cursor-pointer rounded-xl border border-dashed p-4 text-center transition ${
                                docError
                                  ? "border-rose-400 bg-rose-50/40"
                                  : "border-slate-300 bg-slate-50/70 hover:border-[#0b2b62] hover:bg-blue-50/40"
                              }`}
                            >
                              <input
                                type="file"
                                name={name}
                                accept=".pdf,.jpg,.jpeg,.png"
                                required
                                className="sr-only"
                                onChange={(event) => {
                                  const selected =
                                    event.target.files?.[0] || null;
                                  setDocuments((current) => ({
                                    ...current,
                                    [key]: selected,
                                  }));
                                  setFieldErrors((current) => {
                                    if (!current[name]) return current;
                                    const next = { ...current };
                                    delete next[name];
                                    return next;
                                  });
                                }}
                              />
                              <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-[#0b2b62]">
                                <FileText className="h-4 w-4" />
                              </span>
                              <span className="mt-2 block text-xs font-semibold text-slate-800">
                                {t(`auth.${labelKey}`)}{" "}
                                <span className="text-rose-600">*</span>
                              </span>
                              <span className="mt-1 block truncate text-[11px] text-slate-500">
                                {documents[key]?.name || t("auth.chooseFile")}
                              </span>
                              <span className="mt-1 block text-[10px] text-slate-400">
                                {t("auth.fileLimitHint")}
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
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
                <div className="space-y-6 border-t border-slate-100 pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                  <section>
                    <SectionHeading
                      number="5"
                      step="05"
                      icon={MapPin}
                      title={t("auth.locationSection")}
                    />
                    <p className="mb-3 text-xs leading-5 text-slate-500">
                      {t("auth.locationHint")}
                    </p>
                    <label className={labelClass}>
                      {t("auth.city")} <span className="text-rose-600">*</span>
                      <select
                        className={
                          fieldErrors.city_id
                            ? errorInputClass
                            : normalInputClass
                        }
                        name="city_id"
                        value={form.city_id}
                        onChange={change}
                        required
                      >
                        {cityOptions.map((city) => (
                          <option key={city.id} value={city.id}>
                            {city.name} ({city.province || city.name})
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="mt-3 h-56 overflow-hidden rounded-xl border border-slate-200">
                      <HomeCoordinatePickerMap
                        city={selectedCity}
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
                    <p className="mt-2 text-xs text-slate-500">
                      {t("auth.clickMapHint")}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {field(t("profiles.latitude"), "home_lat", {
                        type: "number",
                        step: "any",
                        required: true,
                        placeholder: "39.988512",
                      })}
                      {field(t("profiles.longitude"), "home_lng", {
                        type: "number",
                        step: "any",
                        required: true,
                        placeholder: "116.326745",
                      })}
                    </div>
                    {field(t("profiles.address"), "address", {
                      required: true,
                      placeholder: t("auth.addressHint"),
                      className: "mt-3",
                      children: (
                        <textarea
                          className={
                            fieldErrors.address
                              ? errorInputClass
                              : normalInputClass
                          }
                          name="address"
                          value={form.address}
                          onChange={change}
                          rows={3}
                          required
                          aria-invalid={
                            fieldErrors.address ? "true" : undefined
                          }
                          placeholder={t("auth.addressHint")}
                        />
                      ),
                    })}
                  </section>
                  <section className="border-t border-slate-100 pt-5">
                    <h3 className="mb-3 text-sm font-bold text-slate-900">
                      {t("auth.emergencySection")}
                    </h3>
                    <div className="grid gap-3">
                      {field(
                        t("profiles.emergencyContactName"),
                        "emergency_contact_name",
                        { required: true },
                      )}
                      {field(
                        t("profiles.emergencyContactPhone"),
                        "emergency_contact_phone",
                        { required: true, placeholder: "+62 812-3456-7890" },
                      )}
                      {field(
                        t("profiles.emergencyContactAddress"),
                        "emergency_contact_address",
                        { required: true },
                      )}
                    </div>
                  </section>
                </div>
              </div>
              <div className="mt-6 flex flex-col gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <label className="flex items-start gap-2.5 text-xs leading-5 text-slate-600">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(event) => {
                        setAgreed(event.target.checked);
                        setFieldErrors((current) => {
                          if (!current.agreement) return current;
                          const next = { ...current };
                          delete next.agreement;
                          return next;
                        });
                      }}
                      required
                      className="mt-0.5 rounded border-slate-300 text-[#0b2b62] focus:ring-[#0b2b62]"
                    />
                    <span>{t("auth.agreement")}</span>
                  </label>
                  {fieldErrors.agreement && (
                    <p
                      role="alert"
                      className="mt-1 text-xs font-medium text-rose-600"
                    >
                      {fieldErrors.agreement}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0b2b62] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#081f47] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                >
                  {loading && (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {loading
                      ? t("auth.loading")
                      : t("auth.completeRegistration")}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </section>
      )}
    </main>
  );
}
