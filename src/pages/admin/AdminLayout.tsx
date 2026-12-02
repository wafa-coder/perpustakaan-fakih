import { ExternalLink, LogOut } from 'lucide-react';
import React from 'react';
import AmbientBackdrop from '../../components/AmbientBackdrop';
import { logoutAdmin } from '../../lib/api';
import { Link, useRouter } from '../../lib/router';
import type { AdminUser } from '../../types';

interface AdminLayoutProps {
  admin: AdminUser;
  onLogout: () => void;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/koleksi', label: 'Koleksi' },
  { href: '/admin/kategori', label: 'Kategori' },
  { href: '/admin/halaman-penulis', label: 'Halaman Penulis' },
  { href: '/admin/akun', label: 'Akun Saya' },
];

export default function AdminLayout({ admin, onLogout, children }: AdminLayoutProps) {
  const { pathname, navigate } = useRouter();

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    await logoutAdmin().catch(() => {});
    onLogout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="relative min-h-screen text-ink md:flex">
      <AmbientBackdrop />
      <aside className="flex flex-col justify-between border-b border-white/25 bg-emerald/84 px-5 py-6 text-white backdrop-blur-2xl md:w-64 md:shrink-0 md:border-r md:border-b-0">
        <div>
          <p className="font-serif text-lg font-medium tracking-tight">Ruang Pengelola</p>
          <p className="mt-1 text-xs text-ivory/75">{admin.nama || admin.username}</p>

          <nav className="mt-6 flex flex-wrap gap-1.5 md:flex-col" aria-label="Menu pengelola">
            {ADMIN_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                    active
                      ? 'bg-white/18 font-semibold text-white shadow-sm'
                      : 'text-ivory/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/"
              className="mt-2 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ivory/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <span>Lihat Situs</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </nav>
        </div>

        <div className="mt-6 border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/8 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Keluar Sesi
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-6 md:p-10">{children}</main>
    </div>
  );
}
