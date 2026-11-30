import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, GraduationCap, Search, UserCog } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { AdminLayout } from './AdminLayout';

interface RegistrationRow {
  id: number;
  trackingCode: string;
  requestedRole: 'student' | 'counselor' | string;
  status: string;
  schoolName: string | null;
  gradeLevel?: number | null;
  className?: string | null;
  nisnOrNip?: string | null;
  createdAt: string;
  user: {
    id: number;
    fullName: string;
    email: string;
    status: string;
  };
}

export function AdminRegistrationsPage({
  roleFilter,
}: {
  roleFilter?: 'student' | 'counselor';
}) {
  const [items, setItems] = useState<RegistrationRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isStudentMode = roleFilter === 'student';
  const isCounselorMode = roleFilter === 'counselor';

  const pageTitle = isStudentMode
    ? 'Persetujuan Pendaftaran Siswa'
    : isCounselorMode
    ? 'Persetujuan Pendaftaran Guru BK'
    : 'Manajemen Pendaftaran';

  const pageSubtitle = isStudentMode
    ? 'Verifikasi NISN, kelas, dan persetujuan akun siswa sebelum dapat masuk ke Panel Siswa TENANGIN.ID'
    : isCounselorMode
    ? 'Verifikasi identitas dan NIP/email Guru BK sebelum dapat mendampingi siswa di Panel BK TENANGIN.ID'
    : 'Verifikasi pendaftar baru sebelum mereka diizinkan masuk ke platform TENANGIN.ID';

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (roleFilter) params.set('role', roleFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get<RegistrationRow[]>(`/admin/registrations?${params.toString()}`);
      setItems(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat pendaftaran');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [statusFilter, roleFilter]);

  const detailBasePath = isStudentMode
    ? '/superadmin/persetujuan-siswa'
    : isCounselorMode
    ? '/superadmin/persetujuan-bk'
    : '/superadmin/registrations';

  return (
    <AdminLayout title={pageTitle} subtitle={pageSubtitle}>
      {/* Banner pembeda kategori persetujuan */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50/80 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-800 text-brand-200">
            {isCounselorMode ? <UserCog className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
          </div>
          <div>
            <p className="text-sm font-bold text-brand-900">
              {isStudentMode
                ? 'Antrean Verifikasi Akun Siswa'
                : isCounselorMode
                ? 'Antrean Verifikasi Akun Guru BK'
                : 'Semua Antrean Pendaftaran'}
            </p>
            <p className="text-xs text-slate-600">
              {isStudentMode
                ? 'Hanya menampilkan pengajuan dengan peran Siswa (login menggunakan NISN & Kata Sandi).'
                : isCounselorMode
                ? 'Hanya menampilkan pengajuan dengan peran Guru BK (login menggunakan Email & Kata Sandi).'
                : 'Pilih menu Persetujuan Siswa atau Persetujuan BK di sidebar untuk pengelolaan terpisah.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/superadmin/persetujuan-siswa"
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              isStudentMode
                ? 'bg-brand-800 text-white'
                : 'border border-brand-200 bg-white text-brand-800 hover:bg-brand-100'
            }`}
          >
            Persetujuan Siswa
          </Link>
          <Link
            to="/superadmin/persetujuan-bk"
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              isCounselorMode
                ? 'bg-brand-800 text-white'
                : 'border border-brand-200 bg-white text-brand-800 hover:bg-brand-100'
            }`}
          >
            Persetujuan BK
          </Link>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void load();
            }}
            placeholder={
              isStudentMode
                ? 'Cari nama siswa, NISN, sekolah, atau kode pendaftaran...'
                : isCounselorMode
                ? 'Cari nama Guru BK, NIP, email, sekolah, atau kode...'
                : 'Cari nama, NISN/NIP, email, atau kode pendaftaran...'
            }
            className="input-field pl-10"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto">
          <option value="">Semua Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Disetujui</option>
          <option value="rejected">Ditolak</option>
        </select>
        <button type="button" onClick={load} className="btn-secondary">
          Cari
        </button>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title={
            isStudentMode
              ? 'Tidak ada pengajuan pendaftaran Siswa'
              : isCounselorMode
              ? 'Tidak ada pengajuan pendaftaran Guru BK'
              : 'Tidak ada permintaan pendaftaran'
          }
          description="Belum ada data yang sesuai dengan filter saat ini."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand-100 bg-brand-50/70 text-xs uppercase text-brand-800">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">{isStudentMode ? 'Nama Siswa & NISN' : 'Nama & Email'}</th>
                <th className="px-4 py-3">{isStudentMode ? 'Kelas & Sekolah' : 'NIP & Sekolah'}</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100/70">
              {items.map((r) => (
                <tr key={r.id} className="hover:bg-brand-50/40">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-brand-800">{r.trackingCode}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{r.user.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {r.requestedRole === 'student'
                        ? `NISN: ${r.nisnOrNip || '-'}`
                        : r.user.email}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {r.requestedRole === 'student' ? (
                      <>
                        <p className="font-semibold text-slate-800">
                          {r.gradeLevel ? `Kelas ${r.gradeLevel}` : '-'} {r.className ? `(${r.className})` : ''}
                        </p>
                        <p className="text-slate-500">{r.schoolName || '-'}</p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-slate-800">NIP: {r.nisnOrNip || '-'}</p>
                        <p className="text-slate-500">{r.schoolName || '-'}</p>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`${detailBasePath}/${r.id}`} className="btn-secondary px-3 py-1.5 text-xs">
                      <Eye className="h-3.5 w-3.5" />
                      Detail & Proses
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
