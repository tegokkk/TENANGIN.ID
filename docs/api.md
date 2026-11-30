# Dokumentasi REST API — Platform MULAI

Base URL (Development): `http://localhost:4000/api`

## Mekanisme Keamanan
1. **Autentikasi Cookie Sesi**: Setelah `POST /api/auth/login` berhasil, server menetapkan cookie `httpOnly` (`mulai_sid`) yang terikat pada tabel `sessions` di MySQL.
2. **Proteksi CSRF**: Semua request mutasi (`POST`, `PUT`, `PATCH`, `DELETE`) wajib menyertakan header `X-CSRF-Token`. Token awal diperoleh dari `GET /api/auth/csrf`, dan diperbarui melalui respons `POST /api/auth/login` maupun `GET /api/auth/me`.
3. **Format Respons Standar**:
   - Sukses: `{ "success": true, "data": ... }`
   - Gagal: `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`

---

## 1. Autentikasi & Pendaftaran (`/api/auth`)

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/auth/csrf` | Publik | Mengambil token CSRF dan cookie CSRF. |
| `POST` | `/auth/register` | Publik | Pendaftaran `student` atau `counselor` (status selalu `pending`, tidak menerima `admin`). |
| `POST` | `/auth/status-check` | Publik | Cek status pendaftaran via `email` dan `trackingCode`. |
| `POST` | `/auth/reapply` | Publik (terverifikasi password) | Mengajukan ulang pendaftaran yang berstatus `rejected`. |
| `POST` | `/auth/login` | Publik | Login akun berstatus `approved`. Status `pending`/`rejected`/`suspended` ditolak (`403`). |
| `POST` | `/auth/logout` | Terautentikasi | Menghapus sesi aktif dan cookie. |
| `GET` | `/auth/me` | Terautentikasi | Mengambil profil pengguna aktif, peran, jumlah notifikasi, dan token CSRF. |
| `PATCH` | `/auth/profile` | Terautentikasi | Memperbarui profil pribadi (tidak dapat mengubah `role` atau `status`). |
| `PATCH` | `/auth/email` | `admin` | Mengubah email login administrator setelah verifikasi kata sandi saat ini. |
| `PATCH` | `/auth/password` | Terautentikasi | Mengubah kata sandi dan mencabut sesi perangkat lain. |

---

## 2. Materi & Self-Check (`/api/materials`, `/api/self-check`)

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/materials/public` | Publik | Ringkasan kategori dan materi edukasi non-sensitif. |
| `GET` | `/materials` | Terautentikasi | Daftar materi lengkap beserta status penyelesaian pengguna. |
| `POST` | `/materials/:id/complete` | `student` | Menandai materi telah selesai dibaca. |
| `GET` | `/self-check/config` | `student` | Mengambil instrumen Self-Check aktif (configurable). |
| `POST` | `/self-check/submit` | `student` | Mengirim jawaban Self-Check, menghitung skor & interpretasi edukatif di server. |
| `GET` | `/self-check/history` | `student` | Riwayat hasil Self-Check pribadi peserta didik. |

---

