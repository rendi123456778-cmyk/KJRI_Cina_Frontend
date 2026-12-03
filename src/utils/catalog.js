// Pilihan ini mengikuti data pada seeder Laravel proyek.
export const cities = [
  { id: 1, name: "Beijing", province: "Beijing" },
  { id: 2, name: "Shanghai", province: "Shanghai" },
  { id: 3, name: "Guangzhou", province: "Guangdong" },
  { id: 4, name: "Shenzhen", province: "Guangdong" },
  { id: 5, name: "Chengdu", province: "Sichuan" },
];

export const categories = [
  { id: 1, name: "Mahasiswa" },
  { id: 2, name: "Pekerja" },
  { id: 3, name: "Keluarga" },
  { id: 4, name: "Wisatawan" },
];

export const visaTypes = [
  { id: 1, name: "Visa Pelajar" },
  { id: 2, name: "Visa Kerja" },
  { id: 3, name: "Visa Keluarga" },
  { id: 4, name: "Visa Kunjungan" },
];

export function formatDate(value, options = { dateStyle: "medium" }) {
  if (!value) return "Belum diisi";
  return new Intl.DateTimeFormat("id-ID", options).format(new Date(`${value.slice(0, 10)}T00:00:00`));
}

export function getVisaStatus(date) {
  if (!date) return { label: "Belum diisi", tone: "muted" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(`${date.slice(0, 10)}T00:00:00`);
  const days = Math.ceil((end - today) / 86400000);
  if (days < 0) return { label: "Kedaluwarsa", tone: "danger", days };
  if (days <= 30) return { label: "Segera berakhir", tone: "warning", days };
  return { label: "Berlaku", tone: "success", days };
}

export function unwrap(response) {
  return response?.data?.data ?? response?.data;
}
