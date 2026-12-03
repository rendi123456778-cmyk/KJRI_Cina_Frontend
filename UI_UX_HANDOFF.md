# Brief AI — Lanjutan UI/UX Portal Pendataan WNI KJRI China

## Tugas
Lanjutkan implementasi frontend React + Vite di `C:\KJRI Cina\Frontend` untuk portal pendataan WNI KJRI China. Jadikan HTML rancangan di `C:\KJRI Cina\stitch_migrated_copy_of_portal_data_wni_kjri` dan screenshot desain yang diberikan pemilik proyek sebagai acuan utama. Pelajari semua file HTML/CSS/asset lebih dahulu. Pertahankan identitas visual referensi; jangan mengganti dengan dashboard generik.

## Arah visual
- Dashboard konsuler yang rapi dan profesional: latar putih/abu sangat muda, navy KJRI, garis batas halus, kartu dengan sudut membulat, bayangan tipis, jarak lega, ikon konsisten, tipografi sans-serif yang mudah dibaca.
- Sidebar kiri tetap, topbar dengan pencarian, notifikasi, profil/role, dan keluar.
- Cocokkan layout, ukuran, bentuk kartu, ikon, warna, font, dan hierarki dari rancangan HTML/screenshot. Gunakan data nyata API; jangan menyalin angka/nama contoh dari mockup ke produksi.
- Tampilan harus responsif desktop/tablet/mobile, accessible dengan keyboard, label form, kontras memadai, status loading/error/empty, dan interaksi yang jelas. Hindari animasi berlebihan.

## Bahasa
Aplikasi mendukung **Bahasa Indonesia dan English**; jangan hanya memakai Bahasa Indonesia. Buat pemilih bahasa yang mudah ditemukan dan konsisten, simpan pilihan pengguna, terjemahkan navigasi, label, tombol, bantuan, validasi, status, dan pesan UI. Gunakan kamus terpusat (`src/i18n/locales/id.json` dan `en.json` atau struktur setara), bukan teks terjemahan tersebar di setiap komponen. Format tanggal/angka mengikuti bahasa terpilih. Jangan menerjemahkan nilai data yang berasal dari backend atau mengganti nama field API.

## Peran dan privasi
- Bedakan **User** sebagai akun autentikasi dengan role (`admin`/`member`) dan **Profil WNI** sebagai data penduduk yang terhubung melalui `user_id`.
- Admin mengelola profil WNI, peta pin rumah, dokumen, laporan, dan pemantauan visa.
- Member/WNI hanya mengakses dan mengubah profil miliknya sendiri.
- Sembunyikan NIK dan nomor paspor secara default (masking); tampilkan penuh hanya pada aksi eksplisit dan untuk role admin yang berwenang. Jangan simpan token di localStorage; ikuti mekanisme sesi/token proyek yang sudah ada (`src/utils/api.js` dan alur sessionStorage saat ini) kecuali ada keputusan backend baru.
- Jangan tampilkan koordinat rumah atau pin individual kepada member. Halaman peta member hanya berisi agregasi jumlah per kota.
- Dokumen paspor/visa privat: tampilkan preview/download hanya lewat endpoint terautentikasi, gunakan Blob, jangan membentuk URL publik ke storage.
- Data seed/mock hanya boleh dipakai dalam mode demo yang diberi label, jangan tercampur dengan data API.

## Modul dan alur
1. **Login/registrasi**: login untuk admin dan member, bahasa bisa diganti, pesan validasi/error jelas, ilustrasi peta China yang estetis; hindari ilustrasi orang duduk.
2. **Dashboard admin**: kartu total WNI, kota berisi WNI, visa segera berakhir (≤30 hari), visa kedaluwarsa; panel ringkas peta/distribusi dan pemantauan cepat. Dashboard punya ringkasan peta; menu peta tetap halaman tersendiri agar interaksi peta lebih luas.
3. **Data Master WNI**: pencarian, paginasi, filter kota/kategori/jenis visa/status; detail, tambah, edit, hapus dengan konfirmasi; ekspor CSV mengikuti filter.
4. **Detail dan formulir WNI**: identitas (nama, NIK, tempat/tanggal lahir, gender); paspor (nomor, terbit, kedaluwarsa); visa (jenis dan masa berlaku); domisili (negara, kota, alamat, telepon, email, koordinat); aktivitas (pekerjaan/pendidikan, institusi); kontak darurat; tagging; unggah paspor dan visa.
5. **Peta Sebaran**: layar penuh/peta luas dengan filter kota, pin dan panel detail pin bagi admin; interaksi pin membuka ringkasan profil dan status visa. Jangan menampilkan atribut sensitif berlebihan pada popup. Member hanya melihat agregasi kota tanpa pin pribadi.
6. **Masa Berlaku Visa**: daftar aktif, segera berakhir, kedaluwarsa; pencarian/filter, tautan detail, tindakan pengingat hanya jika endpoint notifikasi memang tersedia.
7. **Portal WNI**: ringkasan profil sendiri, status kelengkapan, visa dan dokumen; edit profil sendiri; bahasa dan logout.
8. **Laporan**: pengelompokan data (mis. kota/kategori/status visa) dan ekspor CSV. Jangan mengeklaim PDF/notifikasi/email bila endpoint belum ada.

