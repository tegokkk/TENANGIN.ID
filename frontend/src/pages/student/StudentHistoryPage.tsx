import { useEffect, useState } from 'react';
import { CheckSquare, ClipboardCheck, History, Timer, Zap } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { StudentLayout } from './StudentLayout';

interface HistoryPayload {
  selfChecks: Array<{ id: number; categoryLabel: string; totalScore: number; maxPossibleScore: number; createdAt: string }>;
  twoMinutes: Array<{ id: number; taskTitle: string; firstTinyStep: string; completedAt: string }>;
  pomodoros: Array<{ id: number; label: string; mode: string; status: string; startedAt: string }>;
  quizzes: Array<{ id: number; scorePercent: number; passed: boolean; createdAt: string; quiz: { title: string } }>;
  caseStudies: Array<{ id: number; isOptimalChoice: boolean; createdAt: string; caseStudy: { title: string } }>;
}

export function StudentHistoryPage() {
  const [data, setData] = useState<HistoryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<HistoryPayload>('/student/history');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat riwayat aktivitas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <StudentLayout title="Riwayat Progres" subtitle="Catatan aktivitas pribadi Anda di seluruh tahapan MULAI">
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-slate-900">
              <ClipboardCheck className="h-5 w-5 text-sky-600" />
              <h2 className="text-base font-bold">Riwayat Self-Check</h2>
            </div>
            {data.selfChecks.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Belum ada riwayat Self-Check.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {data.selfChecks.map((s) => (
                  <div key={s.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                    <p className="font-bold text-slate-900">{s.categoryLabel}</p>
                    <p className="text-slate-500">
                      Skor {s.totalScore}/{s.maxPossibleScore} • {new Date(s.createdAt).toLocaleString('id-ID')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-slate-900">
              <CheckSquare className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-bold">Riwayat Kuis & Studi Kasus</h2>
            </div>
            {data.quizzes.length === 0 && data.caseStudies.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Belum ada riwayat kuis atau studi kasus.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {data.quizzes.map((q) => (
                  <div key={`q-${q.id}`} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{q.quiz.title}</p>
                      <p className="text-slate-500">{new Date(q.createdAt).toLocaleString('id-ID')}</p>
                    </div>
                    <span className={`font-bold ${q.passed ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {q.scorePercent}%
                    </span>
                  </div>
                ))}
                {data.caseStudies.map((cs) => (
                  <div key={`cs-${cs.id}`} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{cs.caseStudy.title}</p>
                      <p className="text-slate-500">{new Date(cs.createdAt).toLocaleString('id-ID')}</p>
                    </div>
                    <span className="font-semibold text-slate-600">
                      {cs.isOptimalChoice ? 'Strategis' : 'Selesai'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-slate-900">
              <Zap className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold">Riwayat Aturan 2 Menit</h2>
            </div>
            {data.twoMinutes.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Belum ada catatan Aturan 2 Menit.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {data.twoMinutes.map((t) => (
                  <div key={t.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                    <p className="font-bold text-slate-900">{t.taskTitle}</p>
                    <p className="text-slate-600">{t.firstTinyStep}</p>
                    <p className="text-[11px] text-slate-400">{new Date(t.completedAt).toLocaleString('id-ID')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-slate-900">
              <Timer className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-bold">Riwayat Sesi Pomodoro</h2>
            </div>
            {data.pomodoros.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Belum ada sesi Pomodoro.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {data.pomodoros.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{p.label}</p>
                      <p className="text-slate-500">
                        {p.mode === 'focus' ? 'Fokus' : 'Istirahat'} • {new Date(p.startedAt).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {!loading && !error && !data && (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <History className="h-4 w-4" /> Tidak ada riwayat.
        </div>
      )}
    </StudentLayout>
  );
}
