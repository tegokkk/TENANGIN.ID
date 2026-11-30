import React, { useEffect, useState } from 'react';
import { Lock, NotebookPen, Trash2 } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ConfirmModal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

interface ReflectionItem {
  id: number;
  title: string;
  moodTag: string | null;
  triggerTag: string | null;
  content: string;
  gratitude: string | null;
  createdAt: string;
}

export function ReflectionsPage() {
  const toast = useToast();
  const [items, setItems] = useState<ReflectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [moodTag, setMoodTag] = useState('Tenang');
  const [triggerTag, setTriggerTag] = useState('Beban Tugas & Ujian');
  const [whatHelped, setWhatHelped] = useState('');
  const [obstacles, setObstacles] = useState('');
  const [nextWeekPlan, setNextWeekPlan] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<ReflectionItem[]>('/student/reflections');
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat refleksi mingguan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const weekLabel = `Refleksi Mingguan (${new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })})`;
      const formattedContent = [
        `Apa yang membantu minggu ini:\n${whatHelped.trim()}`,
        `\nApa hambatannya:\n${obstacles.trim()}`,
      ].join('\n');

      const created = await api.post<ReflectionItem>('/student/reflections', {
        title: weekLabel,
        moodTag,
        triggerTag,
        content: formattedContent,
        gratitude: nextWeekPlan.trim() || null,
      });
      setItems((prev) => [created, ...prev]);
      setWhatHelped('');
      setObstacles('');
      setNextWeekPlan('');
      toast.success('Refleksi mingguan tersimpan', 'Catatan evaluasimu disimpan secara aman.');
    } catch (err) {
      toast.error('Gagal menyimpan', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await api.delete(`/student/reflections/${deletingId}`);
      setItems((prev) => prev.filter((r) => r.id !== deletingId));
      setDeletingId(null);
      toast.success('Refleksi dihapus');
    } catch {
      toast.error('Gagal menghapus refleksi');
    }
  };

  return (
    <StudentLayout
      title="Refleksi Mingguan"
      subtitle="Evaluasi siklus regulasi diri: apa yang membantu, apa hambatannya, dan rencana minggu depan (F7)"
    >
      <div className="mb-5 flex items-center gap-2 rounded-2xl border border-brand-200 bg-brand-50/80 px-4 py-3 text-xs text-brand-900">
        <Lock className="h-4 w-4 shrink-0 text-brand-600" />
        <span>
          <strong>Bersifat Privat:</strong> Isi refleksi mingguanmu tidak ditampilkan pada dasbor Guru BK maupun
          Superadmin. Guru BK hanya melihat tren agregat tanpa membaca catatan pribadimu.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="card-surface space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-brand-100 pb-3">
            <NotebookPen className="h-5 w-5 text-brand-600" />
            <h2 className="text-base font-extrabold text-brand-900">Isi Refleksi Mingguan</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-brand-900">Suasana Hati Umum</label>
              <select value={moodTag} onChange={(e) => setMoodTag(e.target.value)} className="input-field">
                <option value="Tenang">Tenang</option>
                <option value="Cukup Baik">Cukup Baik</option>
                <option value="Lelah">Lelah</option>
                <option value="Cemas">Cemas</option>
                <option value="Tertekan">Tertekan</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-brand-900">Sumber Tekanan Utama</label>
              <select value={triggerTag} onChange={(e) => setTriggerTag(e.target.value)} className="input-field">
                <option value="Beban Tugas & Ujian">Beban Tugas & Ujian</option>
                <option value="Kurang Tidur / Lelah">Kurang Tidur / Lelah</option>
                <option value="Kekhawatiran Nilai">Kekhawatiran Nilai</option>
                <option value="Jadwal Kegiatan Padat">Jadwal Kegiatan Padat</option>
                <option value="Tidak Ada Hambatan Besar">Tidak Ada Hambatan Besar</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-brand-900">1. Apa yang membantu minggu ini?</label>
            <textarea
              rows={3}
              required
              value={whatHelped}
              onChange={(e) => setWhatHelped(e.target.value)}
              placeholder="Contoh: Latihan Napas 4-6 sebelum belajar dan memecah tugas menjadi bagian kecil"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-brand-900">2. Apa hambatannya?</label>
            <textarea
              rows={3}
              required
              value={obstacles}
              onChange={(e) => setObstacles(e.target.value)}
              placeholder="Contoh: Masih sering begadang mendekati ulangan dan pikiran mudah cemas"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-brand-900">3. Apa rencana perbaikan minggu depan?</label>
            <textarea
              rows={2}
              required
              value={nextWeekPlan}
              onChange={(e) => setNextWeekPlan(e.target.value)}
              placeholder="Contoh: Mulai mencicil tugas 3 hari lebih awal dan tidur sebelum pukul 22.00"
              className="input-field"
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? 'Menyimpan...' : 'Simpan Refleksi Mingguan'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={load} />}
          {!loading && !error && items.length === 0 && (
            <EmptyState
              title="Belum ada refleksi mingguan"
              description="Mulai catat evaluasi mingguanmu melalui tiga pertanyaan singkat di sebelah kiri."
            />
          )}

          {!loading &&
            !error &&
            items.map((r) => (
              <div key={r.id} className="card-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {r.moodTag && (
                        <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-bold text-brand-800">
                          {r.moodTag}
                        </span>
                      )}
                      {r.triggerTag && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {r.triggerTag}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-extrabold text-brand-900">{r.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeletingId(r.id)}
                    aria-label="Hapus refleksi"
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{r.content}</p>
                {r.gratitude && (
                  <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-900">
                    <strong>Rencana Minggu Depan:</strong> {r.gratitude}
                  </p>
                )}
                <p className="mt-3 text-[11px] text-slate-400">{new Date(r.createdAt).toLocaleString('id-ID')}</p>
              </div>
            ))}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Hapus Catatan Refleksi?"
        message="Catatan refleksi yang dihapus tidak dapat dikembalikan."
        confirmLabel="Hapus"
        danger
      />
    </StudentLayout>
  );
}
