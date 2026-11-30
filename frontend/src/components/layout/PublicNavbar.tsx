import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, LogIn, UserPlus, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../ui/BrandLogo';

const publicLinks = [
  { to: '/', label: 'Beranda' },
  { to: '/tentang-mulai', label: 'Tentang TENANGIN.ID' },
  { to: '/panduan-penggunaan', label: 'Panduan' },
  { to: '/pengenalan-prokrastinasi', label: 'Stres & Emosi' },
  { to: '/status-pendaftaran', label: 'Cek Status' },
];

export function PublicNavbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const dashboardHref =
    user?.role === 'admin'
      ? '/superadmin'
      : user?.role === 'counselor'
      ? '/bk'
      : '/siswa';

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <nav className="mx-auto max-w-7xl rounded-2xl border border-brand-200/70 bg-[#faf9f5]/85 px-4 py-3 shadow-sm backdrop-blur-md">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 text-brand-900">
            <BrandLogo size="md" />
            <div>
              <span className="text-base font-extrabold tracking-tight text-brand-800">
                TENANGIN<span className="text-brand-400">.ID</span>
              </span>
              <span className="hidden text-xs font-medium text-brand-700/80 sm:block">
                Temukan Ketenangan, Kelola Tekanan
              </span>
            </div>
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {publicLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-brand-50/80 hover:text-brand-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="hidden items-center gap-2.5 lg:flex">
            {user ? (
              <Link to={dashboardHref} className="btn-primary">
                <LayoutDashboard className="h-4 w-4" />
                Dashboard Saya
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary bg-white/80">
                  <LogIn className="h-4 w-4" />
                  Masuk
                </Link>
                <Link to="/register" className="btn-primary">
                  <UserPlus className="h-4 w-4" />
                  Daftar
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigasi"
            className="rounded-xl border border-white/50 bg-white/60 p-2 text-slate-800 lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-3 lg:hidden">
            {publicLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    isActive ? 'bg-brand-600 text-white' : 'text-slate-800 hover:bg-white/70'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="flex flex-col gap-2 pt-2">
              {user ? (
                <Link to={dashboardHref} onClick={() => setOpen(false)} className="btn-primary w-full">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard Saya
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="btn-secondary w-full bg-white/80">
                    <LogIn className="h-4 w-4" />
                    Masuk
                  </Link>
                  <Link to="/register" onClick={() => setOpen(false)} className="btn-primary w-full">
                    <UserPlus className="h-4 w-4" />
                    Daftar Akun
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
