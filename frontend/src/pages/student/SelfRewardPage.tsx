import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, ApiClientError } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import type { ActionPlan } from './ActionPlanPage';
import { StudentLayout } from './StudentLayout';

export function SelfRewardPage() {
  const toast = useToast();
  const [plans, setPlans] = useState<ActionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<ActionPlan[]>('/student/action-plans');
      setPlans(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat Self-Reward');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const claimReward = async (plan: ActionPlan) => {
    try {
      await api.patch(`/student/action-plans/${plan.id}`, { rewardClaimed: true });
      toast.success('Selamat! Self-Reward Diklaim', `Nikmati hadiah sehatmu: ${plan.selfReward}`);
      await load();
    } catch (err) {
      toast.error('Belum bisa diklaim', err instanceof ApiClientError ? err.message : 'Selesaikan semua langkah dulu');
    }
  };

  return (
    <StudentLayout
      title="Self-Reward"
      subtitle="Apresiasi dirimu secara sehat setelah menuntaskan langkah-langkah pada Action Plan"
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && plans.length === 0 && (
        <EmptyState
          title="Belum ada Self-Reward terdaftar"
          description="Buat Action Plan 1 minggu terlebih dahulu untuk menetapkan Self-Reward yang ingin kamu capai."
          action={<Link to="/student/action-plan" className="btn-primary">Buat Action Plan</Link>}
        />
      )}

      {!loading && !error && plans.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {plans.map((p) => {
            const total = p.tasks.length;
            const done = p.tasks.filter((t) => t.status === 'done').length;
            const ready = total > 0 && done === total;

            return (
              <div key={p.id} className="card-surface flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                      <Award className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-bold text-slate-500">
                      {done}/{total} langkah selesai
                    </span>
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-slate-900">{p.selfReward}</h2>
                  <p className="mt-1 text-xs text-slate-500">Dari Action Plan: {p.title}</p>
                </div>

                <div className="mt-5">
                  {p.rewardClaimed ? (
                    <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Self-Reward Sudah Diklaim
                    </div>
                  ) : ready ? (
                    <button type="button" onClick={() => claimReward(p)} className="btn-primary w-full">
                      <Award className="h-4 w-4" />
                      Klaim Self-Reward Sekarang
                    </button>
                  ) : (
                    <div className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-500">
                      <Lock className="h-3.5 w-3.5" />
                      Selesaikan seluruh langkah di Action Plan untuk membuka hadiah
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </StudentLayout>
  );
}
