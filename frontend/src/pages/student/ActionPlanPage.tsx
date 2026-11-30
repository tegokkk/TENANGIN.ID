import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Target, Trash2 } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ConfirmModal, Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { getLocalYmd } from '../../utils/date';
import { StudentLayout } from './StudentLayout';

interface ActionPlanTask {
  id: number;
  title: string;
  concreteStep: string;
  scheduledDate: string;
  status: 'todo' | 'in_progress' | 'done';
}

export interface ActionPlan {
  id: number;
  title: string;
  weekStartDate: string;
  weekEndDate: string;
  targetTask: string;
  strategy: string;
  firstConcreteStep: string;
  selfReward: string;
  rewardClaimed: boolean;
  reflectionNote: string | null;
  tasks: ActionPlanTask[];
}

export function ActionPlanPage() {
  const toast = useToast();
  const today = getLocalYmd();
  const nextWeek = getLocalYmd(new Date(Date.now() + 6 * 86400000));

  const [plans, setPlans] = useState<ActionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [weekStartDate, setWeekStartDate] = useState(today);
  const [weekEndDate, setWeekEndDate] = useState(nextWeek);
  const [targetTask, setTargetTask] = useState('');
  const [strategy, setStrategy] = useState('Aturan 2 Menit + Pomodoro 25/5');
  const [firstConcreteStep, setFirstConcreteStep] = useState('');
  const [selfReward, setSelfReward] = useState('');
  const [saving, setSaving] = useState(false);

  const [taskInputs, setTaskInputs] = useState<Record<number, { title: string; concreteStep: string; scheduledDate: string }>>({});
  const [deletingPlanId, setDeletingPlanId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<ActionPlan[]>('/student/action-plans');
      setPlans(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat Action Plan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/student/action-plans', {
        title,
        weekStartDate,
        weekEndDate,
        targetTask,
        strategy,
        firstConcreteStep,
        selfReward,
        tasks: [
          {
            title: 'Langkah Awal Hari 1',
            concreteStep: firstConcreteStep,
            scheduledDate: weekStartDate,
          },
        ],
      });
      setCreateOpen(false);
      setTitle('');
      setTargetTask('');
      setFirstConcreteStep('');
      setSelfReward('');
      toast.success('Action Plan dibuat', 'Target mingguan dan langkah awalmu siap dijalankan.');
      await load();
    } catch (err) {
      toast.error('Gagal membuat Action Plan', err instanceof ApiClientError ? err.message : 'Periksa input');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTask = async (planId: number) => {
    const draft = taskInputs[planId];
    if (!draft?.title?.trim() || !draft?.concreteStep?.trim()) {
      toast.warning('Lengkapi langkah tugas', 'Isi nama tugas dan langkah konkretnya.');
      return;
    }

    try {
      await api.post(`/student/action-plans/${planId}/tasks`, {
        title: draft.title,
        concreteStep: draft.concreteStep,
        scheduledDate: draft.scheduledDate || today,
      });
      setTaskInputs((prev) => ({ ...prev, [planId]: { title: '', concreteStep: '', scheduledDate: today } }));
      toast.success('Langkah ditambahkan');
      await load();
    } catch (err) {
      toast.error('Gagal menambah langkah', err instanceof ApiClientError ? err.message : 'Coba lagi');
    }
  };

  const toggleTask = async (task: ActionPlanTask) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    try {
      await api.patch(`/student/action-plan-tasks/${task.id}`, { status: nextStatus });
      await load();
    } catch {
      toast.error('Gagal memperbarui status langkah');
    }
  };

  const deletePlan = async () => {
    if (!deletingPlanId) return;
    try {
      await api.delete(`/student/action-plans/${deletingPlanId}`);
      setDeletingPlanId(null);
      toast.success('Action Plan dihapus');
      await load();
    } catch {
      toast.error('Gagal menghapus Action Plan');
    }
  };

  return (
    <StudentLayout
      title="I — Istiqomah (Action Plan 1 Minggu)"
      subtitle="Rencanakan target belajar mingguan, langkah awal konkret, jadwal, dan self-reward"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Pantau progres mingguanmu secara visual dan rayakan setiap tugas yang tuntas.
        </p>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Buat Action Plan 1 Minggu
        </button>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && plans.length === 0 && (
        <EmptyState
          title="Belum ada Action Plan mingguan"
          description="Buat rencana 1 minggu pertamamu agar tugas sekolah lebih terstruktur dan konsisten."
          action={
            <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              Buat Sekarang
            </button>
          }
        />
      )}

      {!loading && !error && plans.length > 0 && (
        <div className="space-y-6">
          {plans.map((plan) => {
            const total = plan.tasks.length;
            const done = plan.tasks.filter((t) => t.status === 'done').length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const draft = taskInputs[plan.id] || { title: '', concreteStep: '', scheduledDate: today };

            return (
              <div key={plan.id} className="card-surface p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Target className="h-5 w-5 text-brand-600" />
                      <h2 className="text-lg font-bold text-slate-900">{plan.title}</h2>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Periode: {plan.weekStartDate.slice(0, 10)} s.d. {plan.weekEndDate.slice(0, 10)} • Strategi:{' '}
                      <strong>{plan.strategy}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeletingPlanId(plan.id)}
                    aria-label="Hapus Action Plan"
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 grid gap-3 rounded-2xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-slate-400">Target Tugas</span>
                    <p className="mt-0.5 font-bold text-slate-900">{plan.targetTask}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Langkah Konkret Awal</span>
                    <p className="mt-0.5 font-bold text-slate-900">{plan.firstConcreteStep}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Self-Reward</span>
                    <p className="mt-0.5 font-bold text-emerald-700">{plan.selfReward}</p>
                  </div>
                </div>

                {/* Progress Visual */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">Progres Mingguan ({done}/{total} langkah selesai)</span>
                    <span className="text-brand-700">{pct}%</span>
                  </div>
                  <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Task list */}
                <div className="mt-5 space-y-2.5">
                  {plan.tasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTask(t)}
                        className="flex items-start gap-3 text-left"
                      >
                        {t.status === 'done' ? (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                        ) : (
                          <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
                        )}
                        <div>
                          <p
                            className={`text-sm font-bold ${
                              t.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900'
                            }`}
                          >
                            {t.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {t.concreteStep} • Jadwal: {t.scheduledDate.slice(0, 10)}
                          </p>
                        </div>
                      </button>
                      <StatusBadge status={t.status} />
                    </div>
                  ))}
                </div>

                {/* Quick Add Step */}
                <div className="mt-4 grid gap-2 rounded-2xl border border-dashed border-slate-300 p-3 sm:grid-cols-12">
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      setTaskInputs((prev) => ({ ...prev, [plan.id]: { ...draft, title: e.target.value } }))
                    }
                    placeholder="Nama langkah harian..."
                    className="input-field sm:col-span-4"
                  />
                  <input
                    type="text"
                    value={draft.concreteStep}
                    onChange={(e) =>
                      setTaskInputs((prev) => ({ ...prev, [plan.id]: { ...draft, concreteStep: e.target.value } }))
                    }
                    placeholder="Langkah konkret (misal: kerjakan 3 soal)..."
                    className="input-field sm:col-span-4"
                  />
                  <input
                    type="date"
                    value={draft.scheduledDate}
                    onChange={(e) =>
                      setTaskInputs((prev) => ({ ...prev, [plan.id]: { ...draft, scheduledDate: e.target.value } }))
                    }
                    className="input-field sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddTask(plan.id)}
                    className="btn-secondary sm:col-span-2"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat Action Plan 1 Minggu"
        subtitle="Tetapkan target yang realistis dan hadiah sehat untuk dirimu sendiri."
      >
        <form onSubmit={handleCreatePlan} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Judul Rencana Minggu Ini</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Pekan Fokus Matematika & IPA"
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Tanggal Mulai</label>
              <input
                type="date"
                required
                value={weekStartDate}
                onChange={(e) => setWeekStartDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Tanggal Selesai</label>
              <input
                type="date"
                required
                value={weekEndDate}
                onChange={(e) => setWeekEndDate(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Target Tugas Utama</label>
            <input
              type="text"
              required
              value={targetTask}
              onChange={(e) => setTargetTask(e.target.value)}
              placeholder="Contoh: Selesaikan LKS Bab 3 tepat waktu"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Strategi yang Dipilih</label>
            <input
              type="text"
              required
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Langkah Konkret Awal</label>
            <input
              type="text"
              required
              value={firstConcreteStep}
              onChange={(e) => setFirstConcreteStep(e.target.value)}
              placeholder="Contoh: Buka LKS jam 16.00 dan kerjakan 2 nomor pertama"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Self-Reward Sehat</label>
            <input
              type="text"
              required
              value={selfReward}
              onChange={(e) => setSelfReward(e.target.value)}
              placeholder="Contoh: Bersepeda sore / baca komik favorit 30 menit"
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">Batal</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Menyimpan...' : 'Simpan Action Plan'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deletingPlanId)}
        onClose={() => setDeletingPlanId(null)}
        onConfirm={deletePlan}
        title="Hapus Action Plan?"
        message="Seluruh langkah tugas di dalam rencana mingguan ini juga akan dihapus."
        confirmLabel="Hapus"
        danger
      />
    </StudentLayout>
  );
}
