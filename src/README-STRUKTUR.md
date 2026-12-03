# Struktur Frontend KJRI China

Struktur ini mengikuti pola `components / context / layouts / pages / utils`, disesuaikan untuk portal admin dan WNI. `App.jsx` memilih halaman berdasarkan sesi dan role; `main.jsx` memasang provider global.

```text
src/
├── components/             # Komponen yang dipakai lintas halaman (peta, language switcher)
├── context/                # State global: sesi/role dan bahasa
├── i18n/locales/           # Kamus antarmuka Bahasa Indonesia dan English
├── layouts/                # Kerangka navigasi dan header admin
├── pages/
│   ├── adminpages/         # Dashboard, data WNI, peta, dan masa berlaku visa
│   └── frontpages/         # Login/registrasi dan portal profil WNI
├── utils/                  # Klien API dan fungsi/katalog data bersama
├── App.jsx                 # Pengatur alur login, role, dan halaman aktif
└── main.jsx                # Titik masuk React dan pemasangan provider
```

## Alur mulai mengerjakan UI
1. Mulai dari `main.jsx`: pastikan `AuthProvider` dan `LanguageProvider` membungkus aplikasi.
2. Buat atau ubah state global di `context/` bila perlu dipakai banyak halaman.
3. Rapikan kerangka navigasi di `layouts/PortalLayout.jsx`.
4. Bangun halaman per role di `pages/adminpages/` atau `pages/frontpages/`.
5. Pecah bagian UI yang dipakai ulang ke `components/`.
6. Gunakan `utils/api.js` untuk request Laravel dan `i18n/locales/` untuk teks ID/EN.

Jangan menaruh data API atau aturan akses hanya di UI. Backend tetap menjadi sumber data dan pemeriksaan role. NIK, paspor, koordinat, dan dokumen perlu ditampilkan sesuai izin akses.
