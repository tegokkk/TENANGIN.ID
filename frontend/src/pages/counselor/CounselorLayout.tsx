import React from 'react';
import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  NotebookText,
  Settings,
  Users,
} from 'lucide-react';
import { DashboardLayout, type NavItem } from '../../components/layout/DashboardLayout';

const counselorNavItems: NavItem[] = [
  { to: '/bk', label: 'Dashboard Guru BK', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/bk/students', label: 'Siswa Binaan', icon: <Users className="h-4 w-4" /> },
  { to: '/bk/notes', label: 'Catatan Konseling', icon: <NotebookText className="h-4 w-4" /> },
  { to: '/bk/notifications', label: 'Notifikasi', icon: <Bell className="h-4 w-4" /> },
  { to: '/bk/profile', label: 'Profil & Akun', icon: <Settings className="h-4 w-4" /> },
];

export function CounselorLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <DashboardLayout title={title} subtitle={subtitle} navItems={counselorNavItems} panelVariant="counselor">
      {children}
    </DashboardLayout>
  );
}

export const CounselorIconPlaceholder = ClipboardList;
