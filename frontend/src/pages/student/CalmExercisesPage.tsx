import { useEffect, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw, Sparkles, Wind } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

type ExerciseId = 'napas-4-6' | 'relaksasi-otot' | 'mindfulness-3m';

const EXERCISES: Array<{
  id: ExerciseId;
  title: string;
  durationSec: number;
  durationLabel: string;
  summary: string;
  steps: string[];
}> = [
  {
    id: 'napas-4-6',
    title: 'Napas 4-6',
    durationSec: 180,
    durationLabel: '3 Menit',
    summary: 'Tarik napas perlahan 4 detik lewat hidung, lalu hembuskan lembut 6 detik lewat mulut untuk menenangkan sistem saraf.',
    steps: [
      'Duduk dengan posisi nyaman, bahu rileks, dan letakkan tangan di paha.',
      'Tarik napas perlahan selama 4 detik sambil merasakan perut mengembang.',
      'Hembuskan napas perlahan selama 6 detik seolah meniup lilin dengan lembut.',
      'Ulangi ritme ini dengan santai; kamu boleh berhenti kapan saja bila merasa cukup.',
    ],
  },
  {
    id: 'relaksasi-otot',
    title: 'Relaksasi Otot Progresif',
    durationSec: 240,
    durationLabel: '4 Menit',
    summary: 'Kencangkan kelompok otot selama 5 detik lalu lepaskan perlahan selama 10 detik untuk mengurangi ketegangan fisik akibat stres belajar.',
    steps: [
      'Kepalkan kedua tangan erat selama 5 detik, lalu lepaskan dan rasakan hangatnya relaksasi.',
      'Angkat kedua bahu ke arah telinga selama 5 detik, lalu jatuhkan perlahan.',
      'Kerutkan dahi dan pejamkan mata ringan 5 detik, lalu kendurkan seluruh wajah.',
      'Tarik napas dalam dan rasakan tubuh terasa lebih ringan dan longgar.',
    ],
  },
  {
    id: 'mindfulness-3m',
    title: 'Mindfulness 3 Menit',
    durationSec: 180,
    durationLabel: '3 Menit',
    summary: 'Latihan kesadaran penuh singkat & sukarela untuk kembali hadir di momen saat ini tanpa menghakimi pikiran yang muncul.',
    steps: [
      'Menit 1 — Sadari: Amati pikiran dan perasaan yang hadir saat ini tanpa melabeli baik atau buruk.',
      'Menit 2 — Kumpulkan Fokus: Arahkan perhatian penuh pada keluar-masuknya napas alami.',
      'Menit 3 — Perluas Kesadaran: Rasakan tubuh secara utuh, suara sekitar, lalu buka mata perlahan.',
    ],
  },
];

export function CalmExercisesPage() {
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<ExerciseId>('napas-4-6');
  const current = EXERCISES.find((e) => e.id === selectedId) ?? EXERCISES[0];

  const [secondsLeft, setSecondsLeft] = useState(current.durationSec);
  const [running, setRunning] = useState(false);
  const [completedCount, setCompletedCount] = useState<number>(() => {
    return Number(localStorage.getItem('tenangin_calm_completed') || '0');
  });

  useEffect(() => {
    setRunning(false);
    setSecondsLeft(current.durationSec);
  }, [selectedId, current.durationSec]);

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      const nextCount = completedCount + 1;
      setCompletedCount(nextCount);
      localStorage.setItem('tenangin_calm_completed', String(nextCount));
      toast.success('Latihan selesai', 'Terima kasih sudah meluangkan waktu sejenak untuk menenangkan diri.');
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, secondsLeft, completedCount, toast]);

  const elapsed = current.durationSec - secondsLeft;
  const breathCycle = elapsed % 10; // 0..3 tarik (4s), 4..9 hembus (6s)
  const breathPhase = breathCycle < 4 ? 'Tarik Napas Perlahan (4 detik)' : 'Hembuskan Lembut (6 detik)';

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <StudentLayout
      title="Ruang Tenang — Latihan Menenangkan Diri"
      subtitle="Latihan napas 4-6, relaksasi otot progresif, dan mindfulness 3–5 menit secara sukarela (F4)"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Pilihan Latihan */}
        <div className="space-y-3 lg:col-span-4">
          {EXERCISES.map((ex) => {
            const active = ex.id === selectedId;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedId(ex.id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                    : 'border-brand-200 bg-white text-brand-900 hover:bg-brand-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold">{ex.title}</p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-brand-100 text-brand-800'
                    }`}
                  >
                    {ex.durationLabel}
                  </span>
                </div>
                <p className={`mt-1.5 text-xs leading-relaxed ${active ? 'text-brand-50' : 'text-slate-600'}`}>
                  {ex.summary}
                </p>
              </button>
            );
          })}

          <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-xs text-brand-900">
            <p className="font-bold">Prinsip Latihan Sukarela</p>
            <p className="mt-1 leading-relaxed text-slate-600">
              Tidak ada target wajib atau hukuman bila kamu berhenti di tengah latihan. Total latihan yang pernah kamu
              selesaikan: <strong>{completedCount} sesi</strong>.
            </p>
          </div>
        </div>

        {/* Panel Timer & Panduan */}
        <div className="card-surface p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
                <Wind className="h-3.5 w-3.5" />
                {current.durationLabel} • Sukarela
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-brand-900">{current.title}</h2>
            </div>
            <div className="text-right">
              <p className="font-mono text-4xl font-extrabold text-brand-800">
                {mins}:{secs}
              </p>
              <p className="text-xs text-slate-500">Sisa waktu latihan</p>
            </div>
          </div>

          {selectedId === 'napas-4-6' && (
            <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-brand-200 bg-[#faf9f5] p-6 text-center">
              <div
                className={`flex h-28 w-28 items-center justify-center rounded-full border-4 transition-all duration-700 ${
                  running && breathCycle < 4
                    ? 'scale-110 border-brand-400 bg-brand-200/70 text-brand-900'
                    : 'scale-95 border-brand-600 bg-brand-100 text-brand-800'
                }`}
              >
                <Sparkles className="h-8 w-8" />
              </div>
              <p className="mt-4 text-sm font-extrabold text-brand-900">
                {running ? breathPhase : 'Tekan Mulai untuk mengikuti ritme napas 4-6'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Tarik 4 detik • Hembus 6 detik</p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="btn-primary px-6 py-2.5"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Jeda Latihan' : 'Mulai Latihan'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(current.durationSec);
              }}
              className="btn-secondary"
            >
              <RotateCcw className="h-4 w-4" />
              Ulangi
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                const nextCount = completedCount + 1;
                setCompletedCount(nextCount);
                localStorage.setItem('tenangin_calm_completed', String(nextCount));
                toast.success('Sesi ditandai selesai', 'Kerja bagus sudah menjaga ketenangan dirimu hari ini.');
              }}
              className="btn-secondary"
            >
              <CheckCircle2 className="h-4 w-4 text-brand-600" />
              Tandai Selesai
            </button>
          </div>

          <div className="mt-6 border-t border-brand-100 pt-5">
            <h3 className="text-sm font-extrabold text-brand-900">Panduan Langkah Singkat</h3>
            <ol className="mt-3 space-y-2.5">
              {current.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-xs font-extrabold text-brand-800">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
