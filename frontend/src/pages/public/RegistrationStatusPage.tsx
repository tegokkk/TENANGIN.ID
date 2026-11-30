import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { PublicLayout } from './PublicLayout';

interface StatusResult {
  trackingCode: string;
  fullName: string;
  email: string;
  requestedRole: string;
  accountStatus: string;
  decisionStatus: string;
  rejectionReason: string | null;
  resubmissionCount: number;
  canReapply: boolean;
  createdAt: string;
  reviewedAt: string | null;
}

export function RegistrationStatusPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusData, setStatusData] = useState<StatusResult | null>(null);

  const [reapplyOpen, setReapplyOpen] = useState(false);
  const [reapplyPassword, setReapplyPassword] = useState('');
  const [reapplyNote, setReapplyNote] = useState('');
  const [reapplying, setReapplying] = useState(false);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.post<StatusResult>('/auth/status-check', {
        email,
        trackingCode: trackingCode.trim().toUpperCase(),
      });
      setStatusData(data);
    } catch (err) {
      setStatusData(null);
      toast.error('Tidak ditemukan', err instanceof ApiClientError ? err.message : 'Gagal memeriksa status');
    } finally {
      setLoading(false);
    }
  };

  const handleReapply = async (e: React.FormEvent) => {
    e.preventDefault();
    setReapplying(true);
    try {
      const res = await api.post<{ message: string; status: string }>('/auth/reapply', {
        email,
        password: reapplyPassword,
        applicantNote: reapplyNote,
      });
      toast.success('Pengajuan ulang terkirim', res.message);
      setReapplyOpen(false);
      setReapplyPassword('');
      const refreshed = await api.post<StatusResult>('/auth/status-check', {
        email,
        trackingCode: trackingCode.trim().toUpperCase(),
      });
      setStatusData(refreshed);
    } catch (err) {
      toast.error('Gagal mengajukan ulang', err instanceof ApiClientError ? err.message : 'Coba kembali');
    } finally {
      setReapplying(false);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="card-surface p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Search className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">Cek Status Pendaftaran</h1>
              <p className="text-xs text-slate-500">Masukkan email dan kode pendaftaran Anda</p>
            </div>
          </div>

          <form onSubmit={handleCheck} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Email Pendaftar</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Kode Pendaftaran</label>
              <input
                type="text"
                required
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="Contoh: MULAI-A1B2C3D4"
                className="input-field font-mono uppercase"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Memeriksa...' : 'Periksa Status'}
            </button>
          </form>

          {statusData && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{statusData.fullName}</p>
                  <p className="text-xs text-slate-500">
                    Kode: <span className="font-mono font-semibold">{statusData.trackingCode}</span>
                  </p>
                </div>
                <StatusBadge status={statusData.accountStatus} />
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600">
                <p>Peran diajukan: <strong className="uppercase">{statusData.requestedRole}</strong></p>
                <p>Tanggal daftar: {new Date(statusData.createdAt).toLocaleString('id-ID')}</p>
                {statusData.reviewedAt && (
                  <p>Tanggal ditinjau: {new Date(statusData.reviewedAt).toLocaleString('id-ID')}</p>
                )}
              </div>

              {statusData.accountStatus === 'approved' && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <div className="flex items-center gap-2 font-bold">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>Akun Anda telah aktif!</span>
                  </div>
                  <Link to="/login" className="btn-primary mt-3 w-full">
                    Masuk Sekarang
                  </Link>
                </div>
              )}

              {statusData.accountStatus === 'rejected' && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
                  <p className="font-bold">Alasan Penolakan dari Administrator:</p>
                  <p className="mt-1 leading-relaxed">{statusData.rejectionReason || 'Data perlu dilengkapi ulang.'}</p>
                  {statusData.canReapply && (
                    <button
                      type="button"
                      onClick={() => setReapplyOpen(true)}
                      className="btn-secondary mt-3 w-full"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Ajukan Pendaftaran Ulang
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <Modal
        open={reapplyOpen}
        onClose={() => setReapplyOpen(false)}
        title="Ajukan Pendaftaran Ulang"
        subtitle="Verifikasi kata sandi akun Anda untuk mengajukan peninjauan ulang oleh Administrator."
      >
        <form onSubmit={handleReapply} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Kata Sandi Akun</label>
            <input
              type="password"
              required
              value={reapplyPassword}
              onChange={(e) => setReapplyPassword(e.target.value)}
              placeholder="Masukkan kata sandi saat mendaftar"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Catatan Perbaikan untuk Admin</label>
            <textarea
              rows={3}
              required
              value={reapplyNote}
              onChange={(e) => setReapplyNote(e.target.value)}
              placeholder="Jelaskan perbaikan data yang Anda ajukan"
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReapplyOpen(false)} className="btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={reapplying} className="btn-primary">
              {reapplying ? 'Mengirim...' : 'Kirim Pengajuan Ulang'}
            </button>
          </div>
        </form>
      </Modal>
    </PublicLayout>
  );
}
