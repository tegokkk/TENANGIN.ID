import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, ShieldCheck, UserPlus } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { PublicLayout } from './PublicLayout';

interface RegisterResponse {
  trackingCode: string;
  status: string;
  requestedRole: string;
  message: string;
}

export function RegisterPage() {
  const toast = useToast();
  const [requestedRole, setRequestedRole] = useState<'student' | 'counselor'>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [gradeLevel, setGradeLevel] = useState<number>(10);
  const [className, setClassName] = useState('');
  const [nisnOrNip, setNisnOrNip] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [applicantNote, setApplicantNote] = useState('');
  const [parentalConsentAccepted, setParentalConsentAccepted] = useState(false);
  const [privacyPolicyAccepted, setPrivacyPolicyAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RegisterResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await api.post<RegisterResponse>('/auth/register', {
        fullName,
        email,
        password,
        phone,
        requestedRole,
        schoolName,
        gradeLevel: requestedRole === 'student' ? gradeLevel : undefined,
        className: requestedRole === 'student' ? className : undefined,
        nisnOrNip: requestedRole === 'student' ? nisnOrNip.replace(/\D/g, '') : nisnOrNip.trim(),
        guardianName: requestedRole === 'student' ? guardianName : undefined,
        parentalConsentAccepted: requestedRole === 'student' ? parentalConsentAccepted : true,
        privacyPolicyAccepted,
        applicantNote,
      });
      setResult(res);
      toast.success('Pendaftaran terkirim', 'Akun Anda menunggu persetujuan Administrator.');
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Gagal mengirim pendaftaran';
      toast.error('Pendaftaran gagal', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!result?.trackingCode) return;
    try {
      await navigator.clipboard.writeText(result.trackingCode);
      toast.success('Kode disalin', 'Simpan kode pendaftaran untuk memantau persetujuan admin.');
    } catch {
      toast.info('Kode Pendaftaran', result.trackingCode);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        {result ? (
          <div className="card-surface p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Pendaftaran Menunggu Persetujuan</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{result.message}</p>

            <div className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/70 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Kode Pendaftaran Anda</p>
              <div className="mt-2 flex items-center justify-center gap-3">
                <span className="font-mono text-2xl font-extrabold tracking-wide text-slate-900">
                  {result.trackingCode}
                </span>
                <button type="button" onClick={handleCopyCode} className="btn-secondary px-3 py-1.5 text-xs">
                  <Copy className="h-3.5 w-3.5" />
                  Salin
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Status saat ini: <strong className="uppercase text-amber-700">{result.status}</strong>
              </p>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/status-pendaftaran" className="btn-primary">
                Cek Status Pendaftaran
              </Link>
              <Link to="/" className="btn-secondary">
                Kembali ke Beranda
              </Link>
            </div>
          </div>
        ) : (
          <div className="card-surface p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-brand-900">Formulir Pendaftaran TENANGIN.ID</h1>
                <p className="text-xs text-slate-500">
                  Setiap pendaftaran diverifikasi Superadmin sebelum akun aktif
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">Jenis Pendaftar</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRequestedRole('student')}
                    className={`rounded-xl border p-3 text-left text-sm font-semibold transition ${
                      requestedRole === 'student'
                        ? 'border-brand-600 bg-brand-50 text-brand-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Siswa
                    <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                      Masuk dengan NISN & Kata Sandi
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRequestedRole('counselor')}
                    className={`rounded-xl border p-3 text-left text-sm font-semibold transition ${
                      requestedRole === 'counselor'
                        ? 'border-brand-800 bg-mint-50 text-brand-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Guru BK
                    <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                      Pembimbing konseling siswa
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="input-field"
                  />
                </div>
                {requestedRole === 'student' ? (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      NISN <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={nisnOrNip}
                      onChange={(e) => setNisnOrNip(e.target.value)}
                      placeholder="Contoh: 0081234567 (untuk login)"
                      className="input-field"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Email <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="gurubk@sekolah.sch.id"
                      className="input-field"
                    />
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Kata Sandi (min. 8 karakter, huruf & angka)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">No. Telepon (Opsional)</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Nama Sekolah</label>
                  <input
                    type="text"
                    required
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="Contoh: SMP Negeri 1"
                    className="input-field"
                  />
                </div>
                {requestedRole === 'student' ? (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">Email (Opsional)</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Opsional — login tetap pakai NISN"
                      className="input-field"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">NIP (Opsional)</label>
                    <input
                      type="text"
                      value={nisnOrNip}
                      onChange={(e) => setNisnOrNip(e.target.value)}
                      placeholder="Nomor Induk Pegawai"
                      className="input-field"
                    />
                  </div>
                )}
              </div>

              {requestedRole === 'student' && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">Tingkat Kelas</label>
                    <select
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(Number(e.target.value))}
                      className="input-field"
                    >
                      <option value={10}>Kelas X (SMA/MA/SMK)</option>
                      <option value={11}>Kelas XI (SMA/MA/SMK)</option>
                      <option value={12}>Kelas XII (SMA/MA/SMK)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">Nama Kelas</label>
                    <input
                      type="text"
                      required
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      placeholder="Contoh: VIII-A"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">Nama Orang Tua / Wali</label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="Nama orang tua/wali"
                      className="input-field"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">Catatan Tambahan (Opsional)</label>
                <textarea
                  rows={2}
                  value={applicantNote}
                  onChange={(e) => setApplicantNote(e.target.value)}
                  placeholder="Informasi tambahan untuk verifikasi administrator"
                  className="input-field"
                />
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Minimisasi Data & Persetujuan Penggunaan</span>
                </div>
                <p className="leading-relaxed text-slate-600">
                  Data identitas yang dikumpulkan hanya digunakan untuk verifikasi peserta didik/Guru BK sekolah dan
                  pendampingan belajar pada program MULAI. Refleksi pribadi Anda dijaga kerahasiaannya.
                </p>

                {requestedRole === 'student' && (
                  <label className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={parentalConsentAccepted}
                      onChange={(e) => setParentalConsentAccepted(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600"
                    />
                    <span>
                      Saya menyatakan telah memperoleh <strong>izin orang tua/wali</strong> dan mematuhi kebijakan sekolah
                      untuk mengikuti layanan bimbingan belajar digital MULAI.
                    </span>
                  </label>
                )}

                <label className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={privacyPolicyAccepted}
                    onChange={(e) => setPrivacyPolicyAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600"
                  />
                  <span>
                    Saya memahami bahwa platform MULAI merupakan media edukasi BK dan bukan alat diagnosis psikologis.
                  </span>
                </label>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran untuk Persetujuan Admin'}
              </button>
            </form>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
