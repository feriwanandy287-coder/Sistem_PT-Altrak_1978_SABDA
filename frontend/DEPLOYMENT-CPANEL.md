# Panduan Deploy Frontend ke cPanel

Repositori ini sudah disiapkan untuk deploy statis Next.js ke cPanel dengan `output: 'export'`.

## Prasyarat

- Node.js dan npm terpasang di laptop/PC.
- Backend API harus tersedia di domain atau subdomain terpisah.
- Akses cPanel File Manager ke `public_html` atau document root subdomain.
- Akses DNS manager (Zenhosta/cPanel Zone Editor) untuk menambahkan record API.

## Langkah Build

1. Masuk ke folder `frontend`.
2. Jalankan `npm install`.
3. Set variabel environment `NEXT_PUBLIC_API_URL` ke origin backend, contoh `https://api.sabda.web.id`.
4. Alternatif yang disarankan: buat file `.env.production` berisi:

	```env
	NEXT_PUBLIC_API_URL=https://api.sabda.web.id
	```

5. Jalankan `npm run deploy:cpanel`.
6. Pastikan folder `cpanel-ready/` dan `out/` terbentuk.

	Catatan: command ini akan gagal jika `NEXT_PUBLIC_API_URL` kosong atau bukan URL absolut `http/https`.
	Catatan: command ini juga memverifikasi endpoint `${NEXT_PUBLIC_API_URL}/api/health` sebelum build.

## Langkah Upload ke cPanel

1. Buka cPanel > File Manager.
2. Masuk ke `public_html` atau folder domain/subdomain yang dipakai.
3. Backup file lama bila masih ada.
4. Buka folder `cpanel-ready/`.
5. Upload isi folder `cpanel-ready/` ke root website, bukan foldernya.
6. Pastikan file `index.html`, folder `_next/`, dan `assets/` berada langsung di root website.
7. Jika folder `out/` terlanjur ikut ter-upload, pindahkan isinya ke root dan hapus folder `out/` tersebut.
8. Buka domain dan verifikasi halaman utama, login, dan navigasi antar halaman.
> Penting: build static Next.js ini menanam `NEXT_PUBLIC_API_URL` pada saat build. Jika backend URL berubah, harus build ulang dan upload ulang konten `cpanel-ready/`.
>
> Jika request `/api/*` masih 404, kemungkinan `NEXT_PUBLIC_API_URL` tidak ter-embed saat build atau backend `api.sabda.web.id` belum aktif.
## Catatan Operasional

- Frontend ini statis, jadi tidak menjalankan server Next.js di production.
- Semua request API diarahkan ke `NEXT_PUBLIC_API_URL`.
- Jika backend berpindah host, lakukan build ulang agar URL baru ikut ter-embed.
- Route statis seperti `/dashboard/` dan `/sjr/` sudah disiapkan untuk hosting Apache/cPanel.

## Checklist Keamanan

- Gunakan HTTPS untuk frontend dan backend.
- Jangan menyimpan kredensial di repo.
- Pastikan backend membatasi CORS hanya ke origin frontend.
- Simpan backup release sebelumnya agar rollback cepat bila ada regresi.

## Troubleshooting Cepat

- Jika URL utama menampilkan daftar folder, berarti document root masih salah atau `index.html` belum berada di root.
- Jika URL `/out/` yang membuka aplikasi, berarti file build berada di subfolder yang salah; pindahkan isi build ke document root.
- Jika CSS/JS 404, pastikan folder `_next/` ikut ter-upload utuh.
- Jika request `/api/*` masih 404 dari domain frontend, berarti URL backend belum ter-embed saat build; set `NEXT_PUBLIC_API_URL` lalu build ulang.

## Checklist Zenhosta (Direkomendasikan)

1. Buat subdomain API, contoh `api.sabda.web.id`, lalu arahkan A record ke IP VPS backend.
2. Pastikan endpoint health backend merespons `200` di `https://api.sabda.web.id/api/health`.
3. Set `NEXT_PUBLIC_API_URL=https://api.sabda.web.id` di `.env.production`.
4. Jalankan `npm run deploy:cpanel` hingga sukses.
5. Upload isi `cpanel-ready/` ke `public_html` domain frontend.
6. Pastikan backend `CORS_ALLOW_ORIGINS` mencakup origin frontend (`https://sabda.web.id` dan `https://www.sabda.web.id`).
7. Verifikasi login dari browser: request API harus menuju domain API, bukan ke `/api/*` relatif pada domain frontend.

## Override Darurat

- Untuk melewati health check API sementara (tidak disarankan), set `CPANEL_SKIP_API_HEALTH_CHECK=1` sebelum menjalankan deploy.
