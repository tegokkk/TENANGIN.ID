import React, { useState } from 'react';
import { Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function ProfileSettingsContent() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(
    user?.studentProfile?.bio || user?.counselorProfile?.bio || ''
  );
  const [specialization, setSpecialization] = useState(user?.counselorProfile?.specialization || '');
  const [allowSelfCheckView, setAllowSelfCheckView] = useState(
    user?.studentProfile?.allowCounselorSelfCheckView ?? true
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [newEmail, setNewEmail] = useState(user?.email || '');
  const [emailPassword, setEmailPassword] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.patch('/auth/profile', {
        fullName,
        phone: phone || null,
        bio: bio || null,
        ...(user?.role === 'student' ? { allowCounselorSelfCheckView: allowSelfCheckView } : {}),
        ...(user?.role === 'counselor' ? { specialization: specialization || null } : {}),
      });
      await refreshUser();
      toast.success('Profil diperbarui', 'Perubahan informasi akun telah disimpan.');
    } catch (err) {
      toast.error('Gagal memperbarui', err instanceof ApiClientError ? err.message : 'Terjadi kesalahan');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Kata sandi diubah', 'Sesi perangkat lain telah dikeluarkan untuk keamanan.');
    } catch (err) {
      toast.error('Gagal ubah kata sandi', err instanceof ApiClientError ? err.message : 'Terjadi kesalahan');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    try {
      await api.patch('/auth/email', {
        newEmail,
        currentPassword: emailPassword,
      });
      setEmailPassword('');
      await refreshUser();
      toast.success('Email administrator diperbarui', 'Gunakan email baru ini pada login berikutnya.');
    } catch (err) {
      toast.error('Gagal mengubah email', err instanceof ApiClientError ? err.message : 'Terjadi kesalahan');
    } finally {
      setSavingEmail(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card-surface p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <User className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-bold text-slate-900">Informasi Profil</h2>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Email (Tidak dapat diubah)</label>
            <input type="email" disabled value={user?.email || ''} className="input-field" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Nama Lengkap</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">No. Telepon</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field"
            />
          </div>

          {user?.role === 'student' && user.studentProfile && (
            <>
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <div>
                  <span className="block text-slate-400">Sekolah</span>
                  <strong>{user.studentProfile.schoolName}</strong>
                </div>
                <div>
                  <span className="block text-slate-400">Kelas</span>
                  <strong>Kelas {user.studentProfile.gradeLevel} ({user.studentProfile.className})</strong>
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={allowSelfCheckView}
                  onChange={(e) => setAllowSelfCheckView(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600"
                />
                <span>
                  Izinkan Guru BK binaan melihat ringkasan hasil <strong>Self-Check</strong> untuk keperluan pendampingan belajar.
                </span>
              </label>
            </>
          )}

          {user?.role === 'counselor' && (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Bidang Fokus Pendampingan</label>
              <input
                type="text"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                placeholder="Contoh: Bimbingan Belajar & Regulasi Diri"
                className="input-field"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Bio Singkat</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="input-field" />
          </div>

          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
          </button>
        </form>
      </div>

      <div className="space-y-6">
        {user?.role === 'admin' && (
          <div className="card-surface p-6">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <Mail className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-bold text-slate-900">Ubah Email Administrator</h2>
            </div>

            <form onSubmit={handleChangeEmail} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Email Baru Administrator</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="adminbaru@sekolah.sch.id"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Konfirmasi Kata Sandi Saat Ini
                </label>
                <input
                  type="password"
                  required
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  placeholder="Masukkan kata sandi admin"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={savingEmail} className="btn-primary">
                {savingEmail ? 'Menyimpan...' : 'Perbarui Email Administrator'}
              </button>
            </form>
          </div>
        )}

        <div className="card-surface p-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <Lock className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">Keamanan Kata Sandi</h2>
          </div>

          <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Kata Sandi Saat Ini</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Kata Sandi Baru (min. 8 karakter, huruf & angka)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={savingPassword} className="btn-secondary">
              {savingPassword ? 'Memperbarui...' : 'Perbarui Kata Sandi'}
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-bold">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Kerahasiaan Refleksi Pribadi</span>
          </div>
          <p className="mt-1.5 leading-relaxed">
            Catatan refleksi harian siswa disimpan secara privat. Administrator tidak memiliki akses untuk membaca isi
            refleksi pribadi peserta didik.
          </p>
        </div>
      </div>
    </div>
  );
}
