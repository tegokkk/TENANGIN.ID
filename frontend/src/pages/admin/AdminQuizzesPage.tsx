import React, { useEffect, useState } from 'react';
import { CheckSquare, Plus, Trash2 } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { Modal } from '../../components/ui/Modal';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from './AdminLayout';

interface AdminQuiz {
  id: number;
  title: string;
  description: string;
  passingScore: number;
  isPublished: boolean;
  _count: { attempts: number };
  questions: Array<{
    id: number;
    prompt: string;
    options: Array<{ id: number; label: string; isCorrect: boolean }>;
  }>;
}

export function AdminQuizzesPage() {
  const toast = useToast();
  const [quizzes, setQuizzes] = useState<AdminQuiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [quizOpen, setQuizOpen] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDesc, setQuizDesc] = useState('');
  const [passingScore, setPassingScore] = useState(70);

  const [targetQuizId, setTargetQuizId] = useState<number | null>(null);
  const [prompt, setPrompt] = useState('');
  const [explanation, setExplanation] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<AdminQuiz[]>('/admin/quizzes');
      setQuizzes(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat kuis');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const createQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/quizzes', {
        title: quizTitle,
        description: quizDesc,
        passingScore,
        isPublished: true,
      });
      setQuizOpen(false);
      setQuizTitle('');
      setQuizDesc('');
      toast.success('Kuis dibuat');
      await load();
    } catch (err) {
      toast.error('Gagal membuat kuis', err instanceof ApiClientError ? err.message : 'Coba lagi');
    }
  };

  const addQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetQuizId) return;
    const rawOpts = [opt1, opt2, opt3].filter((x) => x.trim().length > 0);
    if (rawOpts.length < 2) {
      toast.warning('Minimal 2 pilihan jawaban');
      return;
    }

    try {
      await api.post(`/admin/quizzes/${targetQuizId}/questions`, {
        prompt,
        explanation: explanation || null,
        options: rawOpts.map((label, idx) => ({
          label,
          isCorrect: idx === correctIdx,
        })),
      });
      setTargetQuizId(null);
      setPrompt('');
      setExplanation('');
      setOpt1('');
      setOpt2('');
      setOpt3('');
      toast.success('Pertanyaan ditambahkan');
      await load();
    } catch (err) {
      toast.error('Gagal menambah pertanyaan', err instanceof ApiClientError ? err.message : 'Coba lagi');
    }
  };

  const deleteQuestion = async (qId: number) => {
    try {
      await api.delete(`/admin/questions/${qId}`);
      toast.success('Pertanyaan dihapus');
      await load();
    } catch {
      toast.error('Gagal menghapus pertanyaan');
    }
  };

  return (
    <AdminLayout title="Manajemen Kuis & Pertanyaan" subtitle="Susun evaluasi pemahaman siswa terhadap strategi MULAI">
      <div className="mb-5 flex justify-end">
        <button type="button" onClick={() => setQuizOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Buat Kuis Baru
        </button>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && (
        <div className="space-y-6">
          {quizzes.map((q) => (
            <div key={q.id} className="card-surface p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <CheckSquare className="h-5 w-5 text-brand-600" />
                    <h2 className="text-lg font-bold text-slate-900">{q.title}</h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {q.description} • Batas lulus {q.passingScore}% • {q._count.attempts} kali dikerjakan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTargetQuizId(q.id)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Pertanyaan
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {q.questions.length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada pertanyaan pada kuis ini.</p>
                ) : (
                  q.questions.map((ques, idx) => (
                    <div key={ques.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {idx + 1}. {ques.prompt}
                        </p>
                        <button
                          type="button"
                          onClick={() => deleteQuestion(ques.id)}
                          aria-label="Hapus pertanyaan"
                          className="rounded-lg p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <ul className="mt-2 space-y-1 text-xs text-slate-600">
                        {ques.options.map((o) => (
                          <li key={o.id} className={o.isCorrect ? 'font-bold text-emerald-700' : ''}>
                            • {o.label} {o.isCorrect ? '(Jawaban Benar)' : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={quizOpen} onClose={() => setQuizOpen(false)} title="Buat Kuis Baru">
        <form onSubmit={createQuiz} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Judul Kuis</label>
            <input type="text" required value={quizTitle} onChange={(e) => setQuizTitle(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Deskripsi</label>
            <textarea rows={2} required value={quizDesc} onChange={(e) => setQuizDesc(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Batas Lulus (%)</label>
            <input type="number" min={10} max={100} value={passingScore} onChange={(e) => setPassingScore(Number(e.target.value))} className="input-field" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setQuizOpen(false)} className="btn-secondary">Batal</button>
            <button type="submit" className="btn-primary">Simpan Kuis</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(targetQuizId)} onClose={() => setTargetQuizId(null)} title="Tambah Pertanyaan Kuis">
        <form onSubmit={addQuestion} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Pertanyaan</label>
            <textarea rows={2} required value={prompt} onChange={(e) => setPrompt(e.target.value)} className="input-field" />
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">Pilihan Jawaban (pilih satu yang benar)</label>
            {[
              { val: opt1, set: setOpt1, idx: 0 },
              { val: opt2, set: setOpt2, idx: 1 },
              { val: opt3, set: setOpt3, idx: 2 },
            ].map((item) => (
              <div key={item.idx} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correctOption"
                  checked={correctIdx === item.idx}
                  onChange={() => setCorrectIdx(item.idx)}
                />
                <input
                  type="text"
                  required={item.idx < 2}
                  value={item.val}
                  onChange={(e) => item.set(e.target.value)}
                  placeholder={`Pilihan ${item.idx + 1}`}
                  className="input-field"
                />
              </div>
            ))}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Penjelasan Edukatif (Opsional)</label>
            <input type="text" value={explanation} onChange={(e) => setExplanation(e.target.value)} className="input-field" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTargetQuizId(null)} className="btn-secondary">Batal</button>
            <button type="submit" className="btn-primary">Simpan Pertanyaan</button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
