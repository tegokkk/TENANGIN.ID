import { useEffect, useState } from 'react';
import { CheckCircle2, CheckSquare, XCircle } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

interface QuizListItem {
  id: number;
  title: string;
  description: string;
  passingScore: number;
  _count: { questions: number };
  attempts: Array<{ scorePercent: number; passed: boolean; createdAt: string }>;
}

interface ActiveQuiz {
  id: number;
  title: string;
  description: string;
  passingScore: number;
  questions: Array<{
    id: number;
    prompt: string;
    options: Array<{ id: number; label: string }>;
  }>;
}

interface QuizResult {
  attempt: {
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    passed: boolean;
  };
  feedback: Array<{
    questionId: number;
    prompt: string;
    isCorrect: boolean;
    correctOptionLabel: string | null;
    explanation: string | null;
  }>;
}

export function QuizzesPage() {
  const toast = useToast();
  const [quizzes, setQuizzes] = useState<QuizListItem[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<QuizListItem[]>('/student/quizzes');
      setQuizzes(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat daftar kuis');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadList();
  }, []);

  const startQuiz = async (quizId: number) => {
    setResult(null);
    setAnswers({});
    try {
      const q = await api.get<ActiveQuiz>(`/student/quizzes/${quizId}`);
      setActiveQuiz(q);
    } catch (err) {
      toast.error('Gagal membuka kuis', err instanceof ApiClientError ? err.message : 'Coba lagi');
    }
  };

  const submitQuiz = async () => {
    if (!activeQuiz) return;
    if (Object.keys(answers).length !== activeQuiz.questions.length) {
      toast.warning('Belum lengkap', 'Jawab semua pertanyaan sebelum mengirim kuis.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<QuizResult>(`/student/quizzes/${activeQuiz.id}/submit`, {
        answers: Object.entries(answers).map(([questionId, selectedOptionId]) => ({
          questionId: Number(questionId),
          selectedOptionId,
        })),
      });
      setResult(res);
      toast.success('Kuis selesai', `Skor Anda: ${res.attempt.scorePercent}%`);
      await loadList();
    } catch (err) {
      toast.error('Gagal mengirim kuis', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentLayout title="Kuis Pemahaman" subtitle="Uji pemahamanmu tentang prokrastinasi dan strategi MULAI">
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadList} />}

      {!loading && !error && !activeQuiz && quizzes.length === 0 && (
        <EmptyState title="Belum ada kuis" description="Administrator belum menerbitkan kuis." />
      )}

      {!loading && !error && !activeQuiz && quizzes.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {quizzes.map((q) => {
            const last = q.attempts[0];
            return (
              <div key={q.id} className="card-surface flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                      {q._count.questions} Soal
                    </span>
                    <span className="text-xs text-slate-500">Batas lulus: {q.passingScore}%</span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-slate-900">{q.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{q.description}</p>
                  {last && (
                    <p className="mt-3 text-xs font-semibold text-slate-700">
                      Percobaan terakhir: {last.scorePercent}% ({last.passed ? 'Lulus' : 'Perlu Ulang'})
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={q._count.questions === 0}
                  onClick={() => startQuiz(q.id)}
                  className="btn-primary mt-5"
                >
                  <CheckSquare className="h-4 w-4" />
                  {last ? 'Kerjakan Ulang Kuis' : 'Mulai Kuis'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {activeQuiz && (
        <div className="card-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">{activeQuiz.title}</h2>
              <p className="text-xs text-slate-500">{activeQuiz.description}</p>
            </div>
            <button type="button" onClick={() => setActiveQuiz(null)} className="btn-secondary text-xs">
              Kembali ke Daftar Kuis
            </button>
          </div>

          {result ? (
            <div className="mt-6 space-y-5">
              <div
                className={`rounded-2xl border p-5 ${
                  result.attempt.passed
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <p className="text-sm font-bold">
                  {result.attempt.passed ? 'Hebat! Kamu Lulus Kuis Ini' : 'Terus Belajar, Kamu Bisa Coba Lagi'}
                </p>
                <p className="mt-1 text-2xl font-extrabold">
                  Skor: {result.attempt.scorePercent}% ({result.attempt.correctCount}/{result.attempt.totalCount} benar)
                </p>
              </div>

              <div className="space-y-3">
                {result.feedback.map((f, idx) => (
                  <div key={f.questionId} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-start gap-2.5">
                      {f.isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                      )}
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {idx + 1}. {f.prompt}
                        </p>
                        {!f.isCorrect && f.correctOptionLabel && (
                          <p className="mt-1 text-xs font-semibold text-emerald-700">
                            Jawaban tepat: {f.correctOptionLabel}
                          </p>
                        )}
                        {f.explanation && <p className="mt-1 text-xs text-slate-600">{f.explanation}</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {activeQuiz.questions.map((q, idx) => (
                <div key={q.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-sm font-bold text-slate-900">
                    {idx + 1}. {q.prompt}
                  </p>
                  <div className="mt-3 space-y-2">
                    {q.options.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: o.id }))}
                        className={`w-full rounded-xl border px-4 py-2.5 text-left text-xs font-semibold transition ${
                          answers[q.id] === o.id
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button type="button" disabled={submitting} onClick={submitQuiz} className="btn-primary w-full py-3">
                {submitting ? 'Memeriksa Jawaban...' : 'Kirim Jawaban Kuis'}
              </button>
            </div>
          )}
        </div>
      )}
    </StudentLayout>
  );
}
