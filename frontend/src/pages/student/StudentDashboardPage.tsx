import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BellOff,
  BookOpen,
  Brain,
  CalendarClock,
  ClipboardCheck,
  NotebookPen,
  ShieldCheck,
  Smile,
  Wind,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StudentLayout } from './StudentLayout';

const MOODS = [
  { id: 'tenang', label: 'Tenang', emoji: '🌿', reply: 'Senang mendengarnya. Kamu bisa menjaga ritme ini dengan latihan singkat atau langsung melihat rencanamu hari ini.' },
  { id: 'cukup', label: 'Cukup Baik', emoji: '🙂', reply: 'Kondisi yang stabil. Luangkan jeda istirahat di sela belajar agar energimu tetap terjaga.' },
  { id: 'lelah', label: 'Lelah', emoji: '😮‍💨', reply: 'Wajar merasa lelah setelah banyak aktivitas. Coba relaksasi otot 4 menit atau jadwalkan istirahat yang cukup.' },
  { id: 'cemas', label: 'Cemas', emoji: '😟', reply: 'Rasa cemas terhadap tugas atau ujian itu manusiawi. Yuk coba Napas 4-6 selama 3 menit atau tulis di Jurnal Pikiran.' },
  { id: 'tertekan', label: 'Tertekan', emoji: '🌧️', reply: 'Kamu tidak harus menanggung semuanya sendirian. Coba latihan menenangkan diri, dan gunakan tombol "Butuh bicara?" kapan pun kamu ingin bercerita ke Guru BK.' },
];

