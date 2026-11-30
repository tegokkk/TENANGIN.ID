import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandLogo } from '../ui/BrandLogo';
import { ConfirmModal } from '../ui/Modal';

export interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
  badge?: number;
}

export type PanelVariant = 'student' | 'counselor' | 'superadmin';

const PANEL_STYLES: Record<
  PanelVariant,
  {
    pageBg: string;
    sidebarBg: string;
    headerBg: string;
    brandText: string;
    brandDot: string;
    roleBadge: string;
    roleLabel: string;
    navActive: string;
    navIdle: string;
    badgeActive: string;
    badgeIdle: string;
    avatarBg: string;
    logoutBtn: string;
    divider: string;
  }
> = {
  student: {
    pageBg: 'bg-[#faf9f5]',
    sidebarBg: 'border-r border-brand-200/80 bg-white',
    headerBg: 'border-b border-brand-200/70 bg-[#faf9f5]/85',
    brandText: 'text-brand-800',
    brandDot: 'text-brand-400',
    roleBadge: 'bg-brand-200/70 text-brand-800',
    roleLabel: 'Panel Siswa',
    navActive: 'bg-brand-600 text-white shadow-sm',
    navIdle: 'text-slate-600 hover:bg-brand-50 hover:text-brand-800',
    badgeActive: 'bg-white/25 text-white',
    badgeIdle: 'bg-brand-200 text-brand-900',
    avatarBg: 'bg-brand-600 text-white',
    logoutBtn: 'text-rose-600 hover:bg-rose-50',
    divider: 'border-brand-100',
  },
  counselor: {
    pageBg: 'bg-[#f3f8f6]',
    sidebarBg: 'border-r border-mint-200 bg-[#fbfdfc]',
    headerBg: 'border-b border-mint-200/80 bg-[#f3f8f6]/90',
    brandText: 'text-brand-800',
    brandDot: 'text-mint-500',
    roleBadge: 'bg-mint-100 text-brand-800',
    roleLabel: 'Panel Guru BK',
    navActive: 'bg-brand-800 text-white shadow-sm',
    navIdle: 'text-slate-600 hover:bg-mint-100/80 hover:text-brand-900',
    badgeActive: 'bg-brand-400 text-brand-900',
    badgeIdle: 'bg-brand-800/10 text-brand-800',
    avatarBg: 'bg-brand-800 text-white',
    logoutBtn: 'text-rose-600 hover:bg-rose-50',
    divider: 'border-mint-200/70',
  },
  superadmin: {
    pageBg: 'bg-[#f4f7f5]',
    sidebarBg: 'border-r border-brand-800 bg-brand-900 text-brand-50',
    headerBg: 'border-b border-brand-200/80 bg-white/90',
    brandText: 'text-white',
    brandDot: 'text-brand-400',
    roleBadge: 'bg-brand-400/20 text-brand-200 border border-brand-400/30',
    roleLabel: 'Panel Superadmin',
    navActive: 'bg-brand-400 text-brand-900 font-bold shadow-sm',
    navIdle: 'text-brand-100/80 hover:bg-brand-800/80 hover:text-white',
    badgeActive: 'bg-brand-900 text-brand-200',
    badgeIdle: 'bg-amber-400 text-brand-900',
    avatarBg: 'bg-brand-900 text-brand-200',
    logoutBtn: 'text-rose-300 hover:bg-rose-950/60 hover:text-rose-200',
    divider: 'border-brand-800',
  },
};

export function DashboardLayout({
  title,
  subtitle,
  navItems,
  panelVariant,
  children,
}: {
  title: string;
  subtitle: string;
  navItems: NavItem[];
  panelVariant?: PanelVariant;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const resolvedVariant: PanelVariant =
    panelVariant ??
    (user?.role === 'admin' ? 'superadmin' : user?.role === 'counselor' ? 'counselor' : 'student');

  const theme = PANEL_STYLES[resolvedVariant];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.success('Berhasil keluar', 'Sesi Anda telah diakhiri dengan aman.');
      navigate('/login');
    } catch {
      toast.error('Gagal keluar', 'Silakan muat ulang halaman.');
    } finally {
      setLoggingOut(false);
      setConfirmLogout(false);
    }
  };

  const notifTarget =
    user?.role === 'admin'
      ? '/superadmin/notifications'
      : user?.role === 'counselor'
      ? '/bk/notifications'
      : '/siswa/notifications';

  const identitySubtitle =
    user?.role === 'student'
      ? `NISN: ${user.nisn || user.studentProfile?.nisn || '-'}`
      : user?.email || '-';

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <Link to="/" className="flex items-center gap-2.5 px-2 py-2">
          <BrandLogo size="sm" />
          <div className="min-w-0">
            <p className={`text-base font-extrabold tracking-tight ${theme.brandText}`}>
              TENANGIN<span className={theme.brandDot}>.ID</span>
            </p>
            <span className={`mt-0.5 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${theme.roleBadge}`}>
              {theme.roleLabel}
            </span>
          </div>
        </Link>

        <nav className="mt-5 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? theme.navActive : theme.navIdle
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex min-w-0 items-center gap-3">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold ${
                        isActive ? theme.badgeActive : theme.badgeIdle
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className={`border-t pt-4 ${theme.divider}`}>
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${theme.logoutBtn}`}
        >
          <LogOut className="h-4 w-4" />
          Keluar Akun
        </button>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen ${theme.pageBg}`}>
      {/* Desktop Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-30 hidden w-64 overflow-y-auto p-4 lg:block ${theme.sidebarBg}`}>
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className={`relative z-10 w-72 overflow-y-auto p-4 shadow-xl ${theme.sidebarBg}`}>
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 opacity-70 hover:opacity-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className={`sticky top-0 z-20 px-4 py-3.5 shadow-sm backdrop-blur-md sm:px-6 ${theme.headerBg}`}>
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu sidebar"
                className="rounded-xl border border-brand-200 bg-white/80 p-2 text-brand-900 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-base font-bold text-brand-900 sm:text-lg">{title}</h1>
                <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to={notifTarget}
                className="relative rounded-xl border border-brand-200/80 bg-white/90 p-2 text-brand-900 transition hover:bg-white"
                title="Notifikasi"
              >
                <Bell className="h-4 w-4" />
                {(user?.unreadNotifications ?? 0) > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {user?.unreadNotifications}
                  </span>
                )}
              </Link>

              <div className="flex items-center gap-2.5 rounded-xl border border-brand-200/80 bg-white/90 px-3 py-1.5">
                <div className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${theme.avatarBg}`}>
                  {user?.fullName?.slice(0, 1).toUpperCase()}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-bold text-brand-900">{user?.fullName}</p>
                  <p className="text-[11px] text-slate-500">{identitySubtitle}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
      </div>

      <ConfirmModal
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
        title="Keluar dari Akun TENANGIN.ID?"
        message="Sesi aktif Anda akan diakhiri. Semua progres yang sudah tersimpan di server tetap aman."
        confirmLabel="Ya, Keluar"
        loading={loggingOut}
      />
    </div>
  );
}
