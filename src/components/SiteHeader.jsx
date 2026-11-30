import Link from 'next/link'

export default function SiteHeader({ judul }) {
  return (
    <header className="border-b border-hijau-dark bg-hijau text-kartu">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4">
        <Link href="/" className="leading-tight">
          <span className="block font-serif text-lg font-semibold">{judul}</span>
          <span className="block text-xs text-kartu/70">Perpustakaan digital</span>
        </Link>
        <nav className="flex gap-5 text-sm">
          <Link href="/" className="hover:underline">Beranda</Link>
          <Link href="/koleksi" className="hover:underline">Koleksi</Link>
          <Link href="/tentang" className="hover:underline">Tentang penulis</Link>
        </nav>
      </div>
    </header>
  )
}
