import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ConfirmModal, Modal } from '../../components/ui/Modal';
import { ErrorState, LoadingState, StageBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from './AdminLayout';

interface Category {
  id: number;
  name: string;
}

interface MaterialRow {
  id: number;
  categoryId: number;
  title: string;
  stage: 'MENGENALI' | 'URAIKAN' | 'LAKUKAN' | 'ATUR' | 'ISTIQOMAH';
  summary: string;
  content: string;
  estimatedMinutes: number;
  isPublished: boolean;
  category: { id: number; name: string };
}

export function AdminMaterialsPage() {
  const toast = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [categoryId, setCategoryId] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [stage, setStage] = useState<MaterialRow['stage']>('URAIKAN');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(5);
  const [saving, setSaving] = useState(false);

  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ categories: Category[]; materials: MaterialRow[] }>('/admin/materials');
      setCategories(res.categories);
      setMaterials(res.materials);
      if (res.categories.length > 0 && categoryId === 0) setCategoryId(res.categories[0].id);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat materi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/materials', {
        categoryId,
        title,
        stage,
        summary,
        content,
        estimatedMinutes,
        isPublished: true,
      });
      setCreateOpen(false);
      setTitle('');
      setSummary('');
      setContent('');
      toast.success('Materi ditambahkan');
      await load();
    } catch (err) {
      toast.error('Gagal menyimpan materi', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (m: MaterialRow) => {
    try {
      await api.patch(`/admin/materials/${m.id}`, { isPublished: !m.isPublished });
      toast.success(m.isPublished ? 'Materi disembunyikan' : 'Materi dipublikasikan');
      await load();
    } catch {
      toast.error('Gagal memperbarui status materi');
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await api.delete(`/admin/materials/${deletingId}`);
      setDeletingId(null);
      toast.success('Materi dihapus');
      await load();
    } catch {
      toast.error('Gagal menghapus materi');
    }
  };

  return (
    <AdminLayout
      title="Manajemen Materi Pembelajaran"
      subtitle="Kelola materi psikoedukasi prokrastinasi dan strategi MULAI"
    >
      <div className="mb-5 flex justify-end">
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Tambah Materi Baru
        </button>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && (
        <div className="space-y-3">
          {materials.map((m) => (
            <div key={m.id} className="card-surface flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StageBadge stage={m.stage} />
                  <span className="text-xs font-semibold text-slate-500">{m.category.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      m.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {m.isPublished ? 'Terbit' : 'Draf'}
                  </span>
                </div>
                <h2 className="mt-2 flex items-center gap-2 text-base font-bold text-slate-900">
                  <BookOpen className="h-4 w-4 text-brand-600" />
                  {m.title}
                </h2>
                <p className="mt-1 text-xs text-slate-600">{m.summary}</p>
              </div>

              <div className="flex items-center gap-2">
                <button type="button" onClick={() => togglePublish(m)} className="btn-secondary px-3 py-1.5 text-xs">
                  {m.isPublished ? 'Jadikan Draf' : 'Terbitkan'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeletingId(m.id)}
                  aria-label="Hapus materi"
                  className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Tambah Materi Pembelajaran">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="input-field"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Tahap MULAI</label>
              <select value={stage} onChange={(e) => setStage(e.target.value as MaterialRow['stage'])} className="input-field">
                <option value="MENGENALI">MENGENALI</option>
                <option value="URAIKAN">URAIKAN</option>
                <option value="LAKUKAN">LAKUKAN</option>
                <option value="ATUR">ATUR</option>
                <option value="ISTIQOMAH">ISTIQOMAH</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Judul Materi</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Ringkasan Singkat</label>
            <input type="text" required value={summary} onChange={(e) => setSummary(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Isi Materi (min. 20 karakter)</label>
            <textarea rows={5} required minLength={20} value={content} onChange={(e) => setContent(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Estimasi Waktu Baca (menit)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">Batal</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Menyimpan...' : 'Simpan Materi'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Hapus Materi Ini?"
        message="Materi yang dihapus tidak dapat dikembalikan."
        confirmLabel="Hapus"
        danger
      />
    </AdminLayout>
  );
}
