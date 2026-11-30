import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Plus, Settings, Trash2 } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { Modal } from '../../components/ui/Modal';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from './AdminLayout';

interface SettingItem {
  key: string;
  value: string;
  description: string | null;
}

interface SelfCheckConfigAdmin {
  id: number;
  title: string;
  description: string;
  disclaimer: string;
  isDraftDefault: boolean;
  questions: Array<{
    id: number;
    prompt: string;
    dimension: string;
    isActive: boolean;
    options: Array<{ id: number; label: string; scoreValue: number }>;
  }>;
}

export function AdminSettingsPage() {
  const toast = useToast();
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [selfCheck, setSelfCheck] = useState<SelfCheckConfigAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const [addQuestionOpen, setAddQuestionOpen] = useState(false);
  const [newPrompt, setNewPrompt] = useState('');
  const [newDimension, setNewDimension] = useState('Regulasi Diri');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, scRes] = await Promise.all([
        api.get<SettingItem[]>('/admin/settings'),
        api.get<SelfCheckConfigAdmin | null>('/admin/self-check/config'),
      ]);
      setSettings(sRes);
      setSelfCheck(scRes);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat pengaturan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.put('/admin/settings', {
        settings: settings.map((s) => ({ key: s.key, value: s.value })),
      });
      toast.success('Pengaturan disimpan');
    } catch (err) {
      toast.error('Gagal menyimpan pengaturan', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSelfCheckMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selfCheck) return;
    try {
      await api.patch(`/admin/self-check/config/${selfCheck.id}`, {
        title: selfCheck.title,
        description: selfCheck.description,
        disclaimer: selfCheck.disclaimer,
        isDraftDefault: selfCheck.isDraftDefault,
      });
      toast.success('Konfigurasi Self-Check diperbarui');
    } catch (err) {
      toast.error('Gagal memperbarui Self-Check', err instanceof ApiClientError ? err.message : 'Coba lagi');
    }
  };

  const handleAddScQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selfCheck) return;
    try {
      await api.post(`/admin/self-check/config/${selfCheck.id}/questions`, {
        prompt: newPrompt,
        dimension: newDimension,
        sortOrder: selfCheck.questions.length + 1,
        options: [
          { label: 'Tidak pernah', scoreValue: 1 },
          { label: 'Kadang-kadang', scoreValue: 2 },
          { label: 'Sering', scoreValue: 3 },
          { label: 'Sangat sering', scoreValue: 4 },
        ],
      });
      setAddQuestionOpen(false);
      setNewPrompt('');
      toast.success('Butir pertanyaan Self-Check ditambahkan');
      await load();
    } catch (err) {
      toast.error('Gagal menambah pertanyaan', err instanceof ApiClientError ? err.message : 'Coba lagi');
    }
  };

  const deactivateScQuestion = async (qId: number) => {
    try {
      await api.delete(`/admin/self-check/questions/${qId}`);
      toast.success('Pertanyaan dinonaktifkan');
      await load();
    } catch {
      toast.error('Gagal menonaktifkan pertanyaan');
    }
  };

  return (
    <AdminLayout
      title="Pengaturan Sistem & Instrumen Self-Check"
      subtitle="Sesuaikan kebijakan aplikasi dan konfigurasi instrumen Self-Check setelah disetujui"
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && (
        <div className="space-y-6">
          <form onSubmit={handleSaveSettings} className="card-surface p-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <Settings className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-bold text-slate-900">Konfigurasi Kebijakan Sistem</h2>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {settings.map((s, idx) => (
                <div key={s.key} className="rounded-xl border border-slate-200 p-4">
                  <label className="block font-mono text-xs font-bold text-slate-800">{s.key}</label>
                  {s.description && <p className="mt-0.5 text-[11px] text-slate-500">{s.description}</p>}
                  <input
                    type="text"
                    value={s.value}
                    onChange={(e) =>
                      setSettings((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                      )
                    }
                    className="input-field mt-2"
                  />
                </div>
              ))}
            </div>

            <button type="submit" disabled={savingSettings} className="btn-primary mt-5">
              {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Sistem'}
            </button>
          </form>

          {selfCheck && (
            <div className="card-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-brand-600" />
                  <h2 className="text-lg font-bold text-slate-900">Konfigurasi Instrumen Self-Check</h2>
                </div>
                <button type="button" onClick={() => setAddQuestionOpen(true)} className="btn-secondary text-xs">
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Butir Self-Check
                </button>
              </div>

              <form onSubmit={handleSaveSelfCheckMeta} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Judul Instrumen</label>
                  <input
                    type="text"
                    value={selfCheck.title}
                    onChange={(e) => setSelfCheck({ ...selfCheck, title: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Disclaimer Edukatif</label>
                  <textarea
                    rows={2}
                    value={selfCheck.disclaimer}
                    onChange={(e) => setSelfCheck({ ...selfCheck, disclaimer: e.target.value })}
                    className="input-field"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={!selfCheck.isDraftDefault}
                    onChange={(e) => setSelfCheck({ ...selfCheck, isDraftDefault: !e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600"
                  />
                  <span>Tandai instrumen ini sudah resmi disetujui pihak terkait (bukan draf awal)</span>
                </label>
                <button type="submit" className="btn-primary text-xs">Simpan Metadata Instrumen</button>
              </form>

              <div className="mt-6 space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900">Butir Pernyataan Aktif</h3>
                {selfCheck.questions
                  .filter((q) => q.isActive)
                  .map((q, idx) => (
                    <div key={q.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs">
                      <div>
                        <span className="font-bold text-brand-700">{q.dimension}</span>
                        <p className="mt-0.5 text-sm text-slate-800">
                          {idx + 1}. {q.prompt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deactivateScQuestion(q.id)}
                        aria-label="Nonaktifkan pertanyaan"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal open={addQuestionOpen} onClose={() => setAddQuestionOpen(false)} title="Tambah Butir Self-Check">
        <form onSubmit={handleAddScQuestion} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Dimensi / Aspek</label>
            <input
              type="text"
              required
              value={newDimension}
              onChange={(e) => setNewDimension(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Pernyataan</label>
            <textarea
              rows={3}
              required
              value={newPrompt}
              onChange={(e) => setNewPrompt(e.target.value)}
              className="input-field"
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Opsi bawaan skala 1-4 (Tidak pernah s.d. Sangat sering) akan otomatis dibuat.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddQuestionOpen(false)} className="btn-secondary">Batal</button>
            <button type="submit" className="btn-primary">Simpan Butir</button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
