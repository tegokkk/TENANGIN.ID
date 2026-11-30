import React, { useEffect, useState } from 'react';
import { GraduationCap, Link2 } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from './AdminLayout';

interface StudentRow {
  id: number;
  nisn: string | null;
  schoolName: string;
  gradeLevel: number;
  className: string;
  user: { id: number; fullName: string; email: string; status: string };
  counselorAssignments: Array<{
    id: number;
    counselorProfile: { id: number; user: { fullName: string } };
  }>;
}

interface CounselorOption {
  id: number;
  schoolName: string;
  user: { fullName: string; status: string };
}

export function AdminStudentsPage() {
  const toast = useToast();
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [counselors, setCounselors] = useState<CounselorOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [assignStudent, setAssignStudent] = useState<StudentRow | null>(null);
  const [selectedCounselorId, setSelectedCounselorId] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [studs, couns] = await Promise.all([
        api.get<StudentRow[]>('/admin/students'),
        api.get<CounselorOption[]>('/admin/counselors'),
      ]);
      setStudents(studs);
      setCounselors(couns.filter((c) => c.user.status === 'approved'));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat data peserta didik');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignStudent || !selectedCounselorId) return;
    setSaving(true);
    try {
      await api.post('/admin/assignments', {
        studentProfileId: assignStudent.id,
        counselorProfileId: selectedCounselorId,
        notes: notes || undefined,
      });
      toast.success('Penugasan disimpan', `${assignStudent.user.fullName} telah ditugaskan ke Guru BK.`);
      setAssignStudent(null);
      setNotes('');
      await load();
    } catch (err) {
      toast.error('Gagal menugaskan', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setSaving(false);
    }
  };

  const handleUnassign = async (assignmentId: number) => {
    try {
      await api.patch(`/admin/assignments/${assignmentId}/deactivate`);
      toast.success('Penugasan dilepas');
      await load();
    } catch {
      toast.error('Gagal melepas penugasan');
    }
  };

  return (
    <AdminLayout
      title="Manajemen Peserta Didik & Penugasan BK"
      subtitle="Atur relasi peserta didik dengan Guru BK pendamping agar akses binaan tetap terkontrol"
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && students.length === 0 && (
        <EmptyState title="Belum ada peserta didik" description="Peserta didik yang mendaftar akan muncul di sini." />
      )}

      {!loading && !error && students.length > 0 && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Peserta Didik</th>
                <th className="px-4 py-3">Sekolah & Kelas</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Guru BK Pendamping</th>
                <th className="px-4 py-3 text-right">Penugasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <GraduationCap className="h-4 w-4 text-brand-600" />
                      <div>
                        <p className="font-bold text-slate-900">{s.user.fullName}</p>
                        <p className="text-xs text-slate-500">{s.user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {s.schoolName} • Kelas {s.gradeLevel} ({s.className})
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={s.user.status} /></td>
                  <td className="px-4 py-3 text-xs">
                    {s.counselorAssignments.length === 0 ? (
                      <span className="text-slate-400">Belum ditugaskan</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {s.counselorAssignments.map((a) => (
                          <span
                            key={a.id}
                            className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-700"
                          >
                            {a.counselorProfile.user.fullName}
                            <button
                              type="button"
                              onClick={() => handleUnassign(a.id)}
                              className="text-brand-900 hover:text-rose-600"
                              title="Lepas penugasan"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAssignStudent(s);
                        setSelectedCounselorId(counselors[0]?.id || 0);
                      }}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Tugaskan BK
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(assignStudent)}
        onClose={() => setAssignStudent(null)}
        title="Tugaskan Guru BK"
        subtitle={assignStudent ? `Peserta didik: ${assignStudent.user.fullName}` : undefined}
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Pilih Guru BK</label>
            <select
              required
              value={selectedCounselorId}
              onChange={(e) => setSelectedCounselorId(Number(e.target.value))}
              className="input-field"
            >
              {counselors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.user.fullName} ({c.schoolName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Catatan Penugasan (Opsional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Binaan semester ganjil"
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssignStudent(null)} className="btn-secondary">Batal</button>
            <button type="submit" disabled={saving || !selectedCounselorId} className="btn-primary">
              {saving ? 'Menyimpan...' : 'Simpan Penugasan'}
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
