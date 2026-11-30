import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Brain,
  CalendarClock,
  CheckCircle2,
  HeartHandshake,
  NotebookPen,
  ShieldCheck,
  Smile,
  Sparkles,
  Wind,
} from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { PublicLayout } from './PublicLayout';

const weeklyCycle = [
  {
    step: '01',
    name: 'Beranda & Cek Mood',
    desc: 'Kenali suasana hati harian dan lakukan skrining stres akademik mandiri dengan hasil deskriptif tanpa label negatif.',
    icon: <Smile className="h-5 w-5" />,
    tone: 'bg-brand-50 text-brand-700 border-brand-200',
  },
  {
    step: '02',
    name: 'Tenang (3–5 Menit)',
    desc: 'Latihan napas 4-6, relaksasi otot progresif, dan mindfulness singkat yang sukarela untuk meredakan ketegangan.',
    icon: <Wind className="h-5 w-5" />,
    tone: 'bg-mint-50 text-brand-800 border-mint-200',
  },
  {
    step: '03',
    name: 'Catat Pemicu & Pikiran',
    desc: 'Tulis situasi, pikiran, dan perasaan, lalu latih pikiran alternatif yang lebih realistis (cognitive reappraisal).',
    icon: <Brain className="h-5 w-5" />,
    tone: 'bg-brand-100/70 text-brand-800 border-brand-200',
  },
  {
    step: '04',
    name: 'Refleksi Mingguan',
    desc: 'Evaluasi apa yang membantu, apa hambatannya, dan susun rencana perbaikan minggu depan dengan tenang.',
    icon: <NotebookPen className="h-5 w-5" />,
    tone: 'bg-amber-50 text-amber-800 border-amber-200',
  },
];

const coreFeatures = [
  {
    code: 'F1–F2',
    title: 'Persetujuan Data & Cek Suasana Hati',
    desc: 'Transparansi data minimal, cek suasana hati harian, serta skrining stres mandiri yang deskriptif dan suportif.',
    icon: <ShieldCheck className="h-5 w-5 text-brand-600" />,
  },
  {
    code: 'F3–F4',
    title: 'Jurnal Pikiran & Latihan Menenangkan Diri',
    desc: 'Jurnal situasi–pikiran–perasaan yang privat serta panduan napas 4-6, relaksasi otot, dan mindfulness 3–5 menit.',
    icon: <Wind className="h-5 w-5 text-brand-600" />,
  },
  {
    code: 'F5–F7',
    title: 'Perencana Beban, Pengingat & Refleksi',
    desc: 'Pecah tugas besar menjadi langkah kecil, atur jadwal istirahat/tidur, pengingat ramah, dan refleksi mingguan.',
    icon: <CalendarClock className="h-5 w-5 text-brand-600" />,
  },
  {
    code: 'F8–F9',
    title: 'Pustaka Psikoedukasi & Jalur Guru BK',
    desc: 'Artikel singkat tentang stres & tidur, tombol "Butuh bicara?" di setiap layar, dan dasbor agregat untuk Guru BK.',
    icon: <HeartHandshake className="h-5 w-5 text-brand-600" />,
  },
];

