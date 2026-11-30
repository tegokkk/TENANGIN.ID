import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Users } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { CounselorLayout } from './CounselorLayout';

interface AssignedStudent {
  assignmentId: number;
  studentProfileId: number;
  fullName: string;
  email: string;
  schoolName: string;
  gradeLevel: number;
  className: string;
  materialsCompleted: number;
  pomodoroCompleted: number;
  latestActionPlanProgress: number;
  latestSelfCheck: { categoryLabel: string; totalScore: number; maxPossibleScore: number } | null;
  selfCheckRestricted: boolean;
}

export function CounselorStudentsPage() {
  const [students, setStudents] = useState<AssignedStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<AssignedStudent[]>('/counselor/students');
      setStudents(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat daftar siswa binaan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <CounselorLayout
      title="Daftar Peserta Didik Binaan"
      subtitle="Hanya menampilkan peserta didik yang ditugaskan kepada Anda oleh Administrator"
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && students.length === 0 && (
        <EmptyState
          title="Belum ada peserta didik binaan"
          description="Administrator belum menugaskan peserta didik ke akun Guru BK Anda."
        />
      )}

      {!loading && !error && students.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {students.map((s) => (
            <div key={s.studentProfileId} className="card-surface p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{s.fullName}</h2>
                    <p className="text-xs text-slate-500">
                      Kelas {s.gradeLevel} ({s.className}) • {s.schoolName}
                    </p>
                  </div>
                </div>
                <Link to={`/counselor/students/${s.studentProfileId}`} className="btn-secondary px-3 py-1.5 text-xs">
                  Detail
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                <div>
                  <span className="text-slate-400">Materi</span>
                  <p className="font-bold text-slate-900">{s.materialsCompleted}</p>
                </div>
                <div>
                  <span className="text-slate-400">Pomodoro</span>
                  <p className="font-bold text-slate-900">{s.pomodoroCompleted}</p>
                </div>
                <div>
                  <span className="text-slate-400">Action Plan</span>
                  <p className="font-bold text-emerald-700">{s.latestActionPlanProgress}%</p>
                </div>
              </div>

              <div className="mt-3 text-xs">
                {s.selfCheckRestricted ? (
                  <p className="inline-flex items-center gap-1.5 text-slate-500">
                    <Lock className="h-3.5 w-3.5" />
                    Ringkasan Self-Check dibatasi oleh kebijakan privasi siswa/sekolah.
                  </p>
                ) : s.latestSelfCheck ? (
                  <p className="text-slate-700">
                    <strong>Self-Check Terakhir:</strong> {s.latestSelfCheck.categoryLabel} (
                    {s.latestSelfCheck.totalScore}/{s.latestSelfCheck.maxPossibleScore})
                  </p>
                ) : (
                  <p className="text-slate-500">Siswa belum mengisi Self-Check.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </CounselorLayout>
  );
}
