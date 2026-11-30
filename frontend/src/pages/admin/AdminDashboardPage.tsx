import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, GraduationCap, ShieldAlert, UserCheck, Users } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ErrorState, LoadingState, StatCard } from '../../components/ui/States';
import { AdminLayout } from './AdminLayout';

interface AdminStats {
  totalUsers: number;
  pendingRegistrations: number;
  pendingStudentRegistrations: number;
  pendingCounselorRegistrations: number;
  approvedStudents: number;
  approvedCounselors: number;
  suspendedUsers: number;
  materialsCount: number;
  quizzesCount: number;
  actionPlansCount: number;
  recentAuditLogs: Array<{
    id: number;
    action: string;
    entityType: string;
    createdAt: string;
    actor: { fullName: string; email: string } | null;
  }>;
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<AdminStats>('/admin/stats');
      setStats(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat statistik sistem');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <AdminLayout
      title="Dashboard Statistik Superadmin"
      subtitle="Pemantauan agregat sistem, persetujuan pendaftaran Siswa & Guru BK, dan keamanan platform TENANGIN.ID"
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && stats && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Menunggu Persetujuan"
              value={stats.pendingRegistrations}
              hint={`${stats.pendingStudentRegistrations ?? 0} Siswa • ${stats.pendingCounselorRegistrations ?? 0} Guru BK`}
              icon={<Clock className="h-5 w-5" />}
            />
            <StatCard
              label="Siswa Aktif"
              value={stats.approvedStudents}
              hint="Siswa terverifikasi"
              icon={<GraduationCap className="h-5 w-5" />}
            />
            <StatCard
              label="Guru BK Aktif"
              value={stats.approvedCounselors}
              hint="Pendamping binaan"
              icon={<UserCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Materi & Kuis"
              value={`${stats.materialsCount} / ${stats.quizzesCount}`}
              hint={`${stats.actionPlansCount} Action Plan tercatat`}
              icon={<BookOpen className="h-5 w-5" />}
            />
          </div>

          {stats.pendingRegistrations > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-amber-700" />
                <div>
                  <p className="text-sm font-bold text-amber-900">
                    Terdapat {stats.pendingRegistrations} permintaan pendaftaran menunggu verifikasi
                  </p>
                  <p className="text-xs text-amber-800">
                    {stats.pendingStudentRegistrations ?? 0} pendaftar Siswa dan{' '}
                    {stats.pendingCounselorRegistrations ?? 0} pendaftar Guru BK.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to="/superadmin/persetujuan-siswa" className="btn-primary">
                  Persetujuan Siswa ({stats.pendingStudentRegistrations ?? 0})
                </Link>
                <Link to="/superadmin/persetujuan-bk" className="btn-secondary">
                  Persetujuan BK ({stats.pendingCounselorRegistrations ?? 0})
                </Link>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card-surface p-6 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Aktivitas Audit Terbaru</h2>
                <Link to="/admin/audit-logs" className="text-xs font-bold text-brand-600 hover:underline">
                  Lihat Semua Log
                </Link>
              </div>
              <div className="mt-4 space-y-2.5">
                {stats.recentAuditLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs">
                    <div>
                      <p className="font-mono font-bold text-slate-900">{log.action}</p>
                      <p className="text-slate-500">
                        {log.actor ? `${log.actor.fullName} (${log.actor.email})` : 'Sistem'} • {log.entityType}
                      </p>
                    </div>
                    <span className="text-slate-400">{new Date(log.createdAt).toLocaleString('id-ID')}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-surface p-6 lg:col-span-4">
              <div className="flex items-center gap-2 text-emerald-700">
                <ShieldAlert className="h-5 w-5" />
                <h2 className="text-base font-bold text-slate-900">Privasi Refleksi Siswa</h2>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Sesuai kebijakan privasi peserta didik di bawah umur, isi refleksi pribadi siswa dan catatan konseling
                rahasia tidak ditampilkan pada panel statistik Administrator.
              </p>
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                Total Akun Terdaftar: <strong>{stats.totalUsers}</strong>
                <br />
                Akun Suspended: <strong>{stats.suspendedUsers}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