export function StudentDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [selectedMood, setSelectedMood] = useState<string | null>(() => localStorage.getItem('tenangin_today_mood'));
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(
    () => localStorage.getItem('tenangin_reminder_enabled') !== 'false'
  );
  const [reminderTime, setReminderTime] = useState<string>(
    () => localStorage.getItem('tenangin_reminder_time') || '19:30'
  );

  const activeMoodObj = MOODS.find((m) => m.id === selectedMood);

  const handleSelectMood = (moodId: string) => {
    setSelectedMood(moodId);
    localStorage.setItem('tenangin_today_mood', moodId);
    toast.success('Suasana hati tercatat', 'Terima kasih sudah mengenali perasaanmu hari ini.');
  };

  const toggleReminder = () => {
    const next = !reminderEnabled;
    setReminderEnabled(next);
    localStorage.setItem('tenangin_reminder_enabled', String(next));
    toast.info(
      next ? 'Pengingat diaktifkan' : 'Pengingat dimatikan',
      next
        ? `Pengingat ramah akan muncul pukul ${reminderTime}. Kamu bebas mengubahnya kapan saja.`
        : 'Tidak masalah, kamu tetap bisa berlatih kapan pun kamu siap.'
    );
  };

  return (
    <StudentLayout
      title={`Halo, ${user?.fullName || 'Siswa'}`}
      subtitle="Beranda TENANGIN.ID — Temukan Ketenangan, Kelola Tekanan"
    >
      <div className="space-y-6">
        {/* Cek Suasana Hati Hari Ini (F2) */}
        <div className="card-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                <Smile className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-brand-900">Bagaimana suasana hatimu hari ini?</h2>
                <p className="text-xs text-slate-500">
                  Cek suasana hati harian singkat — tanpa penilaian atau label negatif (F2)
                </p>
              </div>
            </div>
            <Link to="/siswa/self-check" className="text-xs font-bold text-brand-700 hover:underline">
              Isi Skrining Stres Mandiri →
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {MOODS.map((m) => {
              const active = selectedMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMood(m.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition ${
                    active
                      ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                      : 'border-brand-200 bg-[#faf9f5] text-brand-900 hover:bg-brand-100/70'
                  }`}
                >
                  <span className="text-2xl">{m.emoji}</span>
                  <span className="text-xs font-bold">{m.label}</span>
                </button>
              );
            })}
          </div>

          {activeMoodObj && (
            <div className="mt-4 rounded-2xl border border-brand-200 bg-brand-50/80 p-4 text-xs leading-relaxed text-brand-900">
              <strong>Pesan suportif untukmu:</strong> {activeMoodObj.reply}
            </div>
          )}
        </div>

        {/* Kartu Utama: Latihan 3 Menit (F4) & Pengingat Ramah (F6) */}
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card-surface flex flex-col justify-between p-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
                <Wind className="h-3.5 w-3.5" />
                Latihan 3–5 Menit (F4)
              </span>
              <h3 className="mt-3 text-lg font-extrabold text-brand-900">Butuh Jeda untuk Menenangkan Diri?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Coba Napas 4-6, Relaksasi Otot Progresif, atau Mindfulness 3 Menit. Semua latihan bersifat sukarela dan
                bisa dijeda kapan saja.
              </p>
            </div>
            <div className="mt-5">
              <Link to="/siswa/tenang" className="btn-primary">
                Mulai Latihan Tenang
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="card-surface flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-200/70 px-3 py-1 text-xs font-bold text-brand-800">
                  {reminderEnabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                  Pengingat Ramah (F6)
                </span>
                <button
                  type="button"
                  onClick={toggleReminder}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    reminderEnabled
                      ? 'bg-brand-600 text-white'
                      : 'border border-brand-200 bg-white text-slate-600'
                  }`}
                >
                  {reminderEnabled ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>
              <h3 className="mt-3 text-lg font-extrabold text-brand-900">Atur Waktu Jeda Versimu Sendiri</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Pengingat dirancang tidak menyalahkan dan dapat dimatikan kapan saja. Tidak ada hukuman bila terlewat.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <label className="text-xs font-bold text-brand-900">Jam Pengingat:</label>
              <input
                type="time"
                value={reminderTime}
                disabled={!reminderEnabled}
                onChange={(e) => {
                  setReminderTime(e.target.value);
                  localStorage.setItem('tenangin_reminder_time', e.target.value);
                }}
                className="input-field w-auto py-1.5 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Shortcut Fitur F3, F5, F7, F8 */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/siswa/catat" className="card-surface p-5 transition hover:border-brand-400">
            <Brain className="h-5 w-5 text-brand-600" />
            <h4 className="mt-3 text-sm font-extrabold text-brand-900">Jurnal Pemicu & Pikiran</h4>
            <p className="mt-1 text-xs text-slate-600">Catat situasi, pikiran, perasaan & pikiran alternatif (privat).</p>
          </Link>
          <Link to="/siswa/time-blocking" className="card-surface p-5 transition hover:border-brand-400">
            <CalendarClock className="h-5 w-5 text-brand-600" />
            <h4 className="mt-3 text-sm font-extrabold text-brand-900">Perencana Beban & Tidur</h4>
            <p className="mt-1 text-xs text-slate-600">Pecah tugas besar dan jadwalkan waktu istirahat & tidur.</p>
          </Link>
          <Link to="/siswa/reflections" className="card-surface p-5 transition hover:border-brand-400">
            <NotebookPen className="h-5 w-5 text-brand-600" />
            <h4 className="mt-3 text-sm font-extrabold text-brand-900">Refleksi Mingguan</h4>
            <p className="mt-1 text-xs text-slate-600">Apa yang membantu, hambatan, dan rencana minggu depan.</p>
          </Link>
          <Link to="/siswa/materials" className="card-surface p-5 transition hover:border-brand-400">
            <BookOpen className="h-5 w-5 text-brand-600" />
            <h4 className="mt-3 text-sm font-extrabold text-brand-900">Pustaka Psikoedukasi</h4>
            <p className="mt-1 text-xs text-slate-600">Panduan singkat tentang stres, tidur, dan cara meminta bantuan.</p>
          </Link>
        </div>

        {/* Informasi Etika & Privasi (F1) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 px-5 py-4 text-xs text-brand-900">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            <p className="leading-relaxed">
              <strong>Privasi & Batas Layanan (F1):</strong> Catatan jurnal pribadimu tidak dibaca Guru BK tanpa
              persetujuan. TENANGIN.ID bukan alat diagnosis dan bukan layanan darurat.
            </p>
          </div>
          <Link to="/siswa/self-check" className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
            <ClipboardCheck className="h-4 w-4" />
            Skrining Stres Mandiri
          </Link>
        </div>
      </div>
    </StudentLayout>
  );
}
