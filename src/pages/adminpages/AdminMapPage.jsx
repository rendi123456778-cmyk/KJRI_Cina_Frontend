import { useEffect, useState } from "react";
import api from "../../utils/api";

export default function AdminMapPage() {
  const [cities, setCities] = useState([]);
  const [cityId, setCityId] = useState("");
  const [pins, setPins] = useState([]);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/map/cities").then((response) => {
      const list = response.data.data ?? [];
      setCities(list);
      setCityId(String(list.find((city) => city.wni_count > 0)?.id ?? list[0]?.id ?? ""));
    }).catch((requestError) => setError(requestError.response?.data?.message || "Daftar kota gagal dimuat."));
  }, []);

  useEffect(() => {
    if (!cityId) return;
    api.get(`/admin/cities/${cityId}/pins`).then((response) => setPins(response.data.data ?? []))
      .catch((requestError) => setError(requestError.response?.data?.message || "Pin rumah gagal dimuat."))
      .finally(() => setLoading(false));
  }, [cityId]);

  async function openProfile(pin) {
    try {
      const response = await api.get(`/admin/profiles/${pin.profile_id}`);
      setSelectedProfile(response.data.data);
    } catch (requestError) { setError(requestError.response?.data?.message || "Detail profil gagal dimuat."); }
  }

  const selectedCity = cities.find((city) => String(city.id) === cityId);

  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">Peta & Pin Rumah WNI</h1><p className="mt-1 text-sm text-slate-500">Pilih kota untuk meninjau pin yang hanya boleh dilihat admin.</p></div><span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500">Peta kota · {selectedCity?.name || "pilih kota"}</span></header>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    <div className="mb-4 flex gap-2 overflow-x-auto pb-1">{cities.map((city) => <button key={city.id} type="button" onClick={() => { setLoading(true); setError(""); setPins([]); setSelectedProfile(null); setCityId(String(city.id)); }} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold ${String(city.id) === cityId ? "bg-[#0b2b62] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-blue-50"}`}>{city.name} <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${String(city.id) === cityId ? "bg-white/20" : "bg-slate-100"}`}>{city.wni_count}</span></button>)}</div>
    <section className="grid min-h-[calc(100vh-220px)] gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Peta interaktif WNI</p><h2 className="mt-1 text-lg font-bold">{selectedCity?.name || "Pilih kota"}</h2></div><span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#0b2b62]">{pins.length} pin rumah · {selectedCity?.wni_count ?? 0} WNI</span></div>
        <div className="relative flex min-h-[520px] items-center justify-center overflow-hidden bg-[#eff4fa] p-6">
          <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(#cbd5e1 1px, transparent 1px), linear-gradient(90deg, #cbd5e1 1px, transparent 1px)", backgroundSize: "34px 34px" }} />
          <div className="relative w-full max-w-3xl rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm sm:p-8">
            <div className="flex items-center justify-between"><div><p className="text-xs font-semibold text-slate-400">WILAYAH TERPILIH</p><h3 className="mt-1 text-xl font-bold text-[#0b2b62]">{selectedCity?.name || "China"}</h3></div><span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[#0b2b62]">⌖ {pins.length} titik</span></div>
            <div className="relative mt-5 flex min-h-[300px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#f8fafc]" style={{ backgroundImage: "linear-gradient(#dbe4ee 1px, transparent 1px), linear-gradient(90deg, #dbe4ee 1px, transparent 1px)", backgroundSize: "42px 42px" }}>
              <div className="absolute left-[12%] top-[20%] h-px w-[76%] rotate-[-7deg] bg-slate-300" /><div className="absolute left-[16%] top-[62%] h-px w-[70%] rotate-[5deg] bg-slate-300" /><div className="absolute left-[47%] top-[6%] h-[88%] w-px rotate-[8deg] bg-slate-300" />
              {pins.length > 0 ? <div className="relative z-10 flex flex-wrap justify-center gap-3">{pins.map((pin) => <button type="button" key={pin.profile_id} onClick={() => openProfile(pin)} className="flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-2 text-xs font-semibold text-[#0b2b62] shadow-md hover:bg-blue-50"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0b2b62] text-white">⌖</span>Rumah #{pin.profile_id}</button>)}</div> : <div className="relative z-10 max-w-sm rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm"><span className="text-3xl text-[#0b2b62]">⌖</span><p className="mt-2 font-semibold">Belum ada pin rumah</p><p className="mt-1 text-xs text-slate-500">Profil di kota ini belum menyimpan koordinat.</p></div>}
              <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1.5 text-[10px] text-slate-500">Tampilan skematis · peta jalan belum dikonfigurasi</span>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">Pin dan koordinat berasal dari API. Posisi pada pratinjau ini bukan posisi geografis akurat; peta jalan memerlukan penyambungan provider peta.</p>
          </div>
        </div>
      </article>

      <aside className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {selectedProfile ? <><div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Profil pin rumah</p><h2 className="mt-2 text-lg font-bold">{selectedProfile.user?.name || `Profil #${selectedProfile.id}`}</h2><p className="text-xs text-slate-500">{selectedProfile.user?.email}</p></div><button type="button" onClick={() => setSelectedProfile(null)} className="rounded-lg px-2 py-1 text-xl text-slate-400" aria-label="Tutup detail">×</button></div><dl className="mt-4 space-y-4 text-sm">{[["Kota", selectedProfile.city?.name], ["Kategori", selectedProfile.category?.name], ["Pekerjaan", selectedProfile.occupation], ["Jenis visa", selectedProfile.visa_type?.name], ["Berakhir", selectedProfile.visa_end_date], ["Koordinat rumah", pins.find((pin) => pin.profile_id === selectedProfile.id) ? `${pins.find((pin) => pin.profile_id === selectedProfile.id).lat}, ${pins.find((pin) => pin.profile_id === selectedProfile.id).lng}` : "—"]].map(([label, value]) => <div key={label} className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3"><dt className="text-slate-500">{label}</dt><dd className="text-right font-semibold text-slate-800">{value || "Belum diisi"}</dd></div>)}</dl><p className="mt-auto pt-4 text-xs leading-5 text-slate-400">Rincian ini ditampilkan kepada admin. Dokumen identitas dan informasi sensitif tambahan belum tersedia dari API.</p></> : <><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Profil pin rumah</p><h2 className="mt-1 text-lg font-bold">Lokasi tersimpan</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{pins.length} pin</span></div><p className="mt-1 text-xs text-slate-500">Pilih pin untuk melihat informasi WNI.</p><div className="mt-4 max-h-[calc(100vh-400px)] space-y-2 overflow-y-auto">{pins.map((pin) => <button type="button" key={pin.profile_id} onClick={() => openProfile(pin)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50"><span className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-lg text-[#0b2b62]">⌖</span><span><span className="block text-sm font-bold text-slate-800">Pin rumah #{pin.profile_id}</span><span className="mt-0.5 block text-xs text-slate-500">{Number(pin.lat).toFixed(5)}, {Number(pin.lng).toFixed(5)}</span></span></span><span className="text-[#0b2b62]">→</span></button>)}
          {!loading && pins.length === 0 && <p className="rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">Belum ada koordinat rumah di kota ini.</p>}
          {loading && <p role="status" className="p-5 text-center text-sm text-slate-500">Memuat pin admin...</p>}
        </div></>}
      </aside>
    </section>
  </div>;
}

