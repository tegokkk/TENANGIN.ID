import { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquareHeart } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

interface CaseChoice {
  id: string;
  label: string;
  isOptimal: boolean;
  feedback: string;
}

interface CaseStudy {
  id: number;
  title: string;
  scenario: string;
  choicesJson: CaseChoice[];
}

export function CaseStudiesPage() {
  const toast = useToast();
  const [studies, setStudies] = useState<CaseStudy[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<number, { feedback: string; isOptimal: boolean }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ studies: CaseStudy[] }>('/student/case-studies');
      setStudies(res.studies);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat studi kasus');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submitStudy = async (studyId: number) => {
    const choiceId = selectedChoice[studyId];
    if (!choiceId) {
      toast.warning('Pilih respons terlebih dahulu', 'Tentukan tindakan yang menurutmu paling tepat.');
      return;
    }

    try {
      const res = await api.post<{ feedback: string; isOptimal: boolean }>(`/student/case-studies/${studyId}/submit`, {
        selectedChoiceId: choiceId,
        reflectionNote: notes[studyId] || undefined,
      });
      setFeedbackMap((prev) => ({ ...prev, [studyId]: res }));
      toast.success('Respons tersimpan', 'Lihat umpan balik di bawah studi kasus.');
    } catch (err) {
      toast.error('Gagal mengirim respons', err instanceof ApiClientError ? err.message : 'Coba lagi');
    }
  };

  return (
    <StudentLayout
      title="Studi Kasus Interaktif"
      subtitle="Latih pengambilan keputusan menghadapi situasi prokrastinasi yang sering dialami siswa SMP"
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && studies.length === 0 && (
        <EmptyState title="Studi kasus belum tersedia" description="Belum ada studi kasus yang dipublikasikan." />
      )}

      {!loading && !error && studies.length > 0 && (
        <div className="space-y-6">
          {studies.map((cs) => {
            const fb = feedbackMap[cs.id];
            return (
              <div key={cs.id} className="card-surface p-6">
                <div className="flex items-center gap-2 text-brand-700">
                  <MessageSquareHeart className="h-5 w-5" />
                  <h2 className="text-lg font-bold text-slate-900">{cs.title}</h2>
                </div>
                <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                  {cs.scenario}
                </p>

                <div className="mt-4 space-y-2.5">
                  {cs.choicesJson.map((c) => {
                    const active = selectedChoice[cs.id] === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedChoice((prev) => ({ ...prev, [cs.id]: c.id }))}
                        className={`w-full rounded-xl border p-3.5 text-left text-sm transition ${
                          active
                            ? 'border-brand-600 bg-brand-50 font-semibold text-brand-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4">
                  <input
                    type="text"
                    value={notes[cs.id] || ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [cs.id]: e.target.value }))}
                    placeholder="Refleksi singkatmu jika berada di posisi tokoh ini (opsional)..."
                    className="input-field"
                  />
                </div>

                <button type="button" onClick={() => submitStudy(cs.id)} className="btn-primary mt-4">
                  Kirim Pilihan & Lihat Umpan Balik
                </button>

                {fb && (
                  <div
                    className={`mt-4 rounded-2xl border p-4 text-sm ${
                      fb.isOptimal
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{fb.isOptimal ? 'Pilihan Strategis!' : 'Perlu Penyesuaian Strategi'}</span>
                    </div>
                    <p className="mt-1">{fb.feedback}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </StudentLayout>
  );
}
