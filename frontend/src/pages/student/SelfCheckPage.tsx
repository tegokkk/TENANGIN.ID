import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Info, ShieldAlert } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

interface SelfCheckOption {
  id: number;
  label: string;
  scoreValue: number;
}

interface SelfCheckQuestion {
  id: number;
  prompt: string;
  dimension: string;
  options: SelfCheckOption[];
}

interface SelfCheckConfig {
  id: number;
  title: string;
  description: string;
  disclaimer: string;
  isDraftDefault: boolean;
  questions: SelfCheckQuestion[];
}

interface SelfCheckRecord {
  id: number;
  totalScore: number;
  maxPossibleScore: number;
  categoryLabel: string;
  interpretationText: string;
  createdAt: string;
}

export function SelfCheckPage() {
  const toast = useToast();
  const [config, setConfig] = useState<SelfCheckConfig | null>(null);
  const [history, setHistory] = useState<SelfCheckRecord[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [latestResult, setLatestResult] = useState<SelfCheckRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cfg, hist] = await Promise.all([
        api.get<SelfCheckConfig>('/self-check/config'),
        api.get<SelfCheckRecord[]>('/self-check/history'),
      ]);
      setConfig(cfg);
      setHistory(hist);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat Self-Check');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    if (Object.keys(answers).length !== config.questions.length) {
      toast.warning('Belum lengkap', 'Silakan jawab seluruh pernyataan terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<SelfCheckRecord>('/self-check/submit', {
        configId: config.id,
        answers: Object.entries(answers).map(([questionId, optionId]) => ({
          questionId: Number(questionId),
          optionId,
        })),
      });
      setLatestResult(res);
      setAnswers({});
      setHistory((prev) => [res, ...prev]);
      toast.success('Self-Check tersimpan', 'Interpretasi edukatif hasil skrining awal telah ditampilkan.');
    } catch (err) {
      toast.error('Gagal mengirim', err instanceof ApiClientError ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentLayout
      title="M — Mengenali (Self-Check)"
      subtitle="Skrining awal kebiasaan menunda tugas secara edukatif dan reflektif"
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && config && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Catatan Edukatif (Bukan Diagnosis Psikologis)</p>
                <p className="mt-1 leading-relaxed">{config.disclaimer}</p>
                {config.isDraftDefault && (
                  <p className="mt-1 font-medium text-amber-800">
                    Instrumen ini menggunakan templat awal yang dapat disesuaikan oleh Administrator/Guru BK.
                  </p>
                )}
              </div>
            </div>
          </div>

          {latestResult && (
            <div className="card-surface border-brand-200 bg-brand-50/50 p-6">
              <div className="flex items-center gap-2 text-brand-700">
                <Info className="h-5 w-5" />
                <h2 className="text-lg font-extrabold">Hasil Self-Check Terbaru</h2>
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900">{latestResult.categoryLabel}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{latestResult.interpretationText}</p>
              <p className="mt-3 text-xs font-semibold text-slate-500">
                Skor Refleksi: {latestResult.totalScore} / {latestResult.maxPossibleScore}
              </p>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleSubmit} className="card-surface space-y-5 p-6 lg:col-span-8">
              <div className="border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-brand-600" />
                  <h2 className="text-lg font-bold text-slate-900">{config.title}</h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">{config.description}</p>
              </div>

              <div className="space-y-4">
                {config.questions.map((q, idx) => (
                  <div key={q.id} className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-brand-700">Pernyataan {idx + 1}</span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                        {q.dimension}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{q.prompt}</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt) => {
                        const selected = answers[q.id] === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                            className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                              selected
                                ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? 'Menghitung & Menyimpan...' : 'Simpan Jawaban Self-Check'}
              </button>
            </form>

            <div className="card-surface p-6 lg:col-span-4">
              <h3 className="text-base font-bold text-slate-900">Riwayat Self-Check Pribadi</h3>
              {history.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Belum ada riwayat pengisian.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {history.map((h) => (
                    <div key={h.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <p className="text-xs font-bold text-slate-900">{h.categoryLabel}</p>
                      <p className="mt-1 text-xs text-slate-600">{h.interpretationText}</p>
                      <p className="mt-2 text-[11px] text-slate-400">
                        Skor {h.totalScore}/{h.maxPossibleScore} • {new Date(h.createdAt).toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
