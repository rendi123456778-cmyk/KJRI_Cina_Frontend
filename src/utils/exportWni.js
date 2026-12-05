import { formatName } from "./formatName.js";
import { maskNumber } from "./dataSheet.js";

const date = (value) =>
  value
    ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(
        new Date(`${value.slice(0, 10)}T00:00:00`),
      )
    : "-";

const COLUMNS = [
  ["Nama", (p) => formatName(p.user?.name)],
  ["NIK", (p) => (p.nik ? maskNumber(p.nik) : "-")],
  ["No. Paspor", (p) => (p.passport_number ? maskNumber(p.passport_number, 2, 2) : "-")],
  ["Email", (p) => p.user?.email],
  ["Jenis Kelamin", (p) => p.gender],
  ["Kota", (p) => p.city?.name],
  ["Kategori", (p) => p.category?.name],
  ["Jenis Visa", (p) => p.visa_type?.name],
  ["Visa Berakhir", (p) => date(p.visa_end_date)],
];

const toRows = (profiles) =>
  profiles.map((p, i) => [String(i + 1), ...COLUMNS.map(([, get]) => String(get(p) || "-"))]);
const headers = ["No", ...COLUMNS.map(([title]) => title)];

const escapeHtml = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function buildHtml(profiles) {
  const row = (cells, tag) =>
    `<tr>${cells.map((c) => `<${tag} style="mso-number-format:'\\@'">${escapeHtml(c)}</${tag}>`).join("")}</tr>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Data Master WNI</title><style>
@page{size:A4 landscape;margin:10mm}
body{font-family:Arial,sans-serif;color:#0f172a}
h2{margin:0;color:#0b2b62}p{margin:4px 0 12px;font-size:11px;color:#64748b}
table{border-collapse:collapse;width:100%;font-size:10px}
th,td{border:1px solid #cbd5e1;padding:6px;text-align:left}
th{background:#0b2b62;color:#fff}tr:nth-child(even) td{background:#f1f5f9}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
</style></head><body><h2>Data Master WNI - KJRI China</h2>
<p>Total: ${profiles.length} profil | Dicetak: ${date(new Date().toLocaleDateString("sv-SE"))}</p>
<table><thead>${row(headers, "th")}</thead><tbody>${toRows(profiles).map((r) => row(r, "td")).join("")}</tbody></table>
</body></html>`;
}

function save(content, filename, type) {
  const url = URL.createObjectURL(new Blob(["\ufeff", content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function printPdf(html) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  frame.onload = () => {
    frame.contentWindow.onafterprint = () => frame.remove();
    frame.contentWindow.focus();
    frame.contentWindow.print();
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}

function toCsv(profiles) {
  const cell = (v) => `"${(/^[=+\-@]./.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  return [headers, ...toRows(profiles)].map((r) => r.map(cell).join(";")).join("\r\n");
}

// Ambil semua halaman sesuai filter, lalu lengkapi NIK dari detail bila perlu
export async function fetchAllProfiles(api, params) {
  const list = [];
  let page = 1;
  let last = 1;
  do {
    const { data } = await api.get("/admin/profiles", { params: { ...params, page } });
    list.push(...(data.data?.data ?? []));
    last = data.data?.last_page ?? 1;
    page += 1;
  } while (page <= last);

  const complete = [];
  for (const profile of list) {
    if (profile.nik !== undefined && profile.passport_number !== undefined) {
      complete.push(profile);
    } else {
      const { data } = await api.get(`/admin/profiles/${profile.id}`);
      complete.push(data.data);
    }
  }
  return complete;
}

export function exportProfiles(profiles, format) {
  if (format === "pdf") printPdf(buildHtml(profiles));
  else if (format === "excel") save(buildHtml(profiles), "data-wni.xls", "application/vnd.ms-excel");
  else save(toCsv(profiles), "data-wni.csv", "text/csv;charset=utf-8");
}
