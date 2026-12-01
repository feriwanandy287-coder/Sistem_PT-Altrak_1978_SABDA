# Laporan Sistem SABDA

## 1. Gambaran Umum

SABDA adalah sistem aplikasi manajemen operasional dan administrasi berbasis web yang digunakan untuk mengelola data pelanggan, dokumen operasional, proses servis, approval, monitoring PSO, serta audit aktivitas pengguna. Sistem ini dibangun sebagai modular monolith dengan arsitektur backend Go dan frontend Next.js.

Nama lengkap sistem yang tertera di repositori adalah: Sistem Administrasi Banjarmasin Data Application (SABDA).

## 2. Tujuan Sistem

SABDA dirancang untuk membantu organisasi dalam:

- Mengelola data pelanggan dan profil pelanggan.
- Mengolah dokumen operasional seperti IOM, ISR/SR, SJR, customer profile, dan daily report.
- Mengawasi status PSO (Purchase Service Order / operational outstanding).
- Mengendalikan akses pengguna melalui autentikasi dan role-based access control.
- Menyediakan audit trail dan aktivitas log untuk pengawasan internal.
- Menyediakan fitur pengaturan sistem, backup, dan optimasi database.

## 3. Ruang Lingkup Fungsional Utama

### 3.1 Otentikasi dan Manajemen Akses
Sistem menyediakan mekanisme login, refresh token, logout, sesi pengguna, dan perlindungan CSRF. Fitur ini diimplementasikan pada modul auth dan middleware keamanan.

Fitur utama:
- Login dengan username dan password.
- Refresh token untuk sesi yang berkelanjutan.
- Logout dan invalidasi sesi.
- Pembatasan percobaan login (rate limiting).
- Middleware JWT dan RBAC.
- Dukungan cookie-based authentication.

### 3.2 Manajemen Pengguna
Sistem memungkinkan administrator untuk mengelola akun pengguna, termasuk pembuatan, pembaruan, dan penghapusan akun. Fitur ini mencakup penetapan role serta pengelolaan branch ID.

### 3.3 Dashboard
Dashboard menjadi pusat ringkasan informasi operasional. Sistem menampilkan statistik kunci dan alert terkait aktivitas data, dokumen, dan status operasional.

### 3.4 Customer Profile
Modul ini digunakan untuk membuat, menyimpan, melihat, mengelola, dan mengekspor profil pelanggan. Fitur ini mencakup kemampuan export ke Excel/PDF dan tampilan detail dokumen.

### 3.5 IOM (Inter-Office Memorandum)
Modul IOM memungkinkan pembuatan memo internal antar departemen. Sistem mendukung:
- Pembuatan dan pembaruan memorandum.
- Pencarian dan daftar memorandum.
- Download PDF.
- Export Excel.
- Penghapusan dokumen.

### 3.6 ISR / SR (Service Requisition)
Modul ini berfokus pada pengelolaan permintaan servis internal. Fitur utamanya mencakup:
- Pembuatan dokumen permintaan servis.
- Pembaruan dokumen.
- List/detail data.
- Export Excel.
- Download dokumen hasil ekspor.
- Penghapusan data.

### 3.7 SJR
Modul SJR menyediakan mekanisme serupa untuk dokumen terkait service job report/record. Fitur utamanya:
- Pembuatan dan pengubahan data.
- List/detail data.
- Download PDF dan Excel.
- Penghapusan data.

### 3.8 PSO / Outstanding Monitoring
Modul ini sangat penting untuk monitoring status operasional. Fitur utama meliputi:
- Menampilkan daftar record outstanding.
- Mengupdate record.
- Menambahkan remark.
- Verifikasi item.
- Bulk verify dan bulk delete.
- Import data PSO dari file Excel/PDF.
- Export Excel/PDF.

### 3.9 Daily Report
Modul daily report digunakan untuk menangani laporan harian operasional. Fitur yang tersedia mencakup:
- Rekam arsip historis.
- Verifikasi dan revert verifikasi.
- Penandaan sebagai exported.
- Export Excel/PDF.
- Ringkasan tahunan.

### 3.10 Audit dan Activity Log
Sistem menyediakan aktivitas log untuk pengawasan sistem. Modul activity log mendukung:
- Melihat daftar aktivitas pengguna.
- Dashboard audit.
- Recovery/restore data yang dihapus.

