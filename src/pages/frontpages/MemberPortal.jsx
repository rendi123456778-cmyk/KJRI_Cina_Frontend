import { useEffect, useState } from "react";
import api from "../../utils/api.js";
import { categories, cities, formatDate, visaTypes } from "../../utils/catalog.js";
import ChinaMapIllustration from "../../components/ChinaMapIllustration.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import LanguageSwitcher from "../../components/common/LanguageSwitcher.jsx";

const empty = { city_id: "", category_id: "", visa_type_id: "", gender: "", occupation: "", visa_start_date: "", visa_end_date: "", home_lat: "", home_lng: "" };

export default function MemberPortal({ user, onLogout }) {
  const { t } = useLanguage();
  const [profile, setProfile] = useState(empty);
  const [citySummary, setCitySummary] = useState([]);
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get("/my-profile").then((response) => {
      const data = response.data.data;
      setProfile(data); setForm({ ...empty, ...data, city_id: String(data.city_id), category_id: String(data.category_id), visa_type_id: data.visa_type_id ? String(data.visa_type_id) : "", home_lat: data.home_lat ?? "", home_lng: data.home_lng ?? "" });
    }).catch((requestError) => setError(requestError.response?.data?.message || "Profil gagal dimuat."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api.get("/map/cities").then((response) => setCitySummary(response.data.data ?? [])).catch(() => setCitySummary([]));
  }, []);

  function change(event) { setForm((current) => ({ ...current, [event.target.name]: event.target.value })); }

  async function save(event) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const response = await api.put("/my-profile", { ...form, visa_type_id: form.visa_type_id || null, home_lat: form.home_lat || null, home_lng: form.home_lng || null });
      setProfile(response.data.data); setMessage("Perubahan profil berhasil disimpan.");
    } catch (requestError) {
      const validation = requestError.response?.data?.errors;
      setError(validation ? Object.values(validation).flat().join(" ") : requestError.response?.data?.message || "Profil gagal disimpan.");
    } finally { setSaving(false); }
  }

  return <main className="min-h-screen bg-slate-100 text-slate-900">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b2b62] font-bold text-white">K</div><div><p className="text-sm font-bold">{t("member.portal")}</p><p className="text-xs text-slate-500">{t("member.profileAndDistribution")}</p></div></div><LanguageSwitcher className="mr-2" /><button type="button" onClick={onLogout} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">{t("common.logout")}</button></div></header>
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-7 sm:px-6">
      <section><p className="text-xs text-slate-500">Portal WNI / Profil saya</p><h1 className="mt-1 text-2xl font-bold">Halo, {user?.name}</h1><p className="mt-1 text-sm text-slate-500">{t("member.profileDescription")}</p></section>
      <section className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-5"><article className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-[#14408d]">{t("member.accountInfo")}</p><h2 className="mt-1 text-lg font-semibold">Data akun</h2><dl className="mt-5 space-y-4 text-sm"><div><dt className="text-xs text-slate-500">Nama</dt><dd className="mt-1 font-medium">{user?.name}</dd></div><div><dt className="text-xs text-slate-500">Email</dt><dd className="mt-1 font-medium">{user?.email}</dd></div><div><dt className="text-xs text-slate-500">Kota domisili</dt><dd className="mt-1 font-medium">{profile.city?.name || "Belum diisi"}</dd></div><div><dt className="text-xs text-slate-500">Status visa</dt><dd className="mt-1 font-medium">{profile.visa_type?.name || "Belum diisi"} · berakhir {formatDate(profile.visa_end_date)}</dd></div></dl></article><article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-[#14408d]">Peta sebaran publik WNI</p><h2 className="mt-1 text-base font-semibold">Jumlah per kota</h2><p className="mt-1 text-xs text-slate-500">Peta ini hanya menunjukkan agregasi, bukan rumah warga.</p>{citySummary.length > 0 ? <ChinaMapIllustration cities={citySummary} className="mt-4 h-48" /> : <p className="mt-4 rounded-lg bg-slate-50 p-4 text-xs text-slate-500">Ringkasan peta belum tersedia.</p>}</article></div>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div><p className="text-xs font-semibold uppercase tracking-wide text-[#14408d]">{t("member.profileData")}</p><h2 className="mt-1 text-lg font-semibold">{t("member.updateProfile")}</h2><p className="mt-1 text-xs text-slate-500">Hanya profilmu sendiri yang dapat kamu ubah.</p></div>
          {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{message && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
          {loading ? <p className="py-10 text-sm text-slate-500">Memuat profil...</p> : <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm"><span className="mb-1.5 block font-medium">Kota</span><select name="city_id" value={form.city_id} onChange={change} required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">{cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}</select></label>
            <label className="text-sm"><span className="mb-1.5 block font-medium">Kategori</span><select name="category_id" value={form.category_id} onChange={change} required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="text-sm"><span className="mb-1.5 block font-medium">Jenis visa</span><select name="visa_type_id" value={form.visa_type_id} onChange={change} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"><option value="">Belum diisi</option>{visaTypes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="text-sm"><span className="mb-1.5 block font-medium">Jenis kelamin</span><select name="gender" value={form.gender || ""} onChange={change} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"><option value="">Belum diisi</option><option>Perempuan</option><option>Laki-laki</option></select></label>
            <label className="text-sm sm:col-span-2"><span className="mb-1.5 block font-medium">Pekerjaan / pendidikan</span><input name="occupation" value={form.occupation || ""} onChange={change} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
            <label className="text-sm"><span className="mb-1.5 block font-medium">Visa mulai</span><input type="date" name="visa_start_date" value={form.visa_start_date || ""} onChange={change} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
            <label className="text-sm"><span className="mb-1.5 block font-medium">Visa berakhir</span><input type="date" name="visa_end_date" value={form.visa_end_date || ""} onChange={change} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
            <fieldset className="grid gap-4 rounded-lg border border-slate-200 p-4 sm:col-span-2 sm:grid-cols-2"><legend className="px-1 text-xs font-semibold text-slate-600">Koordinat rumah (opsional)</legend><label className="text-sm"><span className="mb-1.5 block font-medium">Latitude</span><input type="number" step="any" name="home_lat" value={form.home_lat} onChange={change} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label><label className="text-sm"><span className="mb-1.5 block font-medium">Longitude</span><input type="number" step="any" name="home_lng" value={form.home_lng} onChange={change} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label><p className="text-xs leading-5 text-slate-500 sm:col-span-2">Koordinat rumah hanya dapat ditinjau admin. Peta WNI menampilkan agregasi kota.</p></fieldset>
            <div className="flex justify-end sm:col-span-2"><button disabled={saving} className="rounded-lg bg-[#0b2b62] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14408d] disabled:opacity-60">{saving ? t("member.saving") : t("member.saveChanges")}</button></div>
          </form>}
        </article>
      </section>
    </div>
  </main>;
}


