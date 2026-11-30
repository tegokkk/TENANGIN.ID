import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface NotificationItem {
  id: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsContent() {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ items: NotificationItem[] }>('/notifications');
      setItems(res.items);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat notifikasi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markOne = async (id: number) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      await refreshUser();
    } catch {
      toast.error('Gagal menandai notifikasi');
    }
  };

  const markAll = async () => {
    try {
      await api.post('/notifications/read-all');
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      await refreshUser();
      toast.success('Selesai', 'Semua notifikasi ditandai sudah dibaca.');
    } catch {
      toast.error('Gagal memperbarui notifikasi');
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-900">
          <Bell className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-bold">Pusat Notifikasi</h2>
        </div>
        {items.some((i) => !i.isRead) && (
          <button type="button" onClick={markAll} className="btn-secondary text-xs">
            <CheckCheck className="h-4 w-4" />
            Tandai Semua Dibaca
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState title="Belum ada notifikasi" description="Pembaruan penting akun dan bimbingan akan tampil di sini." />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`card-surface flex items-start justify-between gap-4 p-4 ${
                n.isRead ? 'opacity-80' : 'border-brand-200 bg-brand-50/30'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                  <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                <p className="mt-2 text-[11px] text-slate-400">
                  {new Date(n.createdAt).toLocaleString('id-ID')}
                </p>
              </div>
              {!n.isRead && (
                <button type="button" onClick={() => markOne(n.id)} className="btn-secondary shrink-0 px-3 py-1.5 text-xs">
                  Tandai Dibaca
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