### 3.11 Settings dan Administrasi Sistem
Modul setting memungkinkan administrator mengelola konfigurasi sistem. Fitur utamanya:
- Konfigurasi sistem.
- Pengaturan hak akses per role.
- Statistik database.
- Optimasi database.
- Backup snapshot.

## 4. Arsitektur Sistem

### 4.1 Backend
Backend dibangun dengan bahasa Go menggunakan framework Fiber.

Komponen utama backend:
- Handler: menangani HTTP request.
- Service: menyimpan logika bisnis.
- Repository: mengakses data.
- Middleware: mengelola JWT, RBAC, sanitasi, aktivitas log, keamanan headers, limiter, dan concurrency control.

### 4.2 Frontend
Frontend dibangun menggunakan Next.js dengan React dan TypeScript.

Fitur UI utama:
- Halaman login.
- Dashboard interaktif.
- Halaman customer profile.
- Halaman IOM/ISR/SJR.
- Halaman PSO.
- Halaman settings.
- Halaman user management.
- Halaman audit logs.

### 4.3 Basis Data
Sistem menggunakan database relasional dan GORM sebagai ORM. Skema awal dan migrasi terorganisir dalam folder backend/database dan backend/database/migrations.

### 4.4 Deployment dan Infrastruktur
Sistem dapat dijalankan melalui Docker Compose dan Nginx. Terdapat dukungan untuk deployment lokal, Docker, serta konfigurasi production dengan reverse proxy.

## 5. Teknologi yang Digunakan

### Backend
- Go
- Fiber
- GORM
- Zap Logging
- JWT
- Validator

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- TanStack React Query
- Zustand

### Infrastruktur
- Docker Compose
- Nginx
- MySQL
- S3-compatible backup support

## 6. Keamanan yang Sudah Diimplementasikan

Sistem memiliki beberapa layer keamanan, antara lain:
- JWT authentication.
- CSRF protection.
- Role-based access control.
- Sanitasi input untuk mencegah injeksi.
- Security headers.
- Rate limiting pada login dan request.
- Concurrency limiter.
- Activity logging dan audit trail.
- Encrypted secret handling dan encryption support untuk audit payload.

## 7. Kelebihan Sistem

- Arsitektur modular sehingga memudahkan pemeliharaan.
- Memiliki banyak fitur operasional bisnis yang lengkap.
- Dilengkapi dengan audit log dan monitoring aktivitas.
- Mendukung export PDF/Excel untuk dokumen operasional.
- Menyediakan konfigurasi sistem dan hak akses yang fleksibel.
- Sudah memiliki mekanisme deployment dengan Docker.

## 8. Kekurangan dan Risiko yang Perlu Diperhatikan

Berdasarkan struktur dan dokumentasi yang ada, beberapa area yang perlu diperhatikan adalah:
- Keamanan masih perlu terus diperkuat, terutama terkait enkripsi data sensitif, CSP, dan validasi origin.
- Dokumentasi internal menunjukkan adanya beberapa temuan audit terkait keamanan dan kualitas kode.
- Sistem masih dikategorikan sebagai modular monolith, sehingga skalabilitas horizontal terbatas jika kebutuhan bisnis terus bertambah.
- Perlu pengujian end-to-end yang lebih konsisten di seluruh modul.

## 9. Kesimpulan

SABDA adalah sistem administrasi dan operasional yang cukup lengkap untuk mendukung proses bisnis internal perusahaan. Sistem ini tidak sekadar aplikasi CRUD, tetapi sudah mencakup workflow dokumen, audit, monitoring, role management, export dokumen, dan keamanan dasar. Dari sisi fungsional, SABDA sudah cukup matang untuk mendukung kebutuhan operasional perusahaan. Dari sisi arsitektur, sistem ini menunjukkan fondasi yang baik, namun tetap memerlukan penguatan keamanan, pemantauan, dan pengujian berkelanjutan agar lebih siap untuk skala produksi yang lebih besar.

## 10. Saran Ringkas untuk Laporan Lebih Lanjut

Jika laporan ini akan diperluas, bagian yang bisa ditambahkan adalah:
- Alur kerja pengguna per modul.
- Diagram alur bisnis.
- Analisis entitas data utama.
- Peta modul frontend dan backend.
- Evaluasi performa, keamanan, dan pemeliharaan.