export function HomePage() {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:pt-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-200/50 px-3.5 py-1.5 text-xs font-semibold text-brand-800 shadow-sm">
              <Sparkles className="h-4 w-4 text-brand-600" />
              Website Digital Manajemen Stres Akademik & Regulasi Emosi — SMA/MA/Sederajat
            </div>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-brand-900 sm:text-5xl sm:leading-tight">
              Temukan Ketenangan, Kelola Tekanan Belajar Bersama{' '}
              <span className="text-brand-600">
                TENANGIN<span className="text-brand-400">.ID</span>
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Alat bantu layanan Bimbingan dan Konseling (BK) digital bagi peserta didik untuk mengenali suasana hati,
              melatih regulasi emosi, menenangkan diri dalam 3–5 menit, dan terhubung secara sukarela dengan Guru BK.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/login" className="btn-primary px-6 py-3">
                Masuk Siswa (NISN)
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login/bk" className="btn-secondary px-5 py-3">
                Masuk Guru BK
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-brand-700 hover:text-brand-900 hover:underline"
              >
                Daftar Akun Baru
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" />
                Tanpa diagnosis & tanpa label negatif
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" />
                Catatan pribadi tetap privat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" />
                Tanpa peringkat atau hukuman
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="card-surface overflow-hidden p-6 sm:p-8">
              <div className="flex flex-col items-center text-center">
                <BrandLogo variant="wide" size="xl" />
                <p className="mt-4 text-sm font-bold text-brand-800">
                  Ruang Latihan Mandiri & Pendampingan BK Sekolah
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Stres akademik adalah respons yang wajar terhadap tuntutan belajar — bukan kelemahan pribadi.
                  Keterampilan menenangkan diri dapat dipelajari dan dilatih secara bertahap.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 text-left">
                <div className="rounded-xl border border-brand-100 bg-brand-50/70 p-3">
                  <p className="text-xs font-extrabold text-brand-800">3–5 Menit</p>
                  <p className="mt-0.5 text-[11px] text-slate-600">Latihan napas, relaksasi otot & mindfulness</p>
                </div>
                <div className="rounded-xl border border-brand-100 bg-brand-50/70 p-3">
                  <p className="text-xs font-extrabold text-brand-800">Privat & Aman</p>
                  <p className="mt-0.5 text-[11px] text-slate-600">Guru BK hanya melihat ringkasan agregat</p>
                </div>
                <div className="rounded-xl border border-brand-100 bg-brand-50/70 p-3">
                  <p className="text-xs font-extrabold text-brand-800">Tombol Bantuan</p>
                  <p className="mt-0.5 text-[11px] text-slate-600">“Butuh bicara?” selalu tersedia ke Guru BK</p>
                </div>
                <div className="rounded-xl border border-brand-100 bg-brand-50/70 p-3">
                  <p className="text-xs font-extrabold text-brand-800">Sukarela</p>
                  <p className="mt-0.5 text-[11px] text-slate-600">Pengingat ramah yang dapat diatur/dimatikan</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Siklus Mingguan */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brand-600">
            Siklus Regulasi Diri Mingguan
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-brand-900 sm:text-3xl">
            Empat Ruang Utama di TENANGIN.ID
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Dirancang sederhana dengan sedikit input per layar agar peserta didik nyaman berlatih kapan saja.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {weeklyCycle.map((item) => (
            <div key={item.step} className="card-surface p-5">
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.tone}`}>
                {item.icon}
              </div>
              <p className="mt-4 font-mono text-xs font-bold text-brand-600">LANGKAH {item.step}</p>
              <h3 className="mt-1 text-base font-extrabold text-brand-900">{item.name}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9 Fitur Inti */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2">
          {coreFeatures.map((feat) => (
            <div key={feat.code} className="card-surface flex gap-4 p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-100">
                {feat.icon}
              </div>
              <div>
                <span className="rounded-md bg-brand-200/70 px-2 py-0.5 text-[10px] font-extrabold text-brand-800">
                  FITUR {feat.code}
                </span>
                <h3 className="mt-1.5 text-base font-extrabold text-brand-900">{feat.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Batasan Etika */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="rounded-3xl border border-brand-200 bg-brand-900 p-6 text-brand-50 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-800 px-3 py-1 text-xs font-bold text-brand-300">
                <Bell className="h-3.5 w-3.5" />
                Prinsip Etika, Privasi & Batas Otomatisasi
              </div>
              <h2 className="mt-3 text-xl font-extrabold text-white sm:text-2xl">
                Alat Bantu Layanan BK — Bukan Diagnosis & Bukan Layanan Darurat
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-brand-100/90">
                TENANGIN.ID tidak melakukan diagnosis klinis, tidak memberikan label otomatis, dan tidak menggantikan
                konseling tatap muka. Keputusan tindak lanjut layanan tetap menjadi kewenangan profesional Guru BK.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/tentang-mulai"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-400 px-5 py-3 text-sm font-extrabold text-brand-900 transition hover:bg-brand-300"
              >
                <BookOpen className="h-4 w-4" />
                Pelajari Landasan & Etika
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