## Integrasi API yang sudah tersedia
Gunakan `src/utils/api.js` dan periksa implementasi yang sudah ada sebelum mengubahnya. Backend Laravel lokal saat ini memakai prefix `/api`.
- `POST /login`, `POST /logout`, `GET /user`
- `GET /my-profile`, `PUT /my-profile`
- `GET /admin/dashboard/summary`, `GET /admin/dashboard/visa-expiring`
- `GET/POST /admin/profiles`, `GET/PUT/DELETE /admin/profiles/{id}`
- `GET/DELETE /admin/profiles/{id}/passport-document`
- `GET/DELETE /admin/profiles/{id}/visa-document`
- `GET /admin/profiles/export` (CSV)
- `GET /admin/reports/grouped?group_by=city|category|visa_status`, `GET /admin/reports/grouped/export`
- `GET /admin/cities/{city}/pins` (admin saja; pastikan route/parameter cocok dari routes dan kode yang benar-benar tersedia).

Sebelum membuat fitur baru, cek endpoint yang persis ada di `php artisan route:list`/kode sumber. Untuk `multipart/form-data`, gunakan `FormData`; ketika upload berkas pada edit, ikuti method yang diterima backend. Untuk unduhan CSV/dokumen, kirim token dan gunakan `responseType: 'blob'`. Tangani 401 dengan alur login, 403 dengan pesan akses ditolak, 422 dengan error per field, dan error jaringan/server secara ramah.

## SEO, performa, dan kualitas
- Ini aplikasi privat setelah login: halaman admin/member harus `noindex`; optimalkan title/meta dan aksesibilitas hanya pada halaman publik/login yang relevan. Jangan menampilkan data pribadi ke crawler.
- Perhatikan Lighthouse: ukuran bundle, lazy-load halaman/modul, gambar/asset, layout shift, semantic HTML, dan kontras. Jangan menambah library besar sebelum menjelaskan manfaatnya.
- Susun komponen bersama di `src/components/`, state global di `src/context/`, shell di `src/layouts/`, halaman admin di `src/pages/adminpages/`, halaman WNI/login di `src/pages/frontpages/`, request bersama di `src/utils/api.js`, dan terjemahan di `src/i18n/locales/`. Pertahankan file yang ada dan refactor bertahap; jangan menulis ulang seluruh aplikasi sekaligus.
- Jangan menghapus/mengubah migrasi atau backend, jangan membuat data palsu, jangan menyimpan kredensial/token, dan jangan mengklaim enkripsi end-to-end: backend menyimpan NIK/nomor paspor terenkripsi Laravel dan dokumen dalam storage privat terenkripsi.

## Cara kerja dan keluaran
1. Audit dulu struktur dan file HTML rancangan, `package.json`, halaman yang sudah ada, dan API helper.
2. Laporkan singkat bagian yang sudah tersedia dan daftar gap sebelum implementasi besar.
3. Implementasikan satu modul per perubahan, mulai dengan layout global + bilingual shell, lalu dashboard admin, data master/detail/form, peta, visa/laporan, dan portal member.
4. Jangan mengganti stack atau menambah dependency tanpa alasan. Jangan menghapus UI yang sudah dibuat tanpa bukti bahwa penggantinya sudah berfungsi.
5. Setelah perubahan, jalankan build/lint bila diminta/diizinkan, lalu laporkan file yang diubah, fitur yang terhubung ke API, yang masih mock, dan endpoint/backend yang masih kurang.

