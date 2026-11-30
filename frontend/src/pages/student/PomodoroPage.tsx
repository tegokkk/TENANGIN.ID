import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing, Coffee, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

interface PomodoroSession {
  id: number;
  label: string;
  mode: 'focus' | 'short_break';
  status: 'running' | 'paused' | 'completed' | 'cancelled';
  durationSeconds: number;
  accumulatedPausedSeconds: number;
  startedAt: string;
  pausedAt: string | null;
  remainingSeconds?: number;
  serverNow?: string;
}

function playCompletionTone() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.8);
  } catch {
    // Audio playback optional if blocked by browser autoplay policy
  }
}

export function PomodoroPage() {
  const toast = useToast();
  const [active, setActive] = useState<PomodoroSession | null>(null);
  const [history, setHistory] = useState<PomodoroSession[]>([]);
  const [label, setLabel] = useState('Mengerjakan tugas sekolah');
  const [mode, setMode] = useState<'focus' | 'short_break'>('focus');
  const [displaySeconds, setDisplaySeconds] = useState(25 * 60);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store clock skew between serverNow and Date.now() + timestamp anchor
  const serverSkewMsRef = useRef(0);
  const completingRef = useRef(false);

  const computeAccurateRemaining = useCallback((s: PomodoroSession): number => {
    const startMs = new Date(s.startedAt).getTime();
    if (s.status === 'paused' && s.pausedAt) {
      const pausedMs = new Date(s.pausedAt).getTime();
      const elapsed = Math.floor((pausedMs - startMs) / 1000) - s.accumulatedPausedSeconds;
      return Math.max(0, s.durationSeconds - Math.max(0, elapsed));
    }
    if (s.status === 'running') {
      const approxServerNow = Date.now() + serverSkewMsRef.current;
      const elapsed = Math.floor((approxServerNow - startMs) / 1000) - s.accumulatedPausedSeconds;
      return Math.max(0, s.durationSeconds - Math.max(0, elapsed));
    }
    return 0;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [activeRes, histRes] = await Promise.all([
        api.get<PomodoroSession | null>('/student/pomodoro/active'),
        api.get<PomodoroSession[]>('/student/pomodoro/history'),
      ]);
      if (activeRes?.serverNow) {
        serverSkewMsRef.current = new Date(activeRes.serverNow).getTime() - Date.now();
      }
      setActive(activeRes);
      setHistory(histRes);
      if (activeRes) {
        setDisplaySeconds(activeRes.remainingSeconds ?? computeAccurateRemaining(activeRes));
      } else {
        setDisplaySeconds(mode === 'focus' ? 25 * 60 : 5 * 60);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat sesi Pomodoro');
    } finally {
      setLoading(false);
    }
  }, [computeAccurateRemaining, mode]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCompleteSession = useCallback(
    async (sessionId: number, sessionMode: 'focus' | 'short_break') => {
      if (completingRef.current) return;
      completingRef.current = true;
      try {
        await api.post(`/student/pomodoro/${sessionId}/complete`);
        playCompletionTone();
        const msg =
          sessionMode === 'focus'
            ? 'Sesi fokus 25 menit selesai! Saatnya istirahat 5 menit.'
            : 'Istirahat 5 menit selesai! Siap lanjut fokus berikutnya.';
        toast.success('Sesi Pomodoro Selesai', msg);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('MULAI Pomodoro', { body: msg });
        }
        await load();
      } catch {
        completingRef.current = false;
      }
    },
    [load, toast]
  );

  // Accurate tick based on wall-clock timestamp, resilient to background tab throttling & refresh
  useEffect(() => {
    if (!active || active.status !== 'running') return;
    completingRef.current = false;

    const syncTick = () => {
      const rem = computeAccurateRemaining(active);
      setDisplaySeconds(rem);
      if (rem <= 0) {
        void handleCompleteSession(active.id, active.mode);
      }
    };

    syncTick();
    const interval = window.setInterval(syncTick, 500);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncTick();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [active, computeAccurateRemaining, handleCompleteSession]);

  const startSession = async (chosenMode: 'focus' | 'short_break') => {
    setBusy(true);
    try {
      if ('Notification' in window && Notification.permission === 'default') {
        void Notification.requestPermission();
      }
      const created = await api.post<PomodoroSession>('/student/pomodoro/start', {
        label: label.trim() || 'Belajar Fokus',
        mode: chosenMode,
      });
      if (created.serverNow) {
        serverSkewMsRef.current = new Date(created.serverNow).getTime() - Date.now();
      }
      setMode(chosenMode);
      setActive(created);
      setDisplaySeconds(created.remainingSeconds ?? created.durationSeconds);
      toast.info('Pomodoro dimulai', chosenMode === 'focus' ? 'Fokus 25 menit dimulai.' : 'Istirahat 5 menit dimulai.');
    } catch (err) {
      toast.error('Gagal memulai timer', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setBusy(false);
    }
  };

  const pauseSession = async () => {
    if (!active) return;
    setBusy(true);
    try {
      const updated = await api.post<PomodoroSession>(`/student/pomodoro/${active.id}/pause`);
      setActive(updated);
      setDisplaySeconds(updated.remainingSeconds ?? computeAccurateRemaining(updated));
    } catch (err) {
      toast.error('Gagal menjeda', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setBusy(false);
    }
  };

  const resumeSession = async () => {
    if (!active) return;
    setBusy(true);
    try {
      const updated = await api.post<PomodoroSession>(`/student/pomodoro/${active.id}/resume`);
      if (updated.serverNow) {
        serverSkewMsRef.current = new Date(updated.serverNow).getTime() - Date.now();
      }
      setActive(updated);
      setDisplaySeconds(updated.remainingSeconds ?? computeAccurateRemaining(updated));
    } catch (err) {
      toast.error('Gagal melanjutkan', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setBusy(false);
    }
  };

  const resetSession = async () => {
    if (!active) {
      setDisplaySeconds(mode === 'focus' ? 25 * 60 : 5 * 60);
      return;
    }
    setBusy(true);
    try {
      await api.post(`/student/pomodoro/${active.id}/cancel`);
      setActive(null);
      setDisplaySeconds(mode === 'focus' ? 25 * 60 : 5 * 60);
      await load();
      toast.info('Timer direset', 'Sesi aktif telah dibatalkan.');
    } catch (err) {
      toast.error('Gagal mereset', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setBusy(false);
    }
  };

  const mins = String(Math.floor(displaySeconds / 60)).padStart(2, '0');
  const secs = String(displaySeconds % 60).padStart(2, '0');
  const totalSec = active ? active.durationSeconds : mode === 'focus' ? 1500 : 300;
  const progressPct = Math.min(100, Math.max(0, Math.round(((totalSec - displaySeconds) / totalSec) * 100)));

  return (
    <StudentLayout
      title="A — Atur (Timer Pomodoro)"
      subtitle="Fokus 25 menit dan istirahat 5 menit dengan timer persisten berbasis waktu server"
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={Boolean(active)}
                  onClick={() => {
                    setMode('focus');
                    setDisplaySeconds(25 * 60);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    (active?.mode ?? mode) === 'focus'
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Timer className="h-4 w-4" />
                  Fokus 25 Menit
                </button>
                <button
                  type="button"
                  disabled={Boolean(active)}
                  onClick={() => {
                    setMode('short_break');
                    setDisplaySeconds(5 * 60);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    (active?.mode ?? mode) === 'short_break'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Coffee className="h-4 w-4" />
                  Istirahat 5 Menit
                </button>
              </div>
              {active && <StatusBadge status={active.status === 'running' ? 'in_progress' : 'skipped'} />}
            </div>

            <div className="mt-6">
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Aktivitas Fokus</label>
              <input
                type="text"
                disabled={Boolean(active)}
                value={active ? active.label : label}
                onChange={(e) => setLabel(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-8 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {(active?.mode ?? mode) === 'focus' ? 'Sesi Fokus Belajar' : 'Istirahat Singkat'}
              </p>
              <p className="mt-3 font-mono text-6xl font-extrabold tracking-tight text-slate-900">
                {mins}:{secs}
              </p>

              <div className="mx-auto mt-5 h-2.5 max-w-sm overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-brand-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">{progressPct}% tercapai</p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {!active && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => startSession(mode)}
                    className="btn-primary px-6 py-3"
                  >
                    <Play className="h-4 w-4" />
                    Mulai Sesi
                  </button>
                )}

                {active?.status === 'running' && (
                  <button type="button" disabled={busy} onClick={pauseSession} className="btn-secondary px-5 py-3">
                    <Pause className="h-4 w-4" />
                    Jeda
                  </button>
                )}

                {active?.status === 'paused' && (
                  <button type="button" disabled={busy} onClick={resumeSession} className="btn-primary px-5 py-3">
                    <Play className="h-4 w-4" />
                    Lanjutkan
                  </button>
                )}

                {active && (
                  <button type="button" disabled={busy} onClick={resetSession} className="btn-secondary px-5 py-3">
                    <RotateCcw className="h-4 w-4" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <BellRing className="h-4 w-4 text-brand-600" />
              <span>
                Timer tetap akurat meski kamu berpindah tab atau memuat ulang halaman, dan akan memberi notifikasi saat selesai.
              </span>
            </div>
          </div>

          <div className="card-surface p-6 lg:col-span-5">
            <h3 className="text-base font-bold text-slate-900">Riwayat Sesi Pomodoro</h3>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Belum ada sesi Pomodoro yang tercatat.</p>
            ) : (
              <div className="mt-4 space-y-2.5 max-h-[460px] overflow-y-auto">
                {history.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{s.label}</p>
                      <p className="text-[11px] text-slate-500">
                        {s.mode === 'focus' ? 'Fokus 25m' : 'Istirahat 5m'} •{' '}
                        {new Date(s.startedAt).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
