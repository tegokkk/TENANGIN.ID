import React, { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ConfirmModal, Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { getLocalYmd } from '../../utils/date';
import { StudentLayout } from './StudentLayout';

interface TimeBlockItem {
  id: number;
  activityName: string;
  category: string;
  blockDate: string;
  startTime: string;
  endTime: string;
  notes: string | null;
  status: 'planned' | 'in_progress' | 'completed' | 'skipped';
}

export function TimeBlockingPage() {
  const toast = useToast();
  const today = getLocalYmd();
  const [selectedDate, setSelectedDate] = useState(today);
  const [blocks, setBlocks] = useState<TimeBlockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create form
  const [activityName, setActivityName] = useState('');
  const [category, setCategory] = useState('Belajar');
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('16:45');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit & Delete modals
  const [editing, setEditing] = useState<TimeBlockItem | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<TimeBlockItem[]>(`/student/time-blocks?date=${selectedDate}`);
      setBlocks(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat jadwal Time Blocking');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [selectedDate]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/student/time-blocks', {
        activityName,
        category,
        blockDate: selectedDate,
        startTime,
        endTime,
        notes: notes || null,
      });
      setActivityName('');
      setNotes('');
      toast.success('Jadwal ditambahkan', 'Blok waktu belajar berhasil disimpan.');
      await load();
    } catch (err) {
      toast.error('Gagal menambah jadwal', err instanceof ApiClientError ? err.message : 'Periksa jam mulai/selesai');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDone = async (block: TimeBlockItem) => {
    const nextStatus = block.status === 'completed' ? 'planned' : 'completed';
    try {
      await api.patch(`/student/time-blocks/${block.id}`, { status: nextStatus });
      toast.success('Status diperbarui', nextStatus === 'completed' ? 'Aktivitas ditandai selesai.' : 'Status dikembalikan.');
      await load();
    } catch (err) {
      toast.error('Gagal memperbarui', err instanceof ApiClientError ? err.message : 'Coba lagi');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await api.patch(`/student/time-blocks/${editing.id}`, {
        activityName: editing.activityName,
        category: editing.category,
        startTime: editing.startTime,
        endTime: editing.endTime,
        notes: editing.notes,
      });
      setEditing(null);
      toast.success('Jadwal diperbarui', 'Perubahan blok waktu disimpan.');
      await load();
    } catch (err) {
      toast.error('Gagal mengubah jadwal', err instanceof ApiClientError ? err.message : 'Coba lagi');
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await api.delete(`/student/time-blocks/${deletingId}`);
      setDeletingId(null);
      toast.success('Jadwal dihapus', 'Blok waktu telah dihapus.');
      await load();
    } catch {
      toast.error('Gagal menghapus jadwal');
    }
  };

  return (
    <StudentLayout
      title="A — Atur (Time Blocking)"
      subtitle="Rencanakan blok waktu belajar harian agar tugas sekolah tidak menumpuk di malam hari"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreate} className="card-surface space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Plus className="h-5 w-5 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Buat Blok Waktu Baru</h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Tanggal</label>
            <input
              type="date"
              required
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Nama Aktivitas Belajar</label>
            <input
              type="text"
              required
              value={activityName}
              onChange={(e) => setActivityName(e.target.value)}
              placeholder="Contoh: Mengerjakan latihan IPA"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Kategori</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
              <option value="Belajar">Belajar / PR</option>
              <option value="Ulangan">Persiapan Ulangan</option>
              <option value="Proyek">Tugas Proyek</option>
              <option value="Istirahat">Istirahat / Ibadah</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Jam Mulai</label>
              <input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Jam Selesai</label>
              <input type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} className="input-field" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Catatan (Opsional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Target kecil pada sesi ini"
              className="input-field"
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? 'Menyimpan...' : 'Simpan Jadwal Belajar'}
          </button>
        </form>

        <div className="card-surface p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-bold text-slate-900">Jadwal Tanggal {selectedDate}</h2>
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input-field w-auto"
            />
          </div>

          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={load} />}
          {!loading && !error && blocks.length === 0 && (
            <EmptyState
              title="Belum ada jadwal pada tanggal ini"
              description="Tambahkan blok waktu belajar di formulir sebelah kiri untuk mengatur waktumu."
            />
          )}

          {!loading && !error && blocks.length > 0 && (
            <div className="space-y-3">
              {blocks.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand-700">
                        {b.startTime} - {b.endTime}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {b.category}
                      </span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">{b.activityName}</p>
                    {b.notes && <p className="mt-0.5 text-xs text-slate-500">{b.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleDone(b)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {b.status === 'completed' ? 'Batal Selesai' : 'Tandai Selesai'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(b)}
                      aria-label="Ubah jadwal"
                      className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingId(b.id)}
                      aria-label="Hapus jadwal"
                      className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Ubah Jadwal Time Blocking">
        {editing && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Nama Aktivitas</label>
              <input
                type="text"
                required
                value={editing.activityName}
                onChange={(e) => setEditing({ ...editing, activityName: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Jam Mulai</label>
                <input
                  type="time"
                  required
                  value={editing.startTime}
                  onChange={(e) => setEditing({ ...editing, startTime: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Jam Selesai</label>
                <input
                  type="time"
                  required
                  value={editing.endTime}
                  onChange={(e) => setEditing({ ...editing, endTime: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Catatan</label>
              <input
                type="text"
                value={editing.notes || ''}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Batal</button>
              <button type="submit" className="btn-primary">Simpan Perubahan</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Hapus Blok Waktu?"
        message="Jadwal belajar ini akan dihapus secara permanen dari kalender harian Anda."
        confirmLabel="Hapus"
        danger
      />
    </StudentLayout>
  );
}
