import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { NotebookText } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { CounselorLayout } from './CounselorLayout';

interface CounselorNoteRow {
  id: number;
  title: string;
  summary: string;
  followUpPlan: string | null;
  isSharedWithStudent: boolean;
  createdAt: string;
  assignment: {
    studentProfile: {
      id: number;
      user: { fullName: string };
    };
  };
}

export function CounselorNotesPage() {
  const [notes, setNotes] = useState<CounselorNoteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<CounselorNoteRow[]>('/counselor/notes');
      setNotes(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat catatan pendampingan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <CounselorLayout
      title="Catatan Pendampingan"
      subtitle="Seluruh catatan pendampingan untuk peserta didik binaan Anda"
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && notes.length === 0 && (
        <EmptyState title="Belum ada catatan pendampingan" description="Buat catatan dari halaman detail peserta didik binaan." />
      )}

      {!loading && !error && notes.length > 0 && (
        <div className="space-y-3">
          {notes.map((n) => (
            <div key={n.id} className="card-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <NotebookText className="h-4 w-4 text-brand-600" />
                  <h2 className="text-base font-bold text-slate-900">{n.title}</h2>
                </div>
                <Link
                  to={`/counselor/students/${n.assignment.studentProfile.id}`}
                  className="text-xs font-bold text-brand-600 hover:underline"
                >
                  {n.assignment.studentProfile.user.fullName}
                </Link>
              </div>
              <p className="mt-2 text-sm text-slate-600">{n.summary}</p>
              {n.followUpPlan && <p className="mt-1.5 text-xs font-semibold text-brand-700">Tindak lanjut: {n.followUpPlan}</p>}
              <p className="mt-2 text-[11px] text-slate-400">
                {n.isSharedWithStudent ? 'Dibagikan ke siswa' : 'Internal BK'} •{' '}
                {new Date(n.createdAt).toLocaleString('id-ID')}
              </p>
            </div>
          ))}
        </div>
      )}
    </CounselorLayout>
  );
}
