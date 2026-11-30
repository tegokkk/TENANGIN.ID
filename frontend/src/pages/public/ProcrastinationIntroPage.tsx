import { Link } from 'react-router-dom';
import { Brain, HeartHandshake, Moon, Wind } from 'lucide-react';
import { PublicLayout } from './PublicLayout';

const topics = [
  {
    title: 'Memahami Stres Akademik',
    desc: 'Stres akademik adalah respons fisik dan psikologis terhadap tuntutan belajar seperti tugas menumpuk, ujian, atau target prestasi. Merasa tertekan itu wajar — yang penting adalah mengenali tandanya lebih awal.',
    icon: <Brain className="h-5 w-5 text-brand-600" />,
  },
  {
    title: 'Teknik Menenangkan Diri (Napas 4-6 & Relaksasi Otot)',
    desc: 'Menarik napas perlahan 4 detik dan menghembuskan 6 detik membantu menurunkan ketegangan tubuh. Relaksasi otot progresif dan mindfulness 3 menit dapat dilakukan kapan saja sebelum belajar atau ujian.',
    icon: <Wind className="h-5 w-5 text-brand-600" />,
  },
  {
    title: 'Kualitas Tidur & Pengaturan Beban Tugas',
    desc: 'Begadang terus-menerus memperburuk regulasi emosi. Memecah tugas besar menjadi langkah kecil dan menjadwalkan waktu istirahat serta tidur yang cukup membantu pikiran tetap jernih.',
    icon: <Moon className="h-5 w-5 text-brand-600" />,
  },
  {
    title: 'Kapan Perlu Meminta Bantuan Guru BK?',
    desc: 'Jika tekanan belajar terasa sulit ditangani sendiri, mengganggu tidur, atau membuatmu kewalahan beberapa hari berturut-turut, jangan ragu menggunakan tombol "Butuh bicara?" atau menemui Guru BK secara langsung.',
    icon: <HeartHandshake className="h-5 w-5 text-brand-600" />,
  },
];

export function ProcrastinationIntroPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="card-surface p-6 sm:p-10">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brand-600">
            Psikoedukasi Dasar TENANGIN.ID
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-brand-900 sm:text-3xl">
            Mengenal Stres Akademik dan Regulasi Emosi
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Stres bukan tanda kelemahan. Dengan mengenali pemicu, melatih pikiran alternatif yang realistis, dan
            menenangkan tubuh dalam durasi singkat, kamu bisa mengelola tekanan belajar dengan lebih sehat.
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {topics.map((t) => (
              <div key={t.title} className="rounded-2xl border border-brand-100 bg-brand-50/50 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm">
                  {t.icon}
                </div>
                <h2 className="mt-3 text-base font-extrabold text-brand-900">{t.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{t.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login" className="btn-primary">
              Masuk untuk Mulai Berlatih
            </Link>
            <Link to="/register" className="btn-secondary">
              Daftar Akun Siswa
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
