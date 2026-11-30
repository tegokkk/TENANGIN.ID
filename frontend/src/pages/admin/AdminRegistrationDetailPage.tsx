import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { api, ApiClientError } from '../../api/client';
import { ConfirmModal, Modal } from '../../components/ui/Modal';
import { ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from './AdminLayout';

interface RegistrationDetail {
  id: number;
  trackingCode: string;
  requestedRole: string;
  status: string;
  schoolName: string | null;
  gradeLevel: number | null;
  className: string | null;
  nisnOrNip: string | null;
  guardianName: string | null;
  parentalConsentAccepted: boolean;
  privacyPolicyAccepted: boolean;
  applicantNote: string | null;
  rejectionReason: string | null;
  resubmissionCount: number;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: { fullName: string; email: string } | null;
  user: {
    id: number;
    fullName: string;
    email: string;
    phone: string | null;
    status: string;
  };
}

export function AdminRegistrationDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [detail, setDetail] = useState<RegistrationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [approveConfirm, setApproveConfirm] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<RegistrationDetail>(`/admin/registrations/${id}`);
      setDetail(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memuat detail pendaftar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const handleApprove = async () => {
    setProcessing(true);
    try {
      await api.post(`/admin/registrations/${id}/approve`);
      setApproveConfirm(false);
      toast.success('Pendaftaran disetujui', 'Akun sekarang aktif dan pengguna menerima notifikasi.');
      await load();
    } catch (err) {
      toast.error('Gagal menyetujui', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    try {
      await api.post(`/admin/registrations/${id}/reject`, { rejectionReason });
      setRejectOpen(false);
      setRejectionReason('');
      toast.success('Pendaftaran ditolak', 'Alasan penolakan telah dikirim kepada pendaftar.');
      await load();
    } catch (err) {
      toast.error('Gagal menolak', err instanceof ApiClientError ? err.message : 'Coba lagi');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AdminLayout
      title="Detail Pendaftar"
      subtitle="Periksa kelengkapan identitas dan persetujuan sebelum mengaktifkan akun"
    >
      <div className="mb-4">
        <Link
          to={
            detail?.requestedRole === 'counselor'
              ? '/superadmin/persetujuan-bk'
              : '/superadmin/persetujuan-siswa'
          }
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" />
          {detail?.requestedRole === 'counselor'
            ? 'Kembali ke Persetujuan BK'
            : 'Kembali ke Persetujuan Siswa'}
        </Link>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && detail && (
        <div className="card-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <p className="font-mono text-xs font-bold text-brand-700">{detail.trackingCode}</p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900">{detail.user.fullName}</h2>
              <p className="text-sm text-slate-500">{detail.user.email} • {detail.user.phone || 'Tanpa telepon'}</p>
            </div>
            <StatusBadge status={detail.status} />
          </div>

          <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-xs text-slate-400">Peran Diajukan</span>
              <p className="mt-1 font-bold uppercase text-slate-900">{detail.requestedRole}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-xs text-slate-400">Sekolah</span>
              <p className="mt-1 font-bold text-slate-900">{detail.schoolName || '-'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-xs text-slate-400">Kelas / NISN / NIP</span>
              <p className="mt-1 font-bold text-slate-900">
                {detail.gradeLevel ? `Kelas ${detail.gradeLevel} (${detail.className}) • ` : ''}
                {detail.nisnOrNip || '-'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-xs text-slate-400">Nama Orang Tua / Wali</span>
              <p className="mt-1 font-bold text-slate-900">{detail.guardianName || '-'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-xs text-slate-400">Persetujuan Orang Tua & Privasi</span>
              <p className="mt-1 inline-flex items-center gap-1.5 font-bold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                {detail.parentalConsentAccepted && detail.privacyPolicyAccepted ? 'Terkonfirmasi' : 'Belum Lengkap'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <span className="text-xs text-slate-400">Pengajuan Ulang</span>
              <p className="mt-1 font-bold text-slate-900">{detail.resubmissionCount}x</p>
            </div>
          </div>

          {detail.applicantNote && (
            <div className="mt-4 rounded-xl border border-slate-200 p-4 text-sm text-slate-700">
              <p className="text-xs font-bold text-slate-500">Catatan Pendaftar:</p>
              <p className="mt-1">{detail.applicantNote}</p>
            </div>
          )}

          {detail.rejectionReason && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <p className="text-xs font-bold">Alasan Penolakan Sebelumnya:</p>
              <p className="mt-1">{detail.rejectionReason}</p>
            </div>
          )}

          {detail.reviewedBy && detail.reviewedAt && (
            <p className="mt-4 text-xs text-slate-500">
              Diproses oleh <strong>{detail.reviewedBy.fullName}</strong> pada{' '}
              {new Date(detail.reviewedAt).toLocaleString('id-ID')}
            </p>
          )}

          {detail.status !== 'approved' && (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <button type="button" onClick={() => setApproveConfirm(true)} className="btn-primary">
                <CheckCircle2 className="h-4 w-4" />
                Setujui Pendaftaran
              </button>
              <button type="button" onClick={() => setRejectOpen(true)} className="btn-danger">
                <XCircle className="h-4 w-4" />
                Tolak Pendaftaran
              </button>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={approveConfirm}
        onClose={() => setApproveConfirm(false)}
        onConfirm={handleApprove}
        title="Setujui Pendaftaran Ini?"
        message="Akun pengguna akan langsung diaktifkan agar dapat mengakses dashboard sesuai perannya."
        confirmLabel="Ya, Setujui"
        loading={processing}
      />

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Tolak Permintaan Pendaftaran"
        subtitle="Tuliskan alasan yang jelas agar pendaftar memahami kekurangannya dan dapat mengajukan ulang."
      >
        <form onSubmit={handleReject} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Alasan Penolakan (min. 10 karakter)</label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Contoh: Nama sekolah dan kelas belum sesuai data siswa aktif."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectOpen(false)} className="btn-secondary">Batal</button>
            <button type="submit" disabled={processing} className="btn-danger">
              {processing ? 'Menolak...' : 'Tolak Pendaftaran'}
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
