import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Search } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { EmptyState, ErrorState, LoadingState, StageBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

interface MaterialItem {
  id: number;
  slug: string;
  title: string;
  stage: string;
  summary: string;
  content: string;
  estimatedMinutes: number;
  category: { id: number; name: string };
  isCompleted: boolean;
}

export function MaterialsPage() {
  const toast = useToast();
  const [items, setItems] = useState<MaterialItem[]>([]);
  const [selected, setSelected] = useState<MaterialItem | null>(null);
  const [stageFilter, setStageFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completingId, setCompletingId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (stageFilter) params.set('stage', stageFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get<{ items: MaterialItem[] }>(`/materials?${params.toString()}`);
      setItems(res.items);
      setSelected((prev) => {
        if (res.items.length === 0) return null;
        if (prev && res.items.some((item) => item.id === prev.id)) {
          return res.items.find((item) => item.id === prev.id) ?? res.items[0];
        }
        return res.items[0];
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat materi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [stageFilter]);

  const markComplete = async (id: number) => {
    setCompletingId(id);
    try {
      await api.post(`/materials/${id}/complete`);
      setItems((prev) => prev.map((m) => (m.id === id ? { ...m, isCompleted: true } : m)));
      if (selected?.id === id) setSelected({ ...selected, isCompleted: true });
      toast.success('Materi diselesaikan', 'Progres belajar Anda telah dicatat.');
    } catch (err) {
      toast.error('Gagal mencatat progres', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setCompletingId(null);
    }
  };

  return (
    <StudentLayout
      title="U — Uraikan (Materi Edukasi)"
      subtitle="Pahami akar prokrastinasi, distraksi gawai, perfeksionisme, fear of failure, dan nilai ikhtiar"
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
            placeholder="Cari judul materi lalu tekan Enter..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="input-field w-auto min-w-[180px]"
        >
          <option value="">Semua Tahap MULAI</option>
          <option value="MENGENALI">MENGENALI</option>
          <option value="URAIKAN">URAIKAN</option>
          <option value="LAKUKAN">LAKUKAN</option>
          <option value="ATUR">ATUR</option>
          <option value="ISTIQOMAH">ISTIQOMAH</option>
        </select>
        <button type="button" onClick={load} className="btn-secondary">
          Terapkan
        </button>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState title="Materi tidak ditemukan" description="Coba ubah kata kunci atau filter tahap MULAI." />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-5">
            {items.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelected(m)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  selected?.id === m.id
                    ? 'border-brand-600 bg-brand-50/70 shadow-sm'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <StageBadge stage={m.stage} />
                  {m.isCompleted && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" />
                      Selesai
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-sm font-bold text-slate-900">{m.title}</p>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{m.summary}</p>
              </button>
            ))}
          </div>

          <div className="card-surface p-6 sm:p-8 lg:col-span-7">
            {selected ? (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2">
                    <StageBadge stage={selected.stage} />
                    <span className="text-xs font-medium text-slate-500">{selected.category.name}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    Estimasi {selected.estimatedMinutes} menit
                  </span>
                </div>

                <h2 className="mt-4 flex items-center gap-2 text-2xl font-extrabold text-slate-900">
                  <BookOpen className="h-5 w-5 text-brand-600" />
                  {selected.title}
                </h2>
                <p className="mt-2 text-sm font-medium text-slate-600">{selected.summary}</p>

                <div className="mt-6 space-y-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {selected.content}
                </div>

                <div className="mt-8 border-t border-slate-100 pt-5">
                  {selected.isCompleted ? (
                    <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Materi sudah ditandai selesai
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={completingId === selected.id}
                      onClick={() => markComplete(selected.id)}
                      className="btn-primary"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {completingId === selected.id ? 'Menyimpan...' : 'Tandai Materi Selesai Dibaca'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Pilih materi di samping untuk mulai membaca.</p>
            )}
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
