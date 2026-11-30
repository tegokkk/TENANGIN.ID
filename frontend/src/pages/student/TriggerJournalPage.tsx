import React, { useState } from 'react';
import { Brain, Lock, Plus, Trash2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

interface JournalEntry {
  id: number;
  situation: string;
  thought: string;
  feeling: string;
  alternativeThought: string;
  createdAt: string;
}

const REAPPRAISAL_EXAMPLES = [
  'Tugas ini memang terasa banyak, tapi aku bisa mulai dari 1 bagian kecil selama 10 menit dulu.',
  'Merasa cemas sebelum ujian itu wajar; nilai satu ujian tidak menentukan seluruh masa depanku.',
  'Aku tidak harus sempurna hari ini — cukup berusaha sebaik yang aku bisa dan beristirahat cukup.',
];

export function TriggerJournalPage() {
  const toast = useToast();
  const [entries, setEntries] = useState<JournalEntry[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('tenangin_trigger_journals') || '[]');
    } catch {
      return [];
    }
  });

  const [situation, setSituation] = useState('');
  const [thought, setThought] = useState('');
  const [feeling, setFeeling] = useState('');
  const [alternativeThought, setAlternativeThought] = useState('');

  const persist = (next: JournalEntry[]) => {
    setEntries(next);
    localStorage.setItem('tenangin_trigger_journals', JSON.stringify(next));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!situation.trim() || !thought.trim() || !feeling.trim()) return;
    const item: JournalEntry = {
      id: Date.now(),
      situation: situation.trim(),
      thought: thought.trim(),
      feeling: feeling.trim(),
      alternativeThought: alternativeThought.trim(),
      createdAt: new Date().toISOString(),
    };
    persist([item, ...entries]);
    setSituation('');
    setThought('');
    setFeeling('');
    setAlternativeThought('');
    toast.success('Jurnal tersimpan secara privat', 'Catatan ini hanya dapat dilihat oleh kamu sendiri.');
  };

  const handleDelete = (id: number) => {
    persist(entries.filter((e) => e.id !== id));
    toast.info('Catatan dihapus', 'Jurnal telah dihapus dari daftar pribadimu.');
  };

  return (
    <StudentLayout
      title="Catat — Jurnal Pemicu & Pikiran"
      subtitle="Latihan regulasi emosi (cognitive reappraisal): kenali situasi, pikiran, perasaan, dan pikiran alternatif realistis (F3)"
    >
      <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-brand-200 bg-brand-50/80 px-4 py-3 text-xs text-brand-900">
        <Lock className="h-4 w-4 shrink-0 text-brand-600" />
        <span>
          <strong>Privat & Rahasia:</strong> Jurnal ini bersifat pribadi dan{' '}
          <strong>tidak terbaca oleh Guru BK</strong> tanpa persetujuanmu. Tidak ada paksaan untuk selalu berpikir
          positif — cukup tuliskan sudut pandang yang lebih realistis dan ramah pada dirimu.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="card-surface space-y-4 p-6 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-brand-900">Jurnal Singkat</h2>
              <p className="text-xs text-slate-500">Isi dengan jujur, singkat, dan tanpa menghakimi diri</p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-brand-900">1. Situasi apa yang terjadi?</label>
            <input
              type="text"
              required
              value={situation}
              onChange={(e) => setSituation(e.target.value)}
              placeholder="Contoh: Ada 3 tugas dan ulangan Matematika minggu ini"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-brand-900">2. Pikiran apa yang muncul?</label>
            <textarea
              rows={2}
              required
              value={thought}
              onChange={(e) => setThought(e.target.value)}
              placeholder="Contoh: Aku pasti gagal dan tidak sempat menyelesaikan semuanya"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-brand-900">3. Perasaan yang kamu rasakan?</label>
            <input
              type="text"
              required
              value={feeling}
              onChange={(e) => setFeeling(e.target.value)}
              placeholder="Contoh: Cemas, dada sesak, lelah, kewalahan"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-brand-900">
              4. Pikiran alternatif yang lebih realistis (opsional)
            </label>
            <textarea
              rows={2}
              value={alternativeThought}
              onChange={(e) => setAlternativeThought(e.target.value)}
              placeholder="Pilih contoh di bawah atau tulis versimu sendiri..."
              className="input-field"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {REAPPRAISAL_EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setAlternativeThought(ex)}
                  className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-left text-[11px] text-brand-800 hover:bg-brand-100"
                >
                  + Contoh {i + 1}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn-primary w-full py-2.5">
            <Plus className="h-4 w-4" />
            Simpan Jurnal Pribadi
          </button>
        </form>

        <div className="space-y-3 lg:col-span-6">
          <h2 className="text-sm font-extrabold text-brand-900">
            Riwayat Jurnal Pribadimu ({entries.length})
          </h2>
          {entries.length === 0 ? (
            <div className="card-surface p-8 text-center text-xs text-slate-500">
              Belum ada catatan jurnal. Mulai tulis satu situasi yang membuatmu tertekan hari ini.
            </div>
          ) : (
            entries.map((item) => (
              <div key={item.id} className="card-surface p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-brand-700">
                    {new Date(item.createdAt).toLocaleString('id-ID', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Hapus catatan"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 space-y-1.5 text-xs text-slate-700">
                  <p>
                    <strong className="text-brand-900">Situasi:</strong> {item.situation}
                  </p>
                  <p>
                    <strong className="text-brand-900">Pikiran:</strong> {item.thought}
                  </p>
                  <p>
                    <strong className="text-brand-900">Perasaan:</strong> {item.feeling}
                  </p>
                  {item.alternativeThought && (
                    <p className="mt-2 rounded-xl bg-brand-50 p-2.5 text-brand-900">
                      <strong>Pikiran Alternatif:</strong> {item.alternativeThought}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
