import { Link } from '../lib/router';

interface SiteFooterProps {
  siteTitle: string;
}

export default function SiteFooter({ siteTitle }: SiteFooterProps) {
  return (
    <footer className="mt-20 border-t border-white/85 bg-white/42 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 text-sm text-ink-muted md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <p className="font-serif text-base font-semibold text-ink">{siteTitle}</p>
          <p className="mt-1 text-xs text-ink-subtle">
            © {new Date().getFullYear()} Perpustakaan Digital · Wonosobo, Jawa Tengah
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
          <Link href="/" className="hover:text-ink transition-colors">
            Beranda
          </Link>
          <Link href="/koleksi" className="hover:text-ink transition-colors">
            Katalog
          </Link>
          <Link href="/daftar-baca" className="hover:text-ink transition-colors">
            Daftar Baca & Catatan
          </Link>
          <Link href="/tentang" className="hover:text-ink transition-colors">
            Tentang Penulis
          </Link>
          <Link href="/admin/login" className="text-emerald hover:underline">
            Masuk Pengelola
          </Link>
        </div>
      </div>
    </footer>
  );
}
