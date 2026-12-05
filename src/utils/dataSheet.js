import { formatName } from "./formatName.js";

// Sisakan beberapa karakter awal dan akhir, sisanya disensor
export function maskNumber(value, start = 4, end = 4) {
  const text = String(value || "").trim();
  if (!text) return "Belum diisi";
  if (text.length <= start + end) {
    return "*".repeat(Math.max(text.length - 2, 0)) + text.slice(-2);
  }
  return text.slice(0, start) + "*".repeat(text.length - start - end) + text.slice(-end);
}

function date(value) {
  if (!value) return "Belum diisi";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(
    new Date(`${value.slice(0, 10)}T00:00:00`),
  );
}

function rowsFor(p, type) {
  const identity = [
    ["Nama Lengkap", formatName(p.user?.name)],
    ["NIK", maskNumber(p.nik)],
    ["Tempat Lahir", p.birth_place],
    ["Tanggal Lahir", date(p.birth_date)],
    ["Jenis Kelamin", p.gender],
    ["No. Paspor", maskNumber(p.passport_number, 2, 2)],
  ];
  const specific =
    type === "passport"
      ? [
          ["Paspor Diterbitkan", date(p.passport_issue_date)],
          ["Paspor Berakhir", date(p.passport_expiry_date)],
        ]
      : [
          ["Jenis Visa", p.visa_type?.name],
          ["Visa Mulai", date(p.visa_start_date)],
          ["Visa Berakhir", date(p.visa_end_date)],
        ];
  return [
    ...identity,
    ...specific,
    ["Kategori", p.category?.name],
    ["Kota di China", p.city?.name],
  ];
}

export function drawDataSheet(profile, type) {
  const rows = rowsFor(profile, type);
  const width = 1200;
  const height = 300 + rows.length * 62 + 100;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const text = (value, x, y, font, color, max) => {
    ctx.font = `${font} Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, max);
  };

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#0b2b62";
  ctx.fillRect(0, 0, width, 170);
  text(type === "passport" ? "DATA PASPOR WNI" : "DATA VISA WNI", 60, 80, "bold 44px", "#ffffff");
  text("KJRI China · Sistem Pendataan WNI", 60, 125, "24px", "#c7d6f2");

  // Ikon profil polos (tanpa foto)
  ctx.fillStyle = "#e8edf6";
  ctx.fillRect(60, 220, 260, 310);
  ctx.fillStyle = "#9aa8c0";
  ctx.beginPath();
  ctx.arc(190, 330, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(190, 530, 105, 125, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  rows.forEach(([label, value], index) => {
    const y = 250 + index * 62;
    text(label, 370, y, "22px", "#64748b", 270);
    text(value || "Belum diisi", 660, y, "bold 24px", "#0f172a", 480);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(370, y + 20, 770, 1);
  });

  text(
    "Ringkasan data sistem, bukan paspor atau visa resmi. Sebagian nomor disensor.",
    60, height - 70, "20px", "#64748b",
  );
  text(`Dicetak: ${date(new Date().toLocaleDateString("sv-SE"))}`, 60, height - 35, "20px", "#64748b");
  return canvas;
}

export function downloadDataSheet(profile, type) {
  return new Promise((resolve, reject) => {
    drawDataSheet(profile, type).toBlob((blob) => {
      if (!blob) return reject(new Error("Gagal membuat gambar"));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const slug = formatName(profile.user?.name).replace(/[^\p{L}\p{N}]+/gu, "-") || profile.id;
      link.href = url;
      link.download = `Data-${type === "passport" ? "Paspor" : "Visa"}-${slug}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, "image/png");
  });
}
