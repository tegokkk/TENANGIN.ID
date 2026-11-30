import React, { useState } from 'react';
import { AlertTriangle, HeartHandshake, Send, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function HelpButtonModal() {
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState('Tekanan tugas atau ujian');
  const [message, setMessage] = useState('');
  const [preferredTime, setPreferredTime] = useState('Jam istirahat sekolah');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const existing = JSON.parse(localStorage.getItem('tenangin_help_requests') || '[]');
      const newReq = {
        id: Date.now(),
        studentName: user?.fullName || 'Siswa',
        nisn: user?.nisn || user?.studentProfile?.nisn || '-',
        topic,
        message: message.trim() || 'Saya ingin berdiskusi singkat dengan Guru BK.',
        preferredTime,
        createdAt: new Date().toISOString(),
        status: 'pending',
      };
      localStorage.setItem('tenangin_help_requests', JSON.stringify([newReq, ...existing]));
      toast.success(
        'Permintaan terkirim ke Guru BK',
        'Terima kasih sudah berani bercerita. Guru BK akan menindaklanjuti secara aman dan rahasia.'
      );
      setMessage('');
      setOpen(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-brand-800 px-4 py-3 text-xs font-extrabold text-white shadow-lg transition hover:bg-brand-700 lg:bottom-6 lg:right-6"
      >
        <HeartHandshake className="h-4 w-4 text-brand-300" />
        Butuh bicara?
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-brand-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-brand-900">Butuh Bicara dengan Guru BK?</h2>
                  <p className="text-xs text-slate-500">Permintaan sukarela & dijaga kerahasiaannya</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p>
                  <strong>Penting:</strong> TENANGIN.ID <strong>bukan layanan darurat</strong> dan bukan pengganti
                  konseling klinis. Jika kamu sedang dalam kondisi darurat atau merasa tidak aman, segera hubungi Guru
                  BK secara langsung, orang tua/wali, atau layanan darurat setempat (119 / 112).
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-brand-900">Topik yang ingin dibicarakan</label>
                <select value={topic} onChange={(e) => setTopic(e.target.value)} className="input-field">
                  <option value="Tekanan tugas atau ujian">Tekanan tugas atau ujian</option>
                  <option value="Kesulitan mengelola emosi / cemas">Kesulitan mengelola emosi / cemas</option>
                  <option value="Kelelahan belajar & sulit tidur">Kelelahan belajar & sulit tidur</option>
                  <option value="Ingin diskusi pribadi dengan Guru BK">Ingin diskusi pribadi dengan Guru BK</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-brand-900">Waktu yang nyaman untuk ditemui</label>
                <input
                  type="text"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  placeholder="Contoh: Jam istirahat ke-2 atau pulang sekolah"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-brand-900">Catatan singkat (opsional)</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tulis seperlunya saja — catatan jurnal pribadimu tidak ikut dibagikan."
                  className="input-field"
                />
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" />
                <span>Permintaan hanya dikirim atas tindakan sukarela kamu.</span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="btn-secondary">
                  Nanti Saja
                </button>
                <button type="submit" disabled={sending} className="btn-primary">
                  <Send className="h-4 w-4" />
                  {sending ? 'Mengirim...' : 'Kirim Permintaan ke Guru BK'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
