import { useEffect, useState } from 'react';
import { FileSearch, Search } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { AdminLayout } from './AdminLayout';

interface AuditRow {
  id: number;
  action: string;
  entityType: string;
  entityId: string | null;
  ipAddress: string | null;
  createdAt: string;
  actor: { fullName: string; email: string; role: { name: string } } | null;
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (actionFilter.trim()) params.set('action', actionFilter.trim());
      const res = await api.get<AuditRow[]>(`/admin/audit-logs?${params.toString()}`);
      setLogs(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat audit log');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <AdminLayout title="Audit Log Sistem" subtitle="Rekam jejak autentikasi, persetujuan pendaftaran, dan perubahan konfigurasi">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void load();
            }}
            placeholder="Filter berdasarkan nama aksi (misal: REGISTRATION, LOGIN)..."
            className="input-field pl-10"
          />
        </div>
        <button type="button" onClick={load} className="btn-secondary">Filter</button>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && logs.length === 0 && (
        <EmptyState title="Tidak ada audit log" description="Belum ada aktivitas yang cocok dengan filter." />
      )}

      {!loading && !error && logs.length > 0 && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Pelaku</th>
                <th className="px-4 py-3">Entitas</th>
                <th className="px-4 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                    {new Date(l.createdAt).toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900">
                      <FileSearch className="h-3.5 w-3.5 text-brand-600" />
                      {l.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {l.actor ? `${l.actor.fullName} (${l.actor.role.name})` : 'Sistem / Anonim'}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {l.entityType} {l.entityId ? `#${l.entityId}` : ''}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500">{l.ipAddress || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
