import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, Layers, Shield, Smartphone, Timer, Zap } from 'lucide-react';
import { StudentLayout } from './StudentLayout';

const strategyCards = [
  {
    title: 'Memecah Tugas Besar (Task Slicing)',
    desc: 'Ubah tugas umum seperti "Buat laporan IPS" menjadi 3-4 sub-tugas kecil berdurasi 10–15 menit agar otak tidak merasa kewalahan.',
    actionLabel: 'Susun di Action Plan',
    to: '/student/action-plan',
    icon: <Layers className="h-5 w-5 text-indigo-600" />,
  },
  {
    title: 'Aturan 2 Menit (Anti-Hambatan Awal)',
    desc: 'Komitmen memulai cukup 2 menit saja. Setelah melewati 2 menit pertama, rasa enggan biasanya menurun drastis.',
    actionLabel: 'Buka Simulasi 2 Menit',
    to: '/student/two-minute',
    icon: <Zap className="h-5 w-5 text-emerald-600" />,
  },
  {
    title: 'Fokus Terjadwal dengan Pomodoro',
    desc: 'Bekerja penuh selama 25 menit tanpa berpindah aplikasi, lalu istirahat 5 menit secara sadar.',
    actionLabel: 'Mulai Timer Pomodoro',
    to: '/student/pomodoro',
    icon: <Timer className="h-5 w-5 text-amber-600" />,
  },
  {
    title: 'Mengendalikan Distraksi Gawai',
    desc: 'Aktifkan mode senyap dan letakkan ponsel di luar jangkauan selama blok belajar berlangsung.',
    actionLabel: 'Atur Time Blocking',
    to: '/student/time-blocking',
    icon: <Smartphone className="h-5 w-5 text-rose-600" />,
  },
  {
    title: 'Menghadapi Perfeksionisme & Takut Salah',
    desc: 'Mulai dengan draf pertama yang sederhana. Salah saat latihan adalah petunjuk belajar, bukan kegagalan.',
    actionLabel: 'Latih di Studi Kasus',
    to: '/student/case-studies',
    icon: <Shield className="h-5 w-5 text-sky-600" />,
  },
  {
    title: 'Konsistensi Mingguan & Self-Reward',
    desc: 'Rencanakan hadiah kecil yang sehat setiap kali target belajar satu minggu berhasil dituntaskan.',
    actionLabel: 'Kelola Self-Reward',
    to: '/student/self-reward',
    icon: <CalendarClock className="h-5 w-5 text-teal-600" />,
  },
];

export function StrategiesPage() {
  return (
    <StudentLayout
      title="Strategi Anti-Prokrastinasi"
      subtitle="Panduan taktik praktis yang langsung terhubung dengan fitur-fitur MULAI"
    >
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {strategyCards.map((s) => (
          <div key={s.title} className="card-surface flex flex-col justify-between p-6">
            <div>
              <div className="inline-flex rounded-xl bg-slate-50 p-3">{s.icon}</div>
              <h2 className="mt-4 text-base font-bold text-slate-900">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
            </div>
            <Link
              to={s.to}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 hover:text-brand-700"
            >
              {s.actionLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ))}
      </div>
    </StudentLayout>
  );
}
