import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Lock, NotebookPen, Target } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { CounselorLayout } from './CounselorLayout';

interface StudentDetailResponse {
  student: {
    studentProfileId: number;
    fullName: string;
    email: string;
    schoolName: string;
    gradeLevel: number;
    className: string;
  };
  progress: {
    materialsCompleted: number;
    totalMaterials: number;
    pomodoroCount: number;
    twoMinuteCount: number;
  };
  actionPlans: Array<{
    id: number;
    title: string;
    targetTask: string;
    strategy: string;
    tasks: Array<{ id: number; title: string; status: string; scheduledDate: string }>;
  }>;
  selfChecks: Array<{
    id: number;
    categoryLabel: string;
    interpretationText: string;
    totalScore: number;
    maxPossibleScore: number;
    createdAt: string;
  }> | null;
  selfCheckRestricted: boolean;
  counselingNotes: Array<{
    id: number;
    title: string;
    summary: string;
    followUpPlan: string | null;
    isSharedWithStudent: boolean;
    createdAt: string;
  }>;
}

export function CounselorStudentDetailPage() {
  const { studentProfileId } = useParams();
  const toast = useToast();
  const [data, setData] = useState<StudentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [noteTitle, setNoteTitle] = useState('');
  const [noteSummary, setNoteSummary] = useState('');
  const [followUpPlan, setFollowUpPlan] = useState('');
  const [isShared, setIsShared] = useState(true);
  const [savingNote, setSavingNote] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<StudentDetailResponse>(`/counselor/students/${studentProfileId}`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat detail siswa binaan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [studentProfileId]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNote(true);
    try {
      await api.post(`/counselor/students/${studentProfileId}/notes`, {
        title: noteTitle,
        summary: noteSummary,
        followUpPlan: followUpPlan || null,
        isSharedWithStudent: isShared,
      });
      setNoteTitle('');
      setNoteSummary('');
      setFollowUpPlan('');
      toast.success('Catatan pendampingan disimpan');
      await load();
    } catch (err) {
      toast.error('Gagal menyimpan catatan', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <CounselorLayout
      title="Detail Perkembangan Peserta Didik"
      subtitle="Pemantauan progres belajar, Action Plan, Self-Check sesuai kewenangan, dan catatan pendampingan"
    >
      <div className="mb-4">
        <Link to="/counselor/students" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Daftar Binaan
        </Link>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && data && (
        <div className="space-y-6">
          <div className="card-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">{data.student.fullName}</h2>
                <p className="text-xs text-slate-500">
                  Kelas {data.student.gradeLevel} ({data.student.className}) • {data.student.schoolName} • {data.student.email}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <span className="rounded-xl bg-slate-100 px-3 py-1.5 font-semibold">
                  Materi: {data.progress.materialsCompleted}/{data.progress.totalMaterials}
                </span>
                <span className="rounded-xl bg-slate-100 px-3 py-1.5 font-semibold">
                  Pomodoro: {data.progress.pomodoroCount}
                </span>
                <span className="rounded-xl bg-slate-100 px-3 py-1.5 font-semibold">
                  2-Menit: {data.progress.twoMinuteCount}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Action Plan Monitoring */}
            <div className="card-surface p-6">
              <div className="flex items-center gap-2 text-slate-900">
                <Target className="h-5 w-5 text-brand-600" />
                <h3 className="text-base font-bold">Pemantauan Action Plan</h3>
              </div>
              {data.actionPlans.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Siswa belum membuat Action Plan mingguan.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {data.actionPlans.map((p) => (
                    <div key={p.id} className="rounded-2xl border border-slate-200 p-4">
                      <p className="text-sm font-bold text-slate-900">{p.title}</p>
                      <p className="text-xs text-slate-500">Target: {p.targetTask}</p>
                      <div className="mt-3 space-y-1.5">
                        {p.tasks.map((t) => (
                          <div key={t.id} className="flex items-center justify-between text-xs">
                            <span className="text-slate-700">{t.title}</span>
                            <StatusBadge status={t.status} />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Self-Check Monitoring */}
            <div className="card-surface p-6">
              <h3 className="text-base font-bold text-slate-900">Pemantauan Self-Check</h3>
              {data.selfCheckRestricted ? (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <span>
                    Ringkasan Self-Check tidak ditampilkan karena pengaturan privasi peserta didik atau kebijakan sekolah.
                  </span>
                </div>
              ) : !data.selfChecks || data.selfChecks.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Siswa belum mengisi Self-Check.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.selfChecks.map((sc) => (
                    <div key={sc.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                      <p className="font-bold text-slate-900">{sc.categoryLabel}</p>
                      <p className="mt-1 text-slate-600">{sc.interpretationText}</p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Skor {sc.totalScore}/{sc.maxPossibleScore} • {new Date(sc.createdAt).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Counseling Notes */}
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleAddNote} className="card-surface space-y-4 p-6 lg:col-span-5">
              <div className="flex items-center gap-2">
                <NotebookPen className="h-5 w-5 text-brand-600" />
                <h3 className="text-base font-bold text-slate-900">Buat Catatan Pendampingan</h3>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Judul Catatan</label>
                <input
                  type="text"
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Contoh: Evaluasi Pekan 1"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Ringkasan Pendampingan</label>
                <textarea
                  rows={3}
                  required
                  value={noteSummary}
                  onChange={(e) => setNoteSummary(e.target.value)}
                  placeholder="Catatan perkembangan atau rekomendasi strategi belajar..."
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Rencana Tindak Lanjut</label>
                <input
                  type="text"
                  value={followUpPlan}
                  onChange={(e) => setFollowUpPlan(e.target.value)}
                  placeholder="Contoh: Coba 1 sesi Pomodoro sore hari"
                  className="input-field"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={isShared}
                  onChange={(e) => setIsShared(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600"
                />
                <span>Bagikan catatan ini ke dashboard peserta didik</span>
              </label>

              <button type="submit" disabled={savingNote} className="btn-primary w-full">
                {savingNote ? 'Menyimpan...' : 'Simpan Catatan Pendampingan'}
              </button>
            </form>

            <div className="card-surface p-6 lg:col-span-7">
              <h3 className="text-base font-bold text-slate-900">Riwayat Catatan Pendampingan</h3>
              {data.counselingNotes.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Belum ada catatan untuk peserta didik ini.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.counselingNotes.map((n) => (
                    <div key={n.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">{n.title}</p>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {n.isSharedWithStudent ? 'Dibagikan ke Siswa' : 'Internal Guru BK'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{n.summary}</p>
                      {n.followUpPlan && (
                        <p className="mt-2 text-xs font-semibold text-brand-700">Tindak lanjut: {n.followUpPlan}</p>
                      )}
                      <p className="mt-2 text-[11px] text-slate-400">
                        {new Date(n.createdAt).toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </CounselorLayout>
  );
}
