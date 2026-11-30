# MULAI — Beat Procrastination

Platform web full-stack media layanan Bimbingan dan Konseling (BK) digital interaktif bagi peserta didik SMP kelas VII–IX untuk mengatasi prokrastinasi akademik dan melatih regulasi diri melalui lima tahapan: **Mengenali, Uraikan, Lakukan, Atur, dan Istiqomah**.

> **Catatan Etika:** MULAI adalah media edukasi bimbingan belajar, bukan alat diagnosis psikologis dan bukan pengganti layanan konseling tatap muka profesional.

## Arsitektur & Teknologi
- **Frontend:** React, Vite, TypeScript, Tailwind CSS, React Router, Lucide Icons
- **Backend:** Node.js, Express 5, TypeScript, Prisma ORM, Zod, Argon2id
- **Database:** MySQL 8+
- **Keamanan:** `httpOnly` session cookie terkelola di database (`sessions`), proteksi CSRF (`X-CSRF-Token`), RBAC 3 role (`admin`, `student`, `counselor`), rate limiting, helmet headers, dan audit logging.

## Fitur Utama
1. **Registrasi dengan Persetujuan Administrator**: Pendaftar baru (`student` / `counselor`) berstatus `pending`, mendapat kode pendaftaran untuk memantau status, dan hanya dapat masuk setelah disetujui Admin. Penolakan menyertakan alasan dan opsi pengajuan ulang.
2. **Peserta Didik (14 Modul)**: Dashboard Utama, Self-Check (instrumen *configurable*), Materi Edukasi, Strategi Anti-Prokrastinasi, Aturan 2 Menit, Timer Pomodoro persisten (berbasis timestamp server), Time Blocking, Studi Kasus Interaktif, Kuis, Refleksi Diri privat, Action Plan 1 Minggu, Self-Reward, Riwayat Progres, Profil.
3. **Guru BK (7 Modul)**: Dashboard, Daftar Siswa Binaan (terisolasi sesuai penugasan), Detail Perkembangan & Action Plan, Pemantauan Self-Check sesuai kebijakan privasi, Catatan Pendampingan, Notifikasi, Profil.
4. **Administrator (12 Modul)**: Dashboard Statistik agregat, Manajemen & Detail Pendaftaran, Manajemen Pengguna (`approved`/`suspended`), Peserta Didik & Penugasan BK, Guru BK, Materi, Kuis & Pertanyaan, Konfigurasi Self-Check, Notifikasi, Audit Log, Pengaturan Sistem.

## Cara Menjalankan di Lokal

1. **Salin konfigurasi environment:**
   ```bash
   cp .env.example .env
   ```
   Lalu isi `DATABASE_URL`, `SESSION_SECRET`, `CSRF_SECRET`, serta `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di file `.env` (file `.env` tidak pernah di-commit ke Git).

2. **Install seluruh dependencies:**
   ```bash
   npm run install:all
   ```

3. **Jalankan migrasi Prisma & seed awal:**
   ```bash
   cd backend
   npx prisma migrate dev --name init
   npm run prisma:seed
   ```

4. **Jalankan backend dan frontend secara paralel (2 terminal):**
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

5. **Build & Test:**
   ```bash
   npm run typecheck
   npm run build
   npm run test:backend
   npm run test:frontend
   ```

Lihat dokumentasi endpoint lengkap di [docs/api.md](docs/api.md).
