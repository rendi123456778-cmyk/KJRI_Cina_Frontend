import { useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import LanguageSwitcher from "../../components/common/LanguageSwitcher.jsx";
import { categories, cities, visaTypes } from "../../utils/catalog.js";

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
      <path d="M12 3 19 6v5c0 4.6-2.9 8-7 10-4.1-2-7-5.4-7-10V6l7-3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const fieldClass = "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-800 focus:ring-2 focus:ring-blue-100";
const labelClass = "block text-sm font-medium text-slate-700";

export default function AuthPage() {
  const { login, register } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", password_confirmation: "", name: "", city_id: "1", category_id: "1", visa_type_id: "", gender: "", occupation: "", visa_start_date: "", visa_end_date: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "register") await register(form);
      else await login({ email: form.email, password: form.password });
    } catch (requestError) {
      const validation = requestError.response?.data?.errors;
      setError(validation ? Object.values(validation).flat().join(" ") : requestError.response?.data?.message || "Tidak dapat menghubungi server Laravel.");
    } finally {
      setLoading(false);
    }
  }

  const registerField = (label, name, options = {}) => (
    <label className={labelClass} key={name}>
      {label}
      {options.choices ? (
        <select className={fieldClass} name={name} value={form[name]} onChange={change} required={options.required}>
          {options.choices.map((item) => <option key={item.value ?? item.id ?? item} value={item.value ?? item.id ?? item}>{item.label ?? item.name ?? item}</option>)}
        </select>
      ) : (
        <input className={fieldClass} name={name} type={options.type || "text"} value={form[name]} onChange={change} required={options.required} minLength={options.minLength} placeholder={options.placeholder} />
      )}
    </label>
  );

  return (
    <main className="min-h-screen bg-[#f3f6fb] text-slate-900">
      <header className="flex h-[66px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
        <a href="/" className="flex items-center gap-3" aria-label="KJRI China">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0b2b62] text-white"><ShieldIcon /></span>
          <span><span className="block text-sm font-bold leading-5">KJRI China</span><span className="block text-[11px] text-slate-500">Sistem Pendataan WNI</span></span>
        </a>
        <nav className="flex items-center gap-3 sm:gap-5">
          <LanguageSwitcher />
          <button type="button" onClick={() => setMode("login")} className={`text-xs font-semibold ${mode === "login" ? "text-[#0b2b62]" : "text-slate-500 hover:text-[#0b2b62]"}`}>{t("auth.loginButton")}</button>
          <button type="button" onClick={() => setMode("register")} className="rounded-full bg-[#0b2b62] px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-900">{t("auth.registerTitle")}</button>
        </nav>
      </header>

      <section className="mx-auto flex w-full max-w-5xl justify-center px-4 pb-12 pt-8 sm:pt-10">
        <div className="w-full max-w-[430px] rounded-2xl border border-blue-200 bg-white px-6 py-7 shadow-[0_8px_28px_rgba(15,40,80,0.06)] sm:px-8 sm:py-8">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0b2b62]"><ShieldIcon /></div>
          <div className="mb-6 text-center">
            <h1 className="text-xl font-bold tracking-tight">{mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}</h1>
            <p className="mt-1.5 text-xs leading-5 text-slate-500">{mode === "login" ? t("auth.loginDescription") : t("auth.registerDescription")}</p>
          </div>

          {error && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

          <form onSubmit={submit} className="grid gap-3.5 sm:grid-cols-2">
            {mode === "register" && <div className="sm:col-span-2">{registerField(t("auth.name"), "name", { required: true, placeholder: t("auth.name") })}</div>}
            <div className="sm:col-span-2">{registerField(t("auth.email"), "email", { type: "email", required: true, placeholder: "andi@example.com" })}</div>
            <div className={mode === "login" ? "sm:col-span-2" : ""}>{registerField(t("auth.password"), "password", { type: "password", required: true, placeholder: "••••••••", minLength: 8 })}</div>
            {mode === "register" && <>{registerField(t("auth.passwordConfirmation"), "password_confirmation", { type: "password", required: true, placeholder: "••••••••" })}{registerField(t("auth.city"), "city_id", { required: true, choices: cities })}{registerField(t("auth.category"), "category_id", { required: true, choices: categories })}{registerField(t("auth.visaType"), "visa_type_id", { choices: [{ id: "", name: t("auth.selectVisa") }, ...visaTypes] })}{registerField(t("auth.occupation"), "occupation", { placeholder: t("auth.occupationPlaceholder") })}</>}
            <button type="submit" disabled={loading} className="mt-1 w-full rounded-lg bg-[#0b2b62] px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-wait disabled:opacity-60 sm:col-span-2">
              {loading ? t("auth.loading") : mode === "login" ? t("auth.loginButton") : t("auth.registerButton")}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            {mode === "login" ? <>{t("auth.noAccount")} <button type="button" onClick={() => setMode("register")} className="font-semibold text-[#0b2b62] hover:underline">{t("auth.registerLink")}</button></> : <>{t("auth.haveAccount")} <button type="button" onClick={() => setMode("login")} className="font-semibold text-[#0b2b62] hover:underline">{t("auth.loginButton")}</button></>}
          </p>
        </div>
      </section>
    </main>
  );
}
