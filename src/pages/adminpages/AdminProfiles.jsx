import { useEffect, useState } from "react";
import api from "../../utils/api";
import { categories, cities, formatDate, getVisaStatus, visaTypes } from "../../utils/catalog.js";

const emptyForm = { name: "", email: "", password: "", city_id: "1", category_id: "1", visa_type_id: "", gender: "", occupation: "", visa_start_date: "", visa_end_date: "", home_lat: "", home_lng: "" };

function Field({ label, name, value, onChange, children, type = "text", required = false }) {
  return <label className="block text-sm"><span className="mb-1.5 block font-medium text-slate-700">{label}{required && <span className="text-rose-600"> *</span>}</span>{children || <input name={name} type={type} required={required} value={value ?? ""} onChange={onChange} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b2b62] focus:ring-2 focus:ring-blue-100" />}</label>;
}

export default function AdminProfiles() {
  const [filters, setFilters] = useState({ search: "", city_id: "", category_id: "", visa_type_id: "", visa_status: "" });
  const [profiles, setProfiles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving] = useState(false);

  async function loadProfiles(page = 1, currentFilters = filters) {
    setLoading(true); setError("");
    try {
      const params = Object.fromEntries(Object.entries(currentFilters).filter(([, value]) => value !== ""));
      const response = await api.get("/admin/profiles", { params: { ...params, page } });
      setProfiles(response.data.data?.data ?? []);
      setPagination(response.data.data ?? null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Daftar WNI gagal dimuat.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    api.get("/admin/profiles").then((response) => {
      if (!active) return;
      setProfiles(response.data.data?.data ?? []);
      setPagination(response.data.data ?? null);
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message || "Daftar WNI gagal dimuat.");
    }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function openCreate() { setEditing(null); setForm(emptyForm); setSelectedFile(null); setFormOpen(true); }

  function openEdit(profile) {
    setEditing(profile);
    setForm({ name: profile.user?.name || "", email: profile.user?.email || "", password: "", city_id: String(profile.city_id), category_id: String(profile.category_id), visa_type_id: profile.visa_type_id ? String(profile.visa_type_id) : "", gender: profile.gender || "", occupation: profile.occupation || "", visa_start_date: profile.visa_start_date || "", visa_end_date: profile.visa_end_date || "", home_lat: profile.home_lat || "", home_lng: profile.home_lng || "" });
    setSelectedFile(null); setFormOpen(true);
  }

  async function submitForm(event) {
    event.preventDefault(); setSaving(true); setError("");
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => { if (value !== "" && (key !== "password" || !editing)) body.append(key, value); });
    if (selectedFile) body.append("visa_document", selectedFile);
    try {
      if (editing) { body.append("_method", "PUT"); await api.post(`/admin/profiles/${editing.id}`, body); }
      else await api.post("/admin/profiles", body);
      setFormOpen(false); await loadProfiles(pagination?.current_page || 1);
    } catch (requestError) {
      const messages = requestError.response?.data?.errors;
      setError(messages ? Object.values(messages).flat().join(" ") : requestError.response?.data?.message || "Profil gagal disimpan.");
    } finally { setSaving(false); }
  }

  async function showDetail(profile) {
    try { const response = await api.get(`/admin/profiles/${profile.id}`); setDetail(response.data.data); }
    catch (requestError) { setError(requestError.response?.data?.message || "Detail profil tidak dapat dibuka."); }
  }

  async function deleteProfile(profile) {
    if (!window.confirm(`Hapus akun dan profil ${profile.user?.name || "ini"}?`)) return;
    try { await api.delete(`/admin/profiles/${profile.id}`); await loadProfiles(pagination?.current_page || 1); }
    catch (requestError) { setError(requestError.response?.data?.message || "Profil gagal dihapus."); }
  }

  async function downloadDocument(profile) {
    try {
      const response = await api.get(`/admin/profiles/${profile.id}/visa-document`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data); const link = document.createElement("a");
      link.href = url; link.download = `visa-wni-${profile.id}`; link.click(); URL.revokeObjectURL(url);
    } catch (requestError) { setError(requestError.response?.data?.message || "Berkas visa tidak dapat diunduh."); }
  }

  async function exportCsv() {
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ""));
      const response = await api.get("/admin/profiles/export", { params, responseType: "blob" });
      const url = URL.createObjectURL(response.data); const link = document.createElement("a");
      link.href = url; link.download = "data-wni.csv"; link.click(); URL.revokeObjectURL(url);
    } catch (requestError) { setError(requestError.response?.data?.message || "Ekspor CSV gagal."); }
  }

  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs text-slate-500">Dashboard / Data WNI</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Data master WNI</h1><p className="mt-1 text-sm text-slate-500">Cari, periksa, dan kelola profil yang sudah terdaftar.</p></div><div className="flex gap-2"><button type="button" onClick={exportCsv} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Ekspor CSV</button><button type="button" onClick={openCreate} className="rounded-lg bg-[#0b2b62] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14408d]">+ Tambah WNI</button></div></header>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <form className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" onSubmit={(event) => { event.preventDefault(); loadProfiles(1); }}>
        <input aria-label="Cari nama WNI" placeholder="Cari nama WNI..." value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0b2b62] focus:outline-none" />
        <select aria-label="Filter kota" value={filters.city_id} onChange={(event) => setFilters({ ...filters, city_id: event.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Semua kota</option>{cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}</select>
        <select aria-label="Filter kategori" value={filters.category_id} onChange={(event) => setFilters({ ...filters, category_id: event.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Semua kategori</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        <select aria-label="Filter jenis visa" value={filters.visa_type_id} onChange={(event) => setFilters({ ...filters, visa_type_id: event.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Semua visa</option>{visaTypes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        <div className="flex gap-2"><select aria-label="Filter status visa" value={filters.visa_status} onChange={(event) => setFilters({ ...filters, visa_status: event.target.value })} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Semua status</option><option value="active">Berlaku</option><option value="expiring">Segera berakhir</option><option value="expired">Kedaluwarsa</option></select><button className="rounded-lg bg-[#0b2b62] px-4 text-sm font-semibold text-white">Cari</button></div>
      </form>
    </section>

    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Nama / Email</th><th className="px-4 py-3">Kota</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">Jenis visa</th><th className="px-4 py-3">Berakhir</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">
        {profiles.map((profile) => { const status = getVisaStatus(profile.visa_end_date); return <tr key={profile.id} className="hover:bg-slate-50"><td className="px-4 py-3"><button type="button" onClick={() => showDetail(profile)} className="font-semibold text-[#0b2b62] hover:underline">{profile.user?.name}</button><p className="mt-0.5 text-xs text-slate-500">{profile.user?.email}</p></td><td className="px-4 py-3">{profile.city?.name || "—"}</td><td className="px-4 py-3">{profile.category?.name || "—"}</td><td className="px-4 py-3">{profile.visa_type?.name || "—"}</td><td className="px-4 py-3">{formatDate(profile.visa_end_date)}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.tone === "danger" ? "bg-rose-50 text-rose-700" : status.tone === "warning" ? "bg-amber-50 text-amber-800" : status.tone === "success" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{status.label}</span></td><td className="px-4 py-3"><div className="flex gap-2"><button type="button" onClick={() => openEdit(profile)} className="font-semibold text-[#0b2b62] hover:underline">Edit</button>{profile.has_visa_document && <button type="button" onClick={() => downloadDocument(profile)} className="font-semibold text-slate-600 hover:underline">Berkas</button>}<button type="button" onClick={() => deleteProfile(profile)} className="font-semibold text-rose-700 hover:underline">Hapus</button></div></td></tr>; })}
        {!loading && profiles.length === 0 && <tr><td colSpan="7" className="px-4 py-12 text-center text-slate-500">Belum ada data yang cocok.</td></tr>}
      </tbody></table></div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500"><span>{loading ? "Memuat data..." : `${pagination?.from ?? 0}–${pagination?.to ?? 0} dari ${pagination?.total ?? 0} profil`}</span><div className="flex gap-2"><button type="button" disabled={!pagination?.prev_page_url || loading} onClick={() => loadProfiles(pagination.current_page - 1)} className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-40">Sebelumnya</button><button type="button" disabled={!pagination?.next_page_url || loading} onClick={() => loadProfiles(pagination.current_page + 1)} className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-40">Berikutnya</button></div></footer>
    </section>

    {formOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"><section role="dialog" aria-modal="true" aria-labelledby="profile-form-title" className="max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-[#14408d]">Manajemen profil</p><h2 id="profile-form-title" className="mt-1 text-xl font-bold">{editing ? "Edit data WNI" : "Tambah WNI baru"}</h2></div><button type="button" onClick={() => setFormOpen(false)} aria-label="Tutup" className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100">×</button></div>
      <p className="mt-2 rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-900">Form ini hanya berisi data yang sudah didukung API Laravel saat ini. Data NIK dan paspor belum dimasukkan ke backend.</p>
      <form onSubmit={submitForm} className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Nama lengkap" name="name" value={form.name} onChange={updateForm} required /><Field label="Email" name="email" value={form.email} onChange={updateForm} type="email" required />{!editing && <Field label="Kata sandi awal" name="password" value={form.password} onChange={updateForm} type="password" required />}
        <Field label="Kota" name="city_id" value={form.city_id} onChange={updateForm}><select name="city_id" value={form.city_id} onChange={updateForm} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm">{cities.map((city) => <option value={city.id} key={city.id}>{city.name}</option>)}</select></Field>
        <Field label="Kategori" name="category_id" value={form.category_id} onChange={updateForm}><select name="category_id" value={form.category_id} onChange={updateForm} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm">{categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></Field>
        <Field label="Jenis visa" name="visa_type_id" value={form.visa_type_id} onChange={updateForm}><select name="visa_type_id" value={form.visa_type_id} onChange={updateForm} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Belum dipilih</option>{visaTypes.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></Field>
        <Field label="Jenis kelamin" name="gender" value={form.gender} onChange={updateForm}><select name="gender" value={form.gender} onChange={updateForm} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Belum dipilih</option><option>Perempuan</option><option>Laki-laki</option></select></Field>
        <Field label="Pekerjaan / pendidikan" name="occupation" value={form.occupation} onChange={updateForm} /><Field label="Visa mulai" name="visa_start_date" value={form.visa_start_date} onChange={updateForm} type="date" /><Field label="Visa berakhir" name="visa_end_date" value={form.visa_end_date} onChange={updateForm} type="date" />
        <Field label="Latitude rumah (khusus admin)" name="home_lat" value={form.home_lat} onChange={updateForm} type="number" /><Field label="Longitude rumah (khusus admin)" name="home_lng" value={form.home_lng} onChange={updateForm} type="number" />
      <label className="block text-sm sm:col-span-2"><span className="mb-1.5 block font-medium text-slate-700">Dokumen visa (PDF/JPG/PNG, maks. 5 MB)</span><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setSelectedFile(event.target.files?.[0] || null)} className="block w-full rounded-lg border border-slate-300 p-2 text-sm" /></label>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2"><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm">Batal</button><button disabled={saving} className="rounded-lg bg-[#0b2b62] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan data"}</button></div>
      </form></section></div>}

    {detail && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3"><section role="dialog" aria-modal="true" aria-labelledby="profile-detail-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase text-[#14408d]">Detail profil admin</p><h2 id="profile-detail-title" className="mt-1 text-xl font-bold">{detail.user?.name}</h2></div><button onClick={() => setDetail(null)} className="text-2xl text-slate-500" aria-label="Tutup">×</button></div><dl className="mt-5 grid grid-cols-2 gap-4 text-sm">{[["Email", detail.user?.email], ["Kota", detail.city?.name], ["Kategori", detail.category?.name], ["Jenis visa", detail.visa_type?.name], ["Pekerjaan", detail.occupation], ["Jenis kelamin", detail.gender], ["Visa mulai", formatDate(detail.visa_start_date)], ["Visa berakhir", formatDate(detail.visa_end_date)], ["Latitude rumah", detail.home_lat], ["Longitude rumah", detail.home_lng]].map(([label, value]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words font-medium">{value || "Belum diisi"}</dd></div>)}</dl><div className="mt-6 flex justify-end"><button onClick={() => setDetail(null)} className="rounded-lg bg-[#0b2b62] px-4 py-2 text-sm font-semibold text-white">Tutup</button></div></section></div>}
  </div>;
}

