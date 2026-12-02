import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useRouter } from '../lib/router';

interface SiteHeaderProps {
  siteTitle: string;
}

const NAV_ITEMS = [
  { href: '/', label: 'Beranda' },
  { href: '/koleksi', label: 'Katalog' },
  { href: '/daftar-baca', label: 'Daftar Baca' },
  { href: '/tentang', label: 'Tentang Penulis' },
];

export default function SiteHeader({ siteTitle }: SiteHeaderProps) {
  const { pathname } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="glass-nav sticky top-0 z-30">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-5 py-4 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          href="/"
          className="font-serif text-lg font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 transition-colors hover:text-emerald"
        >
          {siteTitle}
        </Link>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-emerald font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] rounded-full bg-emerald"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/admin"
            className="glass-btn-primary hidden sm:inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-all"
          >
            Ruang Pengelola
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="glass-chip inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink md:hidden"
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          className="glass-surface-strong border-t border-white/70 px-5 py-4 md:hidden"
          aria-label="Navigasi seluler"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3 py-2.5 text-sm font-medium ${
                    active ? 'bg-emerald-tint text-emerald font-semibold' : 'text-ink hover:bg-white/60'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="glass-btn-primary mt-2 inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              Ruang Pengelola
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
