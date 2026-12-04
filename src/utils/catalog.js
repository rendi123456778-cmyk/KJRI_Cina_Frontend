// Pilihan ini mengikuti data pada seeder Laravel proyek.
export const cities = [
  { id: 1, name: "Beijing", province: "Beijing", center_lat: 39.9042, center_lng: 116.4074 },
  { id: 2, name: "Shanghai", province: "Shanghai", center_lat: 31.2304, center_lng: 121.4737 },
  { id: 3, name: "Guangzhou", province: "Guangdong", center_lat: 23.1291, center_lng: 113.2644 },
  { id: 4, name: "Shenzhen", province: "Guangdong", center_lat: 22.5431, center_lng: 114.0579 },
  { id: 5, name: "Chengdu", province: "Sichuan", center_lat: 30.5728, center_lng: 104.0668 },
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

export function getLocalTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildProfileFormData(
  form,
  schemaKeys,
  { skipPasswordIfEmpty = false, documents = {}, method = null } = {},
) {
  const body = new FormData();

  schemaKeys.forEach((key) => {
    const value = form[key];
    if (key === "password" && skipPasswordIfEmpty && (value === "" || value == null)) {
      return;
    }
    if (value === null || value === undefined) {
      return;
    }
    if (key === "tags") {
      if (Array.isArray(value) && value.length > 0) {
        value.forEach((tag) => {
          if (tag !== null && tag !== undefined && String(tag).trim() !== "") {
            body.append("tags[]", String(tag).trim());
          }
        });
      }
      return;
    }
    if (key === "home_lat" || key === "home_lng") {
      if (value === "") {
        body.append(key, "");
        return;
      }
      const numericValue = Number(value);
      if (Number.isFinite(numericValue)) {
        body.append(key, String(numericValue));
      }
      return;
    }
    body.append(key, value);
  });

  if (documents.passport) body.append("passport_document", documents.passport);
  if (documents.visa) body.append("visa_document", documents.visa);
  if (method) body.append("_method", method);

  return body;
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
