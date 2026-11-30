import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BookOpen,
  Brain,
  CalendarClock,
  ClipboardCheck,
  History,
  LayoutDashboard,
  NotebookPen,
  Settings,
  Target,
  Wind,
} from 'lucide-react';
import { DashboardLayout, type NavItem } from '../../components/layout/DashboardLayout';
import { HelpButtonModal } from '../../components/student/HelpButtonModal';

const studentNavItems: NavItem[] = [
  { to: '/siswa', label: 'Beranda', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/siswa/tenang', label: 'Tenang (Latihan 3–5m)', icon: <Wind className="h-4 w-4" /> },
  { to: '/siswa/catat', label: 'Catat (Jurnal Pikiran)', icon: <Brain className="h-4 w-4" /> },
  { to: '/siswa/reflections', label: 'Refleksi Mingguan', icon: <NotebookPen className="h-4 w-4" /> },
  { to: '/siswa/self-check', label: 'Skrining Stres Mandiri', icon: <ClipboardCheck className="h-4 w-4" /> },
  { to: '/siswa/time-blocking', label: 'Perencana Beban & Tidur', icon: <CalendarClock className="h-4 w-4" /> },
  { to: '/siswa/action-plan', label: 'Prioritas Tugas Kecil', icon: <Target className="h-4 w-4" /> },
  { to: '/siswa/materials', label: 'Pustaka Psikoedukasi', icon: <BookOpen className="h-4 w-4" /> },
  { to: '/siswa/history', label: 'Riwayat Latihan', icon: <History className="h-4 w-4" /> },
  { to: '/siswa/profile', label: 'Pengingat & Profil', icon: <Settings className="h-4 w-4" /> },
];

const mobileBottomNav = [
  { to: '/siswa', label: 'Beranda', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/siswa/tenang', label: 'Tenang', icon: <Wind className="h-4 w-4" /> },
  { to: '/siswa/catat', label: 'Catat', icon: <Brain className="h-4 w-4" /> },
  { to: '/siswa/reflections', label: 'Refleksi', icon: <NotebookPen className="h-4 w-4" /> },
];

export function StudentLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <DashboardLayout title={title} subtitle={subtitle} navItems={studentNavItems} panelVariant="student">
      <div className="pb-16 lg:pb-4">{children}</div>

      {/* Tombol 'Butuh bicara?' selalu terlihat di setiap layar (F9) */}
      <HelpButtonModal />

      {/* Navigasi Bawah Mobile: Beranda, Tenang, Catat, Refleksi (Gambar 3 Proposal) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-brand-200 bg-white/95 px-2 py-1.5 backdrop-blur-md lg:hidden">
        {mobileBottomNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                isActive ? 'bg-brand-100 text-brand-800' : 'text-slate-500'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </DashboardLayout>
  );
}
