import React, { useEffect, useState } from 'react';
import { Plus, UserCog } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from './AdminLayout';

interface CounselorRow {
  id: number;
  nip: string | null;
  schoolName: string;
  specialization: string | null;
  user: { id: number; fullName: string; email: string; status: string };
  _count: { studentAssignments: number };
}

export function AdminCounselorsPage() {
  const toast = useToast();
  const [counselors, setCounselors] = useState<CounselorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [nip, setNip] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<CounselorRow[]>('/admin/counselors');
      setCounselors(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat data Guru BK');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/counselors', {
        fullName,
        email,
        password,
        schoolName,
        nip: nip || null,
        specialization: specialization || null,
      });
      setCreateOpen(false);
      setFullName('');
      setEmail('');
      setPassword('');
      setSchoolName('');
      setNip('');
      setSpecialization('');
      toast.success('Akun Guru BK dibuat', 'Guru BK baru sudah aktif dan dapat ditugaskan siswa binaan.');
      await load();
    } catch (err) {
      toast.error('Gagal membuat akun', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Manajemen Guru BK"
      subtitle="Kelola akun Guru Bimbingan dan Konseling serta jumlah siswa binaannya"
    >
      <div className="mb-5 flex justify-end">
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Tambah Akun Guru BK
        </button>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && counselors.length === 0 && (
        <EmptyState title="Belum ada Guru BK" description="Tambahkan akun Guru BK atau setujui pendaftaran Guru BK." />
      )}

      {!loading && !error && counselors.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {counselors.map((c) => (
            <div key={c.id} className="card-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-brand-50 p-2.5 text-brand-700">
                    <UserCog className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{c.user.fullName}</h2>
                    <p className="text-xs text-slate-500">{c.user.email}</p>
                  </div>
                </div>
                <StatusBadge status={c.user.status} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <div>
                  <span className="text-slate-400">Sekolah</span>
                  <p className="font-semibold text-slate-900">{c.schoolName}</p>
                </div>
                <div>
                  <span className="text-slate-400">Siswa Binaan Aktif</span>
                  <p className="font-bold text-brand-700">{c._count.studentAssignments} siswa</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Buat Akun Guru BK Baru">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Nama Lengkap</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Kata Sandi Sementara (min. 8 karakter)</label>
            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Sekolah</label>
              <input type="text" required value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">NIP (Opsional)</label>
              <input type="text" value={nip} onChange={(e) => setNip(e.target.value)} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Bidang Spesialisasi</label>
            <input type="text" value={specialization} onChange={(e) => setSpecialization(e.target.value)} className="input-field" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">Batal</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Menyimpan...' : 'Buat Akun Guru BK'}
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
