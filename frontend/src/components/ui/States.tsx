import React from 'react';
import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Memuat data...' }: { label?: string }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-8 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
      <div className="rounded-2xl bg-slate-100 p-3 text-slate-500">
        <Inbox className="h-6 w-6" />
      </div>
      <h4 className="mt-3 text-base font-semibold text-slate-900">{title}</h4>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 p-8 text-center">
      <div className="rounded-2xl bg-rose-100 p-3 text-rose-600">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h4 className="mt-3 text-base font-semibold text-rose-900">Terjadi Kendala</h4>
      <p className="mt-1 max-w-md text-sm text-rose-700">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          <RefreshCw className="h-4 w-4" />
          Muat Ulang
        </button>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    suspended: 'bg-slate-100 text-slate-700 border-slate-300',
    done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    in_progress: 'bg-brand-50 text-brand-700 border-brand-200',
    planned: 'bg-slate-100 text-slate-700 border-slate-200',
    todo: 'bg-slate-100 text-slate-700 border-slate-200',
    skipped: 'bg-amber-50 text-amber-700 border-amber-200',
  };

  const labels: Record<string, string> = {
    pending: 'Menunggu Persetujuan',
    approved: 'Disetujui',
    rejected: 'Ditolak',
    suspended: 'Dinonaktifkan',
    done: 'Selesai',
    completed: 'Selesai',
    in_progress: 'Sedang Berjalan',
    planned: 'Terjadwal',
    todo: 'Belum Mulai',
    skipped: 'Dilewati',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

export function StageBadge({ stage }: { stage: string }) {
  const map: Record<string, string> = {
    MENGENALI: 'bg-brand-50 text-brand-700 border-brand-200',
    URAIKAN: 'bg-lime-50 text-lime-700 border-lime-200',
    LAKUKAN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ATUR: 'bg-amber-50 text-amber-700 border-amber-200',
    ISTIQOMAH: 'bg-teal-50 text-teal-700 border-teal-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        map[stage] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {stage}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="card-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">{icon}</div>
      </div>
    </div>
  );
}
