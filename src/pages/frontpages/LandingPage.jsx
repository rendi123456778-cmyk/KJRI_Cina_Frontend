import { useState } from "react";
import { ArrowRight, FileText, MapPin, UserRound } from "lucide-react";
import IndonesiaBackdrop from "../../components/common/IndonesiaBackdrop.jsx";
import logo from "../../assets/logo-kjri.jpg";

const content = {
  id: {
    title: "Jauh di negeri orang, tetap dekat dengan Indonesia",
    lead: "Halo, Sahabat Nusantara! Catatkan dirimu dan jaga data paspor serta visamu dalam satu portal.",
    register: "Daftar WNI Baru",
    login: "Masuk ke Sistem",
    card: "Profil WNI",
    cardRows: ["Data identitas", "Paspor dan visa", "Lokasi tempat tinggal"],
    joinTitle: "Yuk, Daftar Sekarang",
    joinLead: "Pilih tiap langkah untuk melihat apa yang perlu disiapkan.",
    steps: [
      ["Data diri", "Siapkan email, kata sandi, NIK, dan identitas pribadimu."],
      [
        "Paspor & visa",
        "Isi nomor serta masa berlaku, lalu unggah berkas PDF, JPG, atau PNG (maks. 5 MB).",
      ],
      [
        "Alamat di China",
        "Pilih kota, isi alamat, dan tandai lokasi tempat tinggalmu.",
      ],
    ],
    next: "Langkah berikutnya",
    start: "Mulai Daftar",
  },
  en: {
    badge: "Welcome to the Citizen Portal",
    title: "Far from home, still close to Indonesia",
    lead: "Hello, friend of the archipelago! Register and keep your passport and visa records in one portal.",
    register: "Register as New Citizen",
    login: "Sign In",
    card: "Citizen Profile",
    cardRows: ["Identity data", "Passport and visa", "Home location"],
    joinTitle: "Register Today",
    joinLead: "Select each step to see what you need.",
    steps: [
      [
        "Personal data",
        "Prepare your email, password, ID number, and personal details.",
      ],
      [
        "Passport & visa",
        "Enter numbers and validity, then upload PDF, JPG, or PNG files (max 5 MB).",
      ],
      [
        "Address in China",
        "Choose your city, enter your address, and pin your home.",
      ],
    ],
    next: "Next step",
    start: "Start Registration",
  },
};

const icons = [UserRound, FileText, MapPin];

export default function LandingPage({ language, onLogin, onRegister }) {
  const c = content[language] ?? content.id;
  const [step, setStep] = useState(0);
  const StepIcon = icons[step];

  return (
    <>
      <IndonesiaBackdrop className="flex min-h-[calc(100vh-4rem)] items-center">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pb-16 pt-10 sm:gap-10 sm:px-8 sm:pb-24 sm:pt-14 lg:grid-cols-2">
          <div className="fade-up text-center lg:text-left">
            <h1 className="text-3xl font-bold leading-tight tracking-tight drop-shadow sm:text-4xl lg:text-5xl">
              {c.title}
            </h1>
            <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-white/95 drop-shadow sm:mt-4 sm:text-base sm:leading-7 lg:mx-0">
              {c.lead}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:justify-center lg:justify-start">
              <button
                type="button"
                onClick={onRegister}
                className="w-full touch-manipulation rounded-lg bg-white px-6 py-3.5 text-sm font-bold text-[#0b2b62] shadow-md transition duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] sm:w-auto sm:py-3"
              >
                {c.register}
              </button>
              <button
                type="button"
                onClick={onLogin}
                className="w-full touch-manipulation rounded-lg border border-white/60 bg-black/25 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:bg-white/20 active:scale-[0.98] sm:w-auto sm:py-3"
              >
                {c.login}
              </button>
            </div>
          </div>

          <div className="floating mx-auto w-full max-w-sm rounded-2xl border border-white/40 bg-white/95 p-5 text-slate-800 shadow-2xl sm:p-7">
            <img
              src={logo}
              alt="Logo Konsulat Jenderal Republik Indonesia Guangzhou"
              className="mx-auto h-20 w-20 rounded-full object-cover shadow-sm transition duration-300 hover:scale-105 active:scale-95 sm:h-24 sm:w-24"
            />
            <p className="mt-3.5 text-center text-base font-bold text-slate-900 sm:mt-4 sm:text-lg">
              {c.card}
            </p>
            <ul className="mt-4 space-y-2.5 sm:mt-5 sm:space-y-3">
              {c.cardRows.map((row, i) => {
                const Icon = icons[i];
                return (
                  <li
                    key={row}
                    className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/90 p-3 text-xs font-semibold text-slate-700 transition duration-200 hover:border-blue-100 hover:bg-blue-50/70 active:scale-[0.99] sm:text-sm"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-[#0b2b62] shadow-xs">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    {row}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </IndonesiaBackdrop>

      <IndonesiaBackdrop className="py-12 pb-16 sm:py-16 sm:pb-24" interval={7500}>
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-8">
          <h2 className="text-2xl font-bold drop-shadow sm:text-3xl">
            {c.joinTitle}
          </h2>
          <p className="mt-1.5 text-sm text-white/90 drop-shadow sm:mt-2 sm:text-base">
            {c.joinLead}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2 sm:mt-8 sm:gap-3">
            {c.steps.map(([title], i) => {
              const Icon = icons[i];
              const isActive = i === step;
              return (
                <button
                  key={title}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setStep(i)}
                  className={`flex touch-manipulation flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-[11px] font-bold leading-tight transition duration-200 active:scale-95 sm:gap-2 sm:p-3.5 sm:text-sm ${
                    isActive
                      ? "bg-white text-[#0b2b62] shadow-lg ring-2 ring-white/80"
                      : "bg-black/40 text-white/90 backdrop-blur-sm hover:bg-black/55"
                  }`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                  <span className="line-clamp-2">{title}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-white/30 sm:mt-4 sm:h-2">
            <div
              className="h-full rounded-full bg-amber-300 transition-all duration-300 ease-out"
              style={{ width: `${((step + 1) / c.steps.length) * 100}%` }}
            />
          </div>

          <div
            key={step}
            className="fade-up mt-4 rounded-2xl border border-white/40 bg-white/95 p-5 text-slate-800 shadow-2xl sm:mt-5 sm:p-7"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-[#0b2b62] sm:h-14 sm:w-14">
              <StepIcon className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
            </div>
            <p className="mx-auto mt-3.5 max-w-md text-sm leading-6 text-slate-700 sm:mt-4 sm:text-base">
              {c.steps[step][1]}
            </p>
            <button
              type="button"
              onClick={() =>
                step < c.steps.length - 1 ? setStep(step + 1) : onRegister()
              }
              className="mt-5 inline-flex w-full touch-manipulation items-center justify-center gap-2 rounded-lg bg-[#0b2b62] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition duration-200 hover:bg-[#14408d] hover:shadow-md active:scale-[0.98] sm:w-auto sm:py-3"
            >
              {step < c.steps.length - 1 ? c.next : c.start}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </IndonesiaBackdrop>

      <footer className="border-t border-slate-200 bg-white px-4 py-6 text-slate-600 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2.5 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-sm font-bold text-[#0b2b62]">
              KJRI China · Sistem Pendataan WNI
            </p>
            {c.disclaimer && (
              <p className="mt-0.5 text-xs text-slate-500">{c.disclaimer}</p>
            )}
          </div>
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Konsulat Jenderal Republik Indonesia di
            Tiongkok
          </p>
        </div>
      </footer>
    </>
  );
}