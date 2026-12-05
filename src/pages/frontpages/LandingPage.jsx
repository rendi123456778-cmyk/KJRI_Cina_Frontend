import { useState } from "react";
import { ArrowRight, FileText, MapPin, UserRound } from "lucide-react";
import IndonesiaBackdrop from "../../components/common/IndonesiaBackdrop.jsx";
import logo from "../../assets/logo-kjri.jpg";

const content = {
  id: {
    badge: "Selamat Datang di Portal WNI",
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
      ["Paspor & visa", "Isi nomor serta masa berlaku, lalu unggah berkas PDF, JPG, atau PNG (maks. 5 MB)."],
      ["Alamat di China", "Pilih kota, isi alamat, dan tandai lokasi tempat tinggalmu."],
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
      ["Personal data", "Prepare your email, password, ID number, and personal details."],
      ["Passport & visa", "Enter numbers and validity, then upload PDF, JPG, or PNG files (max 5 MB)."],
      ["Address in China", "Choose your city, enter your address, and pin your home."],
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
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-28 pt-14 sm:px-8 lg:grid-cols-2">
          <div className="fade-up">
            <p className="inline-block rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold backdrop-blur">{c.badge}</p>
            <h1 className="mt-5 text-4xl font-bold leading-tight drop-shadow sm:text-5xl">{c.title}</h1>
            <p className="mt-4 max-w-xl text-base leading-7 drop-shadow">{c.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={onRegister} className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#0b2b62] transition hover:-translate-y-1 hover:shadow-lg">
                {c.register}
              </button>
              <button type="button" onClick={onLogin} className="rounded-xl border border-white/60 bg-black/20 px-6 py-3 text-sm font-bold backdrop-blur transition hover:-translate-y-1 hover:bg-white/20">
                {c.login}
              </button>
            </div>
          </div>
          <div className="floating mx-auto w-full max-w-sm rounded-3xl bg-white/95 p-7 text-slate-800 shadow-2xl">
            <img src={logo} alt="Logo Konsulat Jenderal Republik Indonesia Guangzhou" className="mx-auto h-28 w-28 rounded-full object-cover transition duration-500 hover:rotate-6 hover:scale-110" />
            <p className="mt-4 text-center text-lg font-bold">{c.card}</p>
            <ul className="mt-5 space-y-3">
              {c.cardRows.map((row, i) => {
                const Icon = icons[i];
                return (
                  <li key={row} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm font-semibold transition hover:translate-x-2 hover:bg-blue-50">
                    <Icon className="h-4 w-4 text-[#0b2b62]" aria-hidden="true" />
                    {row}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </IndonesiaBackdrop>

      <IndonesiaBackdrop className="py-16 pb-28" interval={7500}>
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-8">
          <h2 className="text-3xl font-bold drop-shadow">{c.joinTitle}</h2>
          <p className="mt-2 drop-shadow">{c.joinLead}</p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {c.steps.map(([title], i) => {
              const Icon = icons[i];
              return (
                <button
                  key={title}
                  type="button"
                  aria-pressed={i === step}
                  onClick={() => setStep(i)}
                  className={`flex flex-col items-center gap-2 rounded-2xl p-3 text-xs font-bold transition duration-300 hover:-translate-y-1 sm:text-sm ${i === step ? "scale-105 bg-white text-[#0b2b62] shadow-xl" : "bg-black/40 backdrop-blur hover:bg-black/60"}`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                  {title}
                </button>
              );
            })}
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/30">
            <div className="h-full rounded-full bg-amber-300 transition-all duration-500" style={{ width: `${((step + 1) / c.steps.length) * 100}%` }} />
          </div>
          <div key={step} className="fade-up mt-5 rounded-3xl bg-white/95 p-6 text-slate-800 shadow-2xl">
            <StepIcon className="floating mx-auto h-12 w-12 text-[#0b2b62]" aria-hidden="true" />
            <p className="mt-3 text-sm leading-6">{c.steps[step][1]}</p>
            <button
              type="button"
              onClick={() => (step < c.steps.length - 1 ? setStep(step + 1) : onRegister())}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0b2b62] px-6 py-3 text-sm font-bold text-white transition hover:-translate-y-1 hover:shadow-lg"
            >
              {step < c.steps.length - 1 ? c.next : c.start}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </IndonesiaBackdrop>

      <footer className="border-t border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
        KJRI China  {c.disclaimer}
      </footer>
    </>
  );
}
