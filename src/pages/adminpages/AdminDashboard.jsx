import { useEffect, useMemo, useState } from "react";
import api from "../../utils/api";
import ChinaMapIllustration from "../../components/ChinaMapIllustration.jsx";
import { formatDate, unwrap } from "../../utils/catalog.js";

const emptySummary = { total_wni: 0, total_cities: 0, visa_expiring: 0, visa_expired: 0 };

export default function AdminDashboard({ onNavigate }) {
  const [summary, setSummary] = useState(emptySummary);
  const [cities, setCities] = useState([]);
  const [visaAlerts, setVisaAlerts] = useState([]);
  const [selectedCityId, setSelectedCityId] = useState(null);
  const [distributionView, setDistributionView] = useState("map");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/admin/dashboard/summary"),
      api.get("/map/cities"),
      api.get("/admin/visa-expiring", { params: { status: "expiring" } }),
    ]).then(([summaryResponse, cityResponse, visaResponse]) => {
      if (!active) return;
      setSummary(summaryResponse.data.data ?? emptySummary);
      const list = cityResponse.data.data ?? [];
      setCities(list);
      setSelectedCityId(list.find((city) => Number(city.wni_count) > 0)?.id ?? list[0]?.id ?? null);
      setVisaAlerts(unwrap(visaResponse)?.data ?? []);
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message || "Data ringkasan gagal dimuat. Pastikan backend Laravel sedang berjalan.");
    }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const selectedCity = cities.find((city) => city.id === selectedCityId);
  const cityRows = useMemo(() => [...cities].filter((city) => Number(city.wni_count) > 0).sort((a, b) => Number(b.wni_count) - Number(a.wni_count)), [cities]);
  const stats = [
    { label: "Total WNI terdata", value: summary.total_wni, description: "Seluruh wilayah China", icon: "♙", color: "blue", badge: "Data terdaftar" },
    { label: "Kota berisi WNI", value: summary.total_cities, description: "Distribusi wilayah", icon: "▦", color: "teal", badge: "Kota terdata" },
    { label: "Visa segera berakhir", value: summary.visa_expiring, description: "Batas ≤ 30 hari", icon: "⚠", color: "amber", badge: "Perlu pantau" },
    { label: "Visa sudah berakhir", value: summary.visa_expired, description: "Status kedaluwarsa", icon: "⊗", color: "rose", badge: "Tindak lanjut" },
  ];
  const colorStyles = { blue: "bg-blue-50 text-blue-800", teal: "bg-teal-50 text-teal-700", amber: "bg-amber-50 text-amber-700", rose: "bg-rose-50 text-rose-700" };

  return <div className="space-y-6">
    <section className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Ringkasan Pendataan WNI</h1><p className="mt-1 text-sm text-slate-500">Pantau jumlah WNI, sebaran kota, dan masa berlaku visa.</p></div>
      <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500">Data terhubung ke server</span>
    </section>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    {loading && <p role="status" className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">Memuat ringkasan dari Laravel...</p>}

    <section aria-label="Statistik pendataan" className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
      {stats.map((stat) => <article key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3"><span className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${colorStyles[stat.color]}`} aria-hidden="true">{stat.icon}</span><span className="mt-1 text-[10px] text-slate-400">⌁</span></div>
        <p className="mt-4 text-sm font-semibold text-slate-700">{stat.label}</p><p className="mt-0.5 text-xs text-slate-400">{stat.description}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><p className="text-3xl font-bold tracking-tight text-slate-900">{loading ? "—" : `${Number(stat.value || 0).toLocaleString("id-ID")}${stat.label.includes("Kota") ? " Kota" : " WNI"}`}</p><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${colorStyles[stat.color]}`}>{stat.badge}</span></div>
      </article>)}
    </section>

    <section className="grid items-start gap-5 2xl:grid-cols-[minmax(0,1.75fr)_minmax(330px,0.9fr)]">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Distribusi & statistik wilayah WNI</h2><p className="mt-1 text-xs text-slate-500">Pilih kota untuk melihat jumlah agregat WNI.</p></div><div className="flex rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => setDistributionView("map")} className={`rounded-lg px-3 py-2 text-xs font-semibold ${distributionView === "map" ? "bg-white text-[#0b2b62] shadow-sm" : "text-slate-500"}`}>⌖ Peta sebaran</button><button type="button" onClick={() => setDistributionView("chart")} className={`rounded-lg px-3 py-2 text-xs font-semibold ${distributionView === "chart" ? "bg-white text-[#0b2b62] shadow-sm" : "text-slate-500"}`}>▦ Perbandingan kota</button></div></div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">{cityRows.map((city) => <button key={city.id} type="button" onClick={() => setSelectedCityId(city.id)} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${selectedCityId === city.id ? "bg-[#0b2b62] text-white" : "bg-slate-100 text-slate-600 hover:bg-blue-50"}`}>{city.name} <span className={`ml-1 rounded-full px-1.5 py-0.5 ${selectedCityId === city.id ? "bg-white/20 text-white" : "bg-white text-slate-500"}`}>{city.wni_count}</span></button>)}</div>
        {distributionView === "map" ? <div className="mt-2"><ChinaMapIllustration cities={cities} interactive className="h-72 sm:h-[340px]" /></div> : <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Komparasi jumlah WNI per kota <span className="font-normal text-slate-400">(Total {summary.total_wni})</span></p><span className="text-[11px] text-slate-500">■ WNI terdata</span></div>
          <div className="flex h-52 items-end justify-around gap-3 border-b border-slate-200 px-2 pt-5 sm:h-60">{cityRows.slice(0, 7).map((city) => {
            const max = Math.max(...cityRows.map((row) => Number(row.wni_count)), 1);
            const height = Math.max((Number(city.wni_count) / max) * 78, 8);
            return <button key={city.id} type="button" onClick={() => setSelectedCityId(city.id)} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" aria-label={`${city.name}: ${city.wni_count} WNI`}>
              <span className="text-xs font-bold text-slate-600">{city.wni_count}</span><span className={`w-full max-w-12 rounded-t-lg transition ${selectedCityId === city.id ? "bg-[#0b2b62] ring-2 ring-blue-200" : "bg-teal-500 group-hover:bg-teal-600"}`} style={{ height: `${height}%` }} /><span className={`max-w-full truncate text-[10px] font-semibold sm:text-xs ${selectedCityId === city.id ? "text-[#0b2b62]" : "text-slate-600"}`}>{city.name}</span>
            </button>;
          })}</div>
        </div>}
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <section className="rounded-xl border border-blue-100 bg-blue-50/60 p-4"><div className="flex items-center justify-between"><h3 className="text-sm font-bold">Kota terpilih</h3><span className="rounded-md bg-white px-2 py-1 text-xs font-semibold text-[#0b2b62]">{selectedCity?.name || "—"}</span></div><div className="mt-3 flex items-end justify-between"><div><p className="text-xs text-slate-500">Jumlah WNI terdata</p><p className="mt-1 text-2xl font-bold text-[#0b2b62]">{selectedCity?.wni_count ?? 0} <span className="text-sm font-medium">orang</span></p></div><p className="text-right text-xs text-slate-500">Provinsi<br/><strong className="text-slate-700">{selectedCity?.province || "—"}</strong></p></div></section>
          <section className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="text-sm font-bold">Ringkasan visa</h3><div className="mt-3 space-y-2"><div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs"><span className="text-emerald-800">● Aman / lainnya</span><strong className="text-emerald-900">{Math.max(Number(summary.total_wni) - Number(summary.visa_expiring) - Number(summary.visa_expired), 0)} WNI</strong></div><button type="button" onClick={() => onNavigate("Visa")} className="flex w-full items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800"><span>● Segera berakhir (≤ 30 hari)</span><strong>{summary.visa_expiring} WNI</strong></button><button type="button" onClick={() => onNavigate("Visa")} className="flex w-full items-center justify-between rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800"><span>● Kedaluwarsa</span><strong>{summary.visa_expired} WNI</strong></button></div></section>
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4"><span className="text-xs text-slate-400">Data ditampilkan dalam bentuk agregat per kota.</span><button type="button" onClick={() => onNavigate("Data WNI")} className="rounded-lg bg-[#0b2b62] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#143b78]">Lihat daftar WNI →</button></div>
      </article>

      <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start justify-between gap-2"><div><h2 className="text-lg font-bold">Pemantauan cepat</h2><p className="mt-1 text-xs text-slate-500">Kota dan visa yang perlu perhatian.</p></div><span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-[#0b2b62]">Live</span></div>
        <div className="mt-4 flex rounded-lg bg-slate-100 p-1"><button type="button" className="flex-1 rounded-md bg-white py-2 text-xs font-semibold text-[#0b2b62] shadow-sm">Visa</button><button type="button" onClick={() => onNavigate("Peta Sebaran")} className="flex-1 rounded-md py-2 text-xs font-medium text-slate-500">Kota</button></div>
        <div className="mt-4 space-y-3">
          {visaAlerts.slice(0, 4).map((item) => <article key={item.id} className="rounded-xl border border-slate-200 p-3.5"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-bold">{item.user?.name || "Nama tidak tersedia"}</p><p className="mt-1 truncate text-xs text-slate-500">{item.city?.name || "Kota belum diisi"} · {item.category?.name || "WNI"}</p></div><span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">Segera</span></div><div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs"><span className="text-slate-500">{item.visa_type?.name || "Jenis visa belum diisi"}</span><span className="font-semibold text-slate-700">{formatDate(item.visa_end_date)}</span></div></article>)}
          {!loading && visaAlerts.length === 0 && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Tidak ada visa yang berakhir dalam 30 hari.</p>}
        </div>
        <button type="button" onClick={() => onNavigate("Visa")} className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Kelola masa berlaku visa ({summary.visa_expiring + summary.visa_expired} kasus) →</button>
      </aside>
    </section>
  </div>;
}

