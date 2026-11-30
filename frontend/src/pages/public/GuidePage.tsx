import { Link } from 'react-router-dom';
import { CheckCircle2, HeartHandshake, ShieldCheck } from 'lucide-react';
import { PublicLayout } from './PublicLayout';

const steps = [
  {
    no: '1',
    title: 'Daftar & Persetujuan Data (F1)',
    desc: 'Peserta didik mendaftar menggunakan NISN, kata sandi, dan menyetujui informasi privasi serta pernyataan bahwa TENANGIN.ID bukan layanan darurat. Superadmin memverifikasi pendaftaran.',
  },
  {
    no: '2',
    title: 'Masuk dengan NISN & Cek Suasana Hati (F2)',
    desc: 'Setelah disetujui, siswa masuk hanya dengan NISN dan kata sandi, lalu memilih suasana hati harian serta mengisi skrining stres mandiri yang menampilkan hasil deskriptif tanpa label negatif.',
  },
  {
    no: '3',
    title: 'Catat Jurnal Pemicu & Pikiran (F3)',
    desc: 'Tuliskan situasi yang memicu tekanan, pikiran yang muncul, perasaan yang dirasakan, lalu latih pikiran alternatif yang lebih realistis. Catatan ini privat milikmu.',
  },
  {
    no: '4',
    title: 'Latihan Menenangkan Diri 3–5 Menit (F4)',
    desc: 'Pilih latihan sukarela: Napas 4-6, Relaksasi Otot Progresif, atau Mindfulness 3 Menit. Latihan dapat dimulai, dijeda, atau dihentikan kapan saja.',
  },
  {
    no: '5',
    title: 'Atur Beban, Pengingat & Refleksi Mingguan (F5–F7)',
    desc: 'Pecah tugas besar menjadi langkah kecil, jadwalkan waktu istirahat dan tidur, atur pengingat ramah, lalu isi refleksi mingguan (apa yang membantu, hambatan, rencana perbaikan).',
  },
  {
    no: '6',
    title: 'Tombol "Butuh bicara?" ke Guru BK (F9)',
    desc: 'Jika kamu merasa butuh dukungan lebih lanjut, ketuk tombol "Butuh bicara?" yang selalu terlihat di setiap layar untuk mengirim permintaan bantuan sukarela ke Guru BK.',
  },
];

export function GuidePage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="card-surface p-6 sm:p-10">
          <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">
            Panduan Penggunaan TENANGIN.ID
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Alur penggunaan dirancang sederhana dan bertahap mengikuti siklus regulasi diri mingguan: catat, tenangkan,
            refleksikan, dan susun rencana baru.
          </p>

          <div className="mt-8 space-y-4">
            {steps.map((s) => (
              <div key={s.no} className="flex gap-4 rounded-2xl border border-brand-100 bg-brand-50/50 p-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-sm font-extrabold text-white">
                  {s.no}
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-brand-900">{s.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-brand-200 bg-white p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-800">
                <ShieldCheck className="h-4 w-4 text-brand-600" />
                Untuk Guru BK
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Masuk melalui <Link to="/login/bk" className="font-bold text-brand-700 underline">Portal Guru BK</Link>{' '}
                untuk melihat ringkasan agregat perkembangan siswa, menanggapi permintaan “Butuh bicara?”, dan memberi
                umpan balik singkat.
              </p>
            </div>
            <div className="rounded-2xl border border-brand-200 bg-white p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-800">
                <HeartHandshake className="h-4 w-4 text-brand-600" />
                Bantuan Segera
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Website ini bukan layanan darurat. Bila mengalami tekanan berat atau krisis, segera hubungi Guru BK,
                orang dewasa yang dipercaya, atau layanan darurat setempat.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/login" className="btn-primary">
              <CheckCircle2 className="h-4 w-4" />
              Mulai Masuk (Siswa)
            </Link>
            <Link to="/register" className="btn-secondary">
              Daftar Akun Baru
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
