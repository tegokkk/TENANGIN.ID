import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckSquare,
  FileSearch,
  GraduationCap,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  UserCog,
} from 'lucide-react';
import { api } from '../../api/client';
import { DashboardLayout, type NavItem } from '../../components/layout/DashboardLayout';

interface PendingCounts {
  pendingStudentRegistrations: number;
  pendingCounselorRegistrations: number;
}

export function AdminLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const [pendingCounts, setPendingCounts] = useState<PendingCounts>({
    pendingStudentRegistrations: 0,
    pendingCounselorRegistrations: 0,
  });

  useEffect(() => {
    let active = true;
    api
      .get<PendingCounts>('/admin/stats')
      .then((res) => {
        if (active) {
          setPendingCounts({
            pendingStudentRegistrations: res.pendingStudentRegistrations ?? 0,
            pendingCounselorRegistrations: res.pendingCounselorRegistrations ?? 0,
          });
        }
      })
      .catch(() => {
        // abaikan jika sedang memuat ulang
      });
    return () => {
      active = false;
    };
  }, []);

  const adminNavItems: NavItem[] = [
    { to: '/superadmin', label: 'Dashboard Superadmin', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    {
      to: '/superadmin/persetujuan-siswa',
      label: 'Persetujuan Siswa',
      icon: <UserCheck className="h-4 w-4" />,
      badge: pendingCounts.pendingStudentRegistrations,
    },
    {
      to: '/superadmin/persetujuan-bk',
      label: 'Persetujuan BK',
      icon: <UserCog className="h-4 w-4" />,
      badge: pendingCounts.pendingCounselorRegistrations,
    },
    { to: '/superadmin/users', label: 'Manajemen Pengguna', icon: <Users className="h-4 w-4" /> },
    { to: '/superadmin/students', label: 'Data Siswa & Binaan', icon: <GraduationCap className="h-4 w-4" /> },
    { to: '/superadmin/counselors', label: 'Data Guru BK', icon: <UserCog className="h-4 w-4" /> },
    { to: '/superadmin/materials', label: 'Manajemen Materi', icon: <BookOpen className="h-4 w-4" /> },
    { to: '/superadmin/quizzes', label: 'Kuis & Pertanyaan', icon: <CheckSquare className="h-4 w-4" /> },
    { to: '/superadmin/notifications', label: 'Notifikasi', icon: <Bell className="h-4 w-4" /> },
    { to: '/superadmin/audit-logs', label: 'Audit Log', icon: <FileSearch className="h-4 w-4" /> },
    { to: '/superadmin/settings', label: 'Pengaturan Sistem', icon: <Settings className="h-4 w-4" /> },
    { to: '/superadmin/profile', label: 'Profil Superadmin', icon: <ShieldCheck className="h-4 w-4" /> },
  ];

  return (
    <DashboardLayout title={title} subtitle={subtitle} navItems={adminNavItems} panelVariant="superadmin">
      {children}
    </DashboardLayout>
  );
}
