import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Zap } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

interface TwoMinuteLogItem {
  id: number;
  taskTitle: string;
  firstTinyStep: string;
  durationSeconds: number;
  reflectionNote: string | null;
  completedAt: string;
}

const examples = [
  { task: 'PR Matematika 10 soal', tinyStep: 'Buka buku tulis, tulis tanggal, dan baca soal nomor 1.' },
  { task: 'Membuat ringkasan bab IPA', tinyStep: 'Tulis judul bab dan 3 subjudul utama di kertas.' },
  { task: 'Menyiapkan presentasi Bahasa Indonesia', tinyStep: 'Buat slide judul dan tulis 1 kalimat pembuka.' },
];

export function TwoMinuteRulePage() {
  const toast = useToast();
  const [logs, setLogs] = useState<TwoMinuteLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [taskTitle, setTaskTitle] = useState('');
  const [firstTinyStep, setFirstTinyStep] = useState('');
  const [checklist, setChecklist] = useState([
    { label: 'Jauhkan gawai dari jangkauan tangan', checked: false },
    { label: 'Siapkan alat tulis dan buku yang diperlukan', checked: false },
    { label: 'Jalankan langkah awal selama 2 menit penuh', checked: false },
  ]);
  const [reflectionNote, setReflectionNote] = useState('');

  // Timestamp-anchored 2-minute simulation timer
  const [running, setRunning] = useState(false);
  const [endAtMs, setEndAtMs] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(120);
  const [saving, setSaving] = useState(false);
  const notifiedRef = useRef(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<TwoMinuteLogItem[]>('/student/two-minute');
      setLogs(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat riwayat Aturan 2 Menit');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (!running || !endAtMs) return;
    const tick = () => {
      const sec = Math.max(0, Math.ceil((endAtMs - Date.now()) / 1000));
      setRemaining(sec);
      if (sec === 0 && !notifiedRef.current) {
        notifiedRef.current = true;
        setRunning(false);
        toast.success('2 Menit Selesai', 'Kamu sudah mematahkan rasa enggan memulai! Simpan catatan aksimu.');
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [running, endAtMs, toast]);

  const startTimer = () => {
    notifiedRef.current = false;
    setEndAtMs(Date.now() + 120 * 1000);
    setRemaining(120);
    setRunning(true);
  };

  const resetTimer = () => {
    setRunning(false);
    setEndAtMs(null);
    setRemaining(120);
    notifiedRef.current = false;
  };

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await api.post<TwoMinuteLogItem>('/student/two-minute', {
        taskTitle,
        firstTinyStep,
        checklist: checklist.filter((c) => c.checked).map((c) => c.label),
        durationSeconds: 120 - remaining > 10 ? 120 - remaining : 120,
        reflectionNote: reflectionNote || undefined,
      });
      setLogs((prev) => [created, ...prev]);
      setTaskTitle('');
      setFirstTinyStep('');
      setReflectionNote('');
      resetTimer();
      toast.success('Aksi 2 Menit tercatat', 'Langkah kecilmu berhasil disimpan ke riwayat progres.');
    } catch (err) {
      toast.error('Gagal menyimpan', err instanceof ApiClientError ? err.message : 'Periksa input Anda');
    } finally {
      setSaving(false);
    }
  };

  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');

  return (
    <StudentLayout
      title="L — Lakukan (Aturan 2 Menit)"
      subtitle="Mulai dari langkah awal yang sangat ringan selama 2 menit untuk memutus kebiasaan menunda"
    >
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface space-y-5 p-6 lg:col-span-7">
            <div>
              <div className="flex items-center gap-2 text-emerald-700">
                <Zap className="h-5 w-5" />
                <h2 className="text-lg font-bold text-slate-900">Simulasi Langkah Awal 2 Menit</h2>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Jika tugas terasa berat, jangan fokus pada selesainya seluruh tugas. Fokuslah melakukan versi
                paling ringan selama 120 detik pertama.
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Hitung Mundur 2 Menit</p>
              <p className="mt-2 font-mono text-5xl font-extrabold text-slate-900">
                {mins}:{secs}
              </p>
              <div className="mt-4 flex justify-center gap-3">
                {!running ? (
                  <button type="button" onClick={startTimer} className="btn-primary bg-emerald-600 hover:bg-emerald-700">
                    <Play className="h-4 w-4" />
                    Mulai Simulasi 2 Menit
                  </button>
                ) : (
                  <button type="button" onClick={() => setRunning(false)} className="btn-secondary">
                    Jeda
                  </button>
                )}
                <button type="button" onClick={resetTimer} className="btn-secondary">
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveLog} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Tugas yang Ingin Dikerjakan</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Contoh: Merangkum Bab 4 IPS"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Langkah Kecil 2 Menit Pertama</label>
                <input
                  type="text"
                  required
                  value={firstTinyStep}
                  onChange={(e) => setFirstTinyStep(e.target.value)}
                  placeholder="Contoh: Tulis judul bab dan baca paragraf pertama"
                  className="input-field"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-bold text-slate-700">Checklist Tindakan Awal</p>
                {checklist.map((item, idx) => (
                  <label key={item.label} className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) =>
                        setChecklist((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, checked: e.target.checked } : c))
                        )
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Catatan Setelah Memulai (Opsional)</label>
                <textarea
                  rows={2}
                  value={reflectionNote}
                  onChange={(e) => setReflectionNote(e.target.value)}
                  placeholder="Bagaimana perasaanmu setelah melewati 2 menit pertama?"
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={saving} className="btn-primary w-full">
                <CheckCircle2 className="h-4 w-4" />
                {saving ? 'Menyimpan...' : 'Catat Penyelesaian Aturan 2 Menit'}
              </button>
            </form>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="card-surface p-6">
              <h3 className="text-base font-bold text-slate-900">Contoh Penerapan Cepat</h3>
              <div className="mt-3 space-y-3">
                {examples.map((ex) => (
                  <button
                    key={ex.task}
                    type="button"
                    onClick={() => {
                      setTaskTitle(ex.task);
                      setFirstTinyStep(ex.tinyStep);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <p className="text-xs font-bold text-slate-900">{ex.task}</p>
                    <p className="mt-1 text-xs text-slate-600">Langkah 2 menit: {ex.tinyStep}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="card-surface p-6">
              <h3 className="text-base font-bold text-slate-900">Riwayat Aksi 2 Menit</h3>
              {loading && <LoadingState />}
              {error && <ErrorState message={error} onRetry={load} />}
              {!loading && !error && logs.length === 0 && (
                <p className="mt-3 text-sm text-slate-500">Belum ada aktivitas 2 menit yang dicatat.</p>
              )}
              {!loading && !error && logs.length > 0 && (
                <div className="mt-3 space-y-2.5 max-h-[320px] overflow-y-auto">
                  {logs.map((l) => (
                    <div key={l.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                      <p className="font-bold text-slate-900">{l.taskTitle}</p>
                      <p className="mt-0.5 text-slate-600">{l.firstTinyStep}</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {new Date(l.completedAt).toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
