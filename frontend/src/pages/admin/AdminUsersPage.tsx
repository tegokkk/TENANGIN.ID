import { useEffect, useState } from 'react';
import { Search, ShieldOff, ShieldCheck } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ConfirmModal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from './AdminLayout';

interface AdminUserRow {
  id: number;
  email: string;
  fullName: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  lastLoginAt: string | null;
  role: { name: string; displayName: string };
}

export function AdminUsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [targetToggle, setTargetToggle] = useState<AdminUserRow | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get<AdminUserRow[]>(`/admin/users?${params.toString()}`);
      setUsers(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat pengguna');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [roleFilter, statusFilter]);

  const confirmStatusChange = async () => {
    if (!targetToggle) return;
    const nextStatus = targetToggle.status === 'suspended' ? 'approved' : 'suspended';
    setBusy(true);
    try {
      await api.patch(`/admin/users/${targetToggle.id}/status`, { status: nextStatus });
      toast.success(
        nextStatus === 'suspended' ? 'Akun dinonaktifkan' : 'Akun diaktifkan kembali',
        `${targetToggle.fullName} sekarang berstatus ${nextStatus}.`
      );
      setTargetToggle(null);
      await load();
    } catch (err) {
      toast.error('Gagal memperbarui status', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      title="Manajemen Akun Pengguna"
      subtitle="Kelola status aktif atau penonaktifan sementara (suspended) pengguna sistem"
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void load();
            }}
            placeholder="Cari nama atau email..."
            className="input-field pl-10"
          />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input-field w-auto">
          <option value="">Semua Peran</option>
          <option value="student">Peserta Didik</option>
          <option value="counselor">Guru BK</option>
          <option value="admin">Administrator</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto">
          <option value="">Semua Status</option>
          <option value="approved">Disetujui</option>
          <option value="pending">Pending</option>
          <option value="rejected">Ditolak</option>
          <option value="suspended">Suspended</option>
        </select>
        <button type="button" onClick={load} className="btn-secondary">Filter</button>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && users.length === 0 && (
        <EmptyState title="Tidak ada akun" description="Tidak ditemukan pengguna yang cocok." />
      )}

      {!loading && !error && users.length > 0 && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Login Terakhir</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const canToggle = u.id !== me?.id && (u.status === 'approved' || u.status === 'suspended');
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{u.role.displayName}</td>
                    <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('id-ID') : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canToggle ? (
                        <button
                          type="button"
                          onClick={() => setTargetToggle(u)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                            u.status === 'suspended'
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {u.status === 'suspended' ? (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Aktifkan
                            </>
                          ) : (
                            <>
                              <ShieldOff className="h-3.5 w-3.5" />
                              Nonaktifkan
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(targetToggle)}
        onClose={() => setTargetToggle(null)}
        onConfirm={confirmStatusChange}
        title={targetToggle?.status === 'suspended' ? 'Aktifkan Kembali Akun?' : 'Nonaktifkan Akun Sementara?'}
        message={
          targetToggle?.status === 'suspended'
            ? `Akun ${targetToggle?.fullName} akan dapat login kembali.`
            : `Semua sesi aktif ${targetToggle?.fullName} akan langsung dihentikan dan akun tidak dapat login.`
        }
        confirmLabel={targetToggle?.status === 'suspended' ? 'Aktifkan' : 'Nonaktifkan'}
        danger={targetToggle?.status !== 'suspended'}
        loading={busy}
      />
    </AdminLayout>
  );
}
