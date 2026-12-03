import { useEffect, useState } from "react";
import api from "../../utils/api";
import { formatDate } from "../../utils/catalog.js";

export default function AdminVisaPage() {
  const [status, setStatus] = useState("expiring");
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(page = 1, selectedStatus = status) {
    setLoading(true); setError("");
    try {
      const response = await api.get("/admin/visa-expiring", { params: { status: selectedStatus, page } });
      const pageData = response.data.data;
      setRows(pageData?.data ?? []); setPagination(pageData);
    } catch (requestError) { setError(requestError.response?.data?.message || "Daftar visa gagal dimuat."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    api.get("/admin/visa-expiring", { params: { status, page: 1 } }).then((response) => {
      if (!active) return;
      const pageData = response.data.data;
      setRows(pageData?.data ?? []); setPagination(pageData);
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message || "Daftar visa gagal dimuat.");
    }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [status]);

  async function exportCsv() {
    try {
      const response = await api.get("/admin/profiles/export", { params: { visa_status: status }, responseType: "blob" });
      const url = URL.createObjectURL(response.data); const link = document.createElement("a"); link.href = url; link.download = `wni-visa-${status}.csv`; link.click(); URL.revokeObjectURL(url);
    } catch (requestError) { setError(requestError.response?.data?.message || "Ekspor CSV gagal."); }
  }

  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs text-slate-500">Dashboard / Visa</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Pemantauan masa berlaku visa</h1><p className="mt-1 text-sm text-slate-500">Daftar ini menggunakan tanggal akhir visa yang tercatat.</p></div><button type="button" onClick={exportCsv} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Ekspor CSV</button></header>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    <section className="flex flex-wrap gap-2" aria-label="Filter status visa">{[["expiring", "Segera berakhir"], ["expired", "Kedaluwarsa"]].map(([value, label]) => <button key={value} type="button" onClick={() => { setLoading(true); setError(""); setRows([]); setStatus(value); }} aria-pressed={status === value} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${status === value ? "bg-[#0b2b62] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{label}</button>)}</section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Nama WNI</th><th className="px-4 py-3">Kota</th><th className="px-4 py-3">Jenis visa</th><th className="px-4 py-3">Tanggal berakhir</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row) => <tr key={row.id}><td className="px-4 py-3 font-semibold">{row.user?.name || "—"}</td><td className="px-4 py-3">{row.city?.name || "—"}</td><td className="px-4 py-3">{row.visa_type?.name || "—"}</td><td className="px-4 py-3">{formatDate(row.visa_end_date)}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status === "expired" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-800"}`}>{status === "expired" ? "Kedaluwarsa" : "Segera berakhir"}</span></td></tr>)}{!loading && rows.length === 0 && <tr><td colSpan="5" className="px-4 py-12 text-center text-slate-500">Tidak ada data pada kategori ini.</td></tr>}</tbody></table></div><footer className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500"><span>{loading ? "Memuat daftar..." : `${pagination?.total ?? 0} profil`}</span><div className="flex gap-2"><button type="button" disabled={!pagination?.prev_page_url || loading} onClick={() => load(pagination.current_page - 1)} className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-40">Sebelumnya</button><button type="button" disabled={!pagination?.next_page_url || loading} onClick={() => load(pagination.current_page + 1)} className="rounded-md border border-slate-200 px-3 py-1.5 disabled:opacity-40">Berikutnya</button></div></footer></section>
    <p className="text-xs leading-5 text-slate-500">Pengingat dihitung dari tanggal berakhir visa: segera berakhir berarti maksimal 30 hari ke depan. Notifikasi email/WhatsApp belum tersedia di API.</p>
  </div>;
}

