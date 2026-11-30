import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, GraduationCap, ShieldCheck, UserCog } from 'lucide-react';
import { ApiClientError } from '../../api/client';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PublicLayout } from './PublicLayout';

export type LoginPortalMode = 'student' | 'counselor' | 'superadmin';

const ROLE_TABS: Array<{
  id: LoginPortalMode;
  label: string;
  title: string;
  subtitle: string;
  buttonLabel: string;
  buttonClass: string;
  badgeClass: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'student',
    label: 'Siswa',
    title: 'Masuk Akun Siswa',
    subtitle: 'Gunakan NISN dan kata sandi yang telah disetujui Superadmin',
    buttonLabel: 'Masuk ke Panel Siswa',
    buttonClass: 'bg-brand-600 hover:bg-brand-700 text-white',
    badgeClass: 'bg-brand-200/70 text-brand-800',
    icon: <GraduationCap className="h-4 w-4" />,
  },
  {
    id: 'counselor',
    label: 'Guru BK',
    title: 'Masuk Akun Guru BK',
    subtitle: 'Gunakan email dan kata sandi Guru BK yang telah aktif',
    buttonLabel: 'Masuk ke Panel Guru BK',
    buttonClass: 'bg-brand-800 hover:bg-brand-900 text-white',
    badgeClass: 'bg-mint-100 text-brand-800',
    icon: <UserCog className="h-4 w-4" />,
  },
  {
    id: 'superadmin',
    label: 'Superadmin',
    title: 'Masuk Panel Superadmin',
    subtitle: 'Kelola sistem dan persetujuan pendaftaran Siswa & Guru BK',
    buttonLabel: 'Masuk ke Panel Superadmin',
    buttonClass: 'bg-brand-900 hover:bg-brand-800 text-brand-200',
    badgeClass: 'bg-brand-900 text-brand-300',
    icon: <ShieldCheck className="h-4 w-4" />,
  },
];

export function LoginPage({ mode = 'student' }: { mode?: LoginPortalMode }) {
  const { loginStudent, loginCounselor, loginSuperadmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [activeRole, setActiveRole] = useState<LoginPortalMode>(mode);
  const [nisn, setNisn] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    code: string;
    message: string;
    trackingCode?: string;
    rejectionReason?: string | null;
  } | null>(null);

  useEffect(() => {
    setActiveRole(mode);
  }, [mode]);

  const currentTab = ROLE_TABS.find((t) => t.id === activeRole) ?? ROLE_TABS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNotice(null);
    setSubmitting(true);

    try {
      const cleanNisn = nisn.replace(/\D/g, '');
      const me =
        activeRole === 'student'
          ? await loginStudent(cleanNisn, password)
          : activeRole === 'counselor'
          ? await loginCounselor(email.trim(), password)
          : await loginSuperadmin(email.trim(), password);

      toast.success('Selamat datang kembali', `Berhasil masuk sebagai ${me.fullName}`);
      if (me.role === 'admin') navigate('/superadmin');
      else if (me.role === 'counselor') navigate('/bk');
      else navigate('/siswa');
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (['ACCOUNT_PENDING', 'ACCOUNT_REJECTED', 'ACCOUNT_SUSPENDED'].includes(err.code)) {
          setStatusNotice({
            code: err.code,
            message: err.message,
            trackingCode: err.details?.trackingCode as string | undefined,
            rejectionReason: err.details?.rejectionReason as string | null | undefined,
          });
        }
        toast.error('Tidak dapat masuk', err.message);
      } else {
        toast.error('Gagal masuk', 'Periksa koneksi Anda dan coba kembali.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-md px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-brand-200 bg-white p-6 shadow-soft sm:p-8">
          <div className="flex flex-col items-center text-center">
            <BrandLogo variant="wide" size="lg" />
            <h1 className="mt-4 text-xl font-extrabold text-brand-900">{currentTab.title}</h1>
            <p className="mt-1 text-xs text-slate-500">{currentTab.subtitle}</p>
          </div>

          {/* Pilihan 3 Role: Siswa, Guru BK, Superadmin */}
          <div className="mt-5 grid grid-cols-3 gap-1.5 rounded-2xl border border-brand-200/80 bg-[#faf9f5] p-1.5">
            {ROLE_TABS.map((tab) => {
              const isSelected = activeRole === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveRole(tab.id);
                    setStatusNotice(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition ${
                    isSelected
                      ? tab.id === 'superadmin'
                        ? 'bg-brand-900 text-brand-200 shadow-sm'
                        : tab.id === 'counselor'
                        ? 'bg-brand-800 text-white shadow-sm'
                        : 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-brand-100/70 hover:text-brand-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {statusNotice && (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">Akses Akun Belum Aktif</p>
                  <p className="mt-1 text-xs leading-relaxed">{statusNotice.message}</p>
                  {statusNotice.rejectionReason && (
                    <p className="mt-2 rounded-lg bg-white/80 p-2 text-xs text-rose-700">
                      <strong>Alasan penolakan:</strong> {statusNotice.rejectionReason}
                    </p>
                  )}
                  {statusNotice.trackingCode && (
                    <p className="mt-2 text-xs">
                      Kode pendaftaran: <strong className="font-mono">{statusNotice.trackingCode}</strong>
                    </p>
                  )}
                  <Link
                    to="/status-pendaftaran"
                    className="mt-2 inline-block text-xs font-bold text-brand-700 hover:underline"
                  >
                    Buka Halaman Status Pendaftaran
                  </Link>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {activeRole === 'student' ? (
              <div>
                <label className="mb-1.5 block text-xs font-bold text-brand-900">NISN</label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="username"
                  required
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="Masukkan NISN Anda (contoh: 0081234567)"
                  className="input-field"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-bold text-brand-900">
                  {activeRole === 'counselor' ? 'Email Guru BK' : 'Email Superadmin'}
                </label>
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={activeRole === 'counselor' ? 'bk@tenangin.id' : 'superadmin@tenangin.id'}
                  className="input-field"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-brand-900">Kata Sandi</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full rounded-xl py-3 text-sm font-bold shadow-sm transition disabled:opacity-50 ${currentTab.buttonClass}`}
            >
              {submitting ? 'Memverifikasi...' : currentTab.buttonLabel}
            </button>
          </form>

          <div className="mt-6 space-y-2 border-t border-brand-100 pt-4 text-center text-xs text-slate-600">
            {activeRole !== 'superadmin' && (
              <p>
                Belum punya akun?{' '}
                <Link to="/register" className="font-bold text-brand-600 hover:underline">
                  Daftar Sekarang
                </Link>{' '}
                •{' '}
                <Link to="/status-pendaftaran" className="font-bold text-brand-800 hover:underline">
                  Cek Status
                </Link>
              </p>
            )}
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-600" />
              <span>Koneksi dilindungi autentikasi sesi aman TENANGIN.ID</span>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
