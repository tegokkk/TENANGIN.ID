import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';

export function PublicFooter() {
  return (
    <footer className="mt-20 border-t border-brand-200/80 bg-[#faf9f5]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="md" />
            <div>
              <p className="text-base font-extrabold text-brand-800">
                TENANGIN<span className="text-brand-400">.ID</span>
              </p>
              <p className="text-xs text-brand-700/80">Temukan Ketenangan, Kelola Tekanan.</p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
            Media layanan bimbingan dan konseling digital interaktif bagi peserta didik untuk
            menemukan ketenangan, mengelola tekanan belajar, dan membangun kebiasaan produktif.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-200/50 px-3 py-2 text-xs text-brand-900">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            <span>Media edukasi BK — bukan alat diagnosis psikologis atau pengganti konseling profesional.</span>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold text-brand-900">Jelajahi</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/tentang-mulai" className="hover:text-brand-600">Tentang TENANGIN.ID</Link></li>
            <li><Link to="/panduan-penggunaan" className="hover:text-brand-600">Panduan Penggunaan</Link></li>
            <li><Link to="/pengenalan-prokrastinasi" className="hover:text-brand-600">Kelola Tekanan & Prokrastinasi</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold text-brand-900">Akses Akun</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/login" className="hover:text-brand-600">Masuk Siswa (NISN)</Link></li>
            <li><Link to="/login/bk" className="hover:text-brand-600">Masuk Guru BK</Link></li>
            <li><Link to="/superadmin/login" className="hover:text-brand-600">Portal Superadmin</Link></li>
            <li><Link to="/register" className="hover:text-brand-600">Daftar Siswa / Guru BK</Link></li>
            <li><Link to="/status-pendaftaran" className="hover:text-brand-600">Cek Status Pendaftaran</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-brand-200/60 py-4 text-center text-xs text-slate-500">
        Platform Bimbingan dan Konseling Digital TENANGIN.ID — Keamanan dan privasi peserta didik diutamakan.
      </div>
    </footer>
  );
}
