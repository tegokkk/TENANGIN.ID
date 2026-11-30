import { Link } from 'react-router-dom';
import { BookOpen, Brain, HeartHandshake, ShieldCheck, Wind } from 'lucide-react';
import { PublicLayout } from './PublicLayout';

const pillars = [
  {
    title: 'Stres Akademik',
    desc: 'Tekanan belajar (tugas, ujian, tuntutan akademik) dapat menimbulkan ketegangan fisik maupun psikologis. TENANGIN.ID menormalkan stres sebagai respons wajar yang dapat dipelajari cara mengelolanya.',
    icon: <BookOpen className="h-5 w-5 text-brand-600" />,
  },
  {
    title: 'Regulasi Emosi (Cognitive Reappraisal)',
    desc: 'Melalui jurnal situasi–pikiran–perasaan, peserta didik diajak mengenali pikiran yang memperbesar tekanan dan menyusun pikiran alternatif yang realistis tanpa paksaan berpikir positif.',
    icon: <Brain className="h-5 w-5 text-brand-600" />,
  },
  {
    title: 'Relaksasi & Mindfulness 3–5 Menit',
    desc: 'Latihan napas 4-6, relaksasi otot progresif, dan mindfulness singkat ditawarkan secara sukarela sebagai keterampilan pendukung untuk meredakan ketegangan sehari-hari.',
    icon: <Wind className="h-5 w-5 text-brand-600" />,
  },
  {
    title: 'Peran Guru BK & Batas Otomatisasi',
    desc: 'Guru BK menerima ringkasan agregat (bukan catatan jurnal pribadi) dan menerima permintaan bantuan sukarela ("Butuh bicara?"). Keputusan tindak lanjut tetap berada pada Guru BK.',
    icon: <HeartHandshake className="h-5 w-5 text-brand-600" />,
  },
];

export function AboutMulaiPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="card-surface p-6 sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-200/70 px-3 py-1 text-xs font-bold text-brand-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            Tentang Platform
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-brand-900 sm:text-3xl">
            TENANGIN.ID — Website Digital Manajemen Stres Akademik & Regulasi Emosi
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            <strong>Tenangin</strong> dalam bahasa sehari-hari berarti membantu diri sendiri atau orang lain menjadi
            tenang. TENANGIN.ID dikembangkan sebagai alat bantu layanan Bimbingan dan Konseling (BK) bidang pribadi
            dan belajar bagi peserta didik jenjang SMA/MA/sederajat agar dapat berlatih menenangkan diri, mengenali
            pemicu stres, dan melakukan refleksi mingguan di luar jam layanan tatap muka.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {pillars.map((item) => (
              <div key={item.title} className="rounded-2xl border border-brand-100 bg-brand-50/50 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm">
                  {item.icon}
                </div>
                <h2 className="mt-3 text-base font-extrabold text-brand-900">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs leading-relaxed text-amber-900">
            <p className="font-bold">Batasan Produk & Etika Layanan BK</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Tidak melakukan diagnosis klinis atau memberikan label otomatis kepada peserta didik.</li>
              <li>Bukan terapi, bukan layanan darurat, dan tidak menggantikan konseling tatap muka dengan Guru BK.</li>
              <li>Tidak menampilkan peringkat antarpeserta didik (leaderboard) dan tidak memberi hukuman bila berhenti berlatih.</li>
              <li>Catatan jurnal pemicu & pikiran bersifat pribadi dan tidak dapat dibaca Guru BK tanpa persetujuan peserta didik.</li>
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/panduan-penggunaan" className="btn-primary">
              Lihat Panduan Penggunaan
            </Link>
            <Link to="/register" className="btn-secondary">
              Daftar Akun TENANGIN.ID
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