## 3. Modul Peserta Didik (`/api/student`) — Role `student`

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/student/dashboard` | Ringkasan progres belajar, Action Plan aktif, jadwal hari ini, catatan BK yang dibagikan. |
| `GET` | `/student/history` | Riwayat aktivitas pribadi terpadu. |
| `GET` / `POST` | `/student/two-minute` | Melihat & mencatat penyelesaian strategi Aturan 2 Menit. |
| `GET` | `/student/pomodoro/active` | Mengambil sesi Pomodoro aktif beserta `remainingSeconds` dan `serverNow`. |
| `GET` | `/student/pomodoro/history` | Riwayat sesi Pomodoro. |
| `POST` | `/student/pomodoro/start` | Memulai sesi `focus` (1500s) atau `short_break` (300s). |
| `POST` | `/student/pomodoro/:id/pause` | Menjeda sesi Pomodoro aktif. |
| `POST` | `/student/pomodoro/:id/resume` | Melanjutkan sesi yang dijeda. |
| `POST` | `/student/pomodoro/:id/complete` | Menyelesaikan sesi Pomodoro. |
| `POST` | `/student/pomodoro/:id/cancel` | Mereset/membatalkan sesi aktif. |
| `GET` / `POST` | `/student/time-blocks` | Mengambil (filter `date=YYYY-MM-DD`) & membuat jadwal Time Blocking. |
| `PATCH` / `DELETE` | `/student/time-blocks/:id` | Mengubah jadwal/status atau menghapus blok waktu. |
| `GET` / `POST` | `/student/action-plans` | Mengambil & membuat Action Plan 1 minggu. |
| `PATCH` / `DELETE` | `/student/action-plans/:id` | Memperbarui rencana, klaim Self-Reward (wajib semua tugas `done`), atau hapus. |
| `POST` | `/student/action-plans/:id/tasks` | Menambah langkah tugas pada Action Plan. |
| `PATCH` / `DELETE` | `/student/action-plan-tasks/:taskId` | Memperbarui status (`todo`/`in_progress`/`done`) atau menghapus tugas. |
| `GET` / `POST` / `DELETE` | `/student/reflections` | Jurnal refleksi diri privat milik siswa. |
| `GET` | `/student/quizzes` & `/student/quizzes/:id` | Daftar kuis & soal aktif (tanpa kunci jawaban). |
| `POST` | `/student/quizzes/:id/submit` | Mengirim jawaban kuis dan menerima skor serta pembahasan. |
| `GET` / `POST` | `/student/case-studies` | Daftar studi kasus & pengiriman pilihan respons. |

---

## 4. Modul Guru BK (`/api/counselor`) — Role `counselor`

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/counselor/dashboard` | Ringkasan statistik khusus siswa binaan aktif. |
| `GET` | `/counselor/students` | Daftar peserta didik yang ditugaskan (`isActive = true`). |
| `GET` | `/counselor/students/:studentProfileId` | Detail perkembangan, Action Plan, Self-Check (jika diizinkan), & catatan pendampingan. Menolak (`403`) jika bukan binaan. |
| `POST` | `/counselor/students/:studentProfileId/notes` | Membuat catatan pendampingan (opsional dibagikan ke siswa). |
| `GET` | `/counselor/notes` | Daftar catatan pendampingan milik Guru BK. |

---

## 5. Modul Administrator (`/api/admin`) — Role `admin`

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/admin/stats` | Statistik agregat sistem (tanpa refleksi pribadi siswa). |
| `GET` / `GET :id` | `/admin/registrations` | Daftar & detail permintaan pendaftaran. |
| `POST` | `/admin/registrations/:id/approve` | Menyetujui pendaftaran secara transaksional + audit log + notifikasi. |
| `POST` | `/admin/registrations/:id/reject` | Menolak pendaftaran dengan alasan wajib + audit log + notifikasi. |
| `GET` / `PATCH :id/status` | `/admin/users` | Manajemen pengguna & suspend/aktivasi akun. |
| `GET` | `/admin/students` & `/admin/counselors` | Daftar siswa dan Guru BK. |
| `POST` | `/admin/counselors` | Membuat akun Guru BK aktif. |
| `POST` / `PATCH :id/deactivate` | `/admin/assignments` | Menugaskan atau melepas relasi siswa–Guru BK. |
| `GET` / `POST` / `PATCH` / `DELETE` | `/admin/materials` | CRUD materi pembelajaran. |
| `GET` / `POST` / `PATCH` / `DELETE` | `/admin/quizzes` | CRUD kuis dan pertanyaan. |
| `GET` / `PATCH` / `POST` / `DELETE` | `/admin/self-check/config` | Konfigurasi instrumen Self-Check. |
| `GET` | `/admin/audit-logs` | Daftar audit log sistem. |
| `GET` / `PUT` | `/admin/settings` | Konfigurasi kebijakan sistem. |

---

## 6. Notifikasi (`/api/notifications`)

- `GET /notifications` — Daftar notifikasi pengguna aktif.
- `PATCH /notifications/:id/read` — Tandai satu notifikasi telah dibaca.
- `POST /notifications/read-all` — Tandai seluruh notifikasi telah dibaca.
