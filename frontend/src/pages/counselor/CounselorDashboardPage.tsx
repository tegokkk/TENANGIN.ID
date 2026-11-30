import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, HeartHandshake, NotebookText, ShieldCheck, Target, Users } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ErrorState, LoadingState, StatCard } from '../../components/ui/States';
import { CounselorLayout } from './CounselorLayout';

interface CounselorDashboardData {
  counselor: { schoolName: string; specialization: string | null };
  summary: {
    totalStudents: number;
    totalActionPlans: number;
    taskCompletionRate: number;
    recentNotesCount: number;
  };
  recentNotes: Array<{
    id: number;
    title: string;
    summary: string;
    createdAt: string;
    assignment: {
      studentProfile: {
        id: number;
        user: { fullName: string };
      };
    };
  }>;
}

interface HelpRequestItem {
  id: number;
  studentName: string;
  nisn: string;
  topic: string;
  message: string;
  preferredTime: string;
  createdAt: string;
  status: 'pending' | 'handled';
}

export function CounselorDashboardPage() {
  const [data, setData] = useState<CounselorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [helpRequests, setHelpRequests] = useState<HelpRequestItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('tenangin_help_requests') || '[]');
    } catch {
      return [];
    }
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<CounselorDashboardData>('/counselor/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat dashboard Guru BK');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markHandled = (id: number) => {
    const next = helpRequests.map((r) => (r.id === id ? { ...r, status: 'handled' as const } : r));
    setHelpRequests(next);
    localStorage.setItem('tenangin_help_requests', JSON.stringify(next));
  };

  return (
    <CounselorLayout
      title="Dashboard Guru BK — Ringkasan Agregat"
      subtitle="Pantau ringkasan agregat perkembangan siswa dan tindak lanjuti permintaan bantuan sukarela TENANGIN.ID (F9)"
    >
      <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-mint-200 bg-mint-50 px-4 py-3 text-xs text-brand-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
        <span>
          <strong>Batas Privasi & Kewenangan Guru BK:</strong> Dasbor ini hanya menyajikan{' '}
          <strong>ringkasan agregat</strong> tanpa menampilkan isi jurnal pribadi peserta didik. Keputusan tindak
          lanjut layanan konseling tetap menjadi kewenangan profesional Guru BK.
        </span>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Siswa Binaan Aktif"
              value={data.summary.totalStudents}
              hint={data.counselor.schoolName}
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard
              label="Rencana Beban Belajar"
              value={data.summary.totalActionPlans}
              hint="Agregat rencana mingguan"
              icon={<Target className="h-5 w-5" />}
            />
            <StatCard
              label="Keterlaksanaan Rencana"
              value={`${data.summary.taskCompletionRate}%`}
              hint="Rata-rata langkah tercapai"
              icon={<CheckCircle2 className="h-5 w-5" />}
            />
            <StatCard
              label="Catatan Umpan Balik"
              value={data.summary.recentNotesCount}
              hint="Dokumentasi sesi pendampingan"
              icon={<NotebookText className="h-5 w-5" />}
            />
          </div>

          {/* Permintaan Bantuan Sukarela 'Butuh bicara?' (F9) */}
          <div className="card-surface p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-800 text-brand-200">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-brand-900">
                    Permintaan Bantuan Sukarela (“Butuh bicara?”)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Dikirim secara sukarela oleh peserta didik yang membutuhkan ruang diskusi dengan Guru BK
                  </p>
                </div>
              </div>
            </div>

            {helpRequests.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                Belum ada permintaan “Butuh bicara?” yang masuk saat ini.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {helpRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/40 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-brand-900">
                        {req.studentName}{' '}
                        <span className="font-mono text-xs font-normal text-slate-500">(NISN: {req.nisn})</span>
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-brand-700">
                        Topik: {req.topic} • Waktu nyaman: {req.preferredTime}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">{req.message}</p>
                    </div>
                    {req.status === 'handled' ? (
                      <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
                        Sudah Ditindaklanjuti
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markHandled(req.id)}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        Tandai Ditindaklanjuti
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-brand-900">Catatan Pendampingan Terbaru</h2>
              <Link to="/bk/students" className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline">
                Lihat Semua Siswa Binaan
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {data.recentNotes.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Belum ada catatan pendampingan. Pilih siswa binaan untuk memberikan umpan balik dan dokumentasi.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.recentNotes.map((n) => (
                  <div key={n.id} className="rounded-xl border border-brand-100 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-brand-900">{n.title}</p>
                      <Link
                        to={`/bk/students/${n.assignment.studentProfile.id}`}
                        className="text-xs font-semibold text-brand-700 hover:underline"
                      >
                        {n.assignment.studentProfile.user.fullName}
                      </Link>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{n.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </CounselorLayout>
  );
}
