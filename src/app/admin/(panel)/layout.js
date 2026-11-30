import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { logout } from '../login/actions'

export const metadata = { title: 'Panel admin', robots: { index: false } }

const MENU = [
  ['/admin', 'Dashboard'],
  ['/admin/koleksi', 'Koleksi'],
  ['/admin/kategori', 'Kategori'],
  ['/admin/halaman-penulis', 'Halaman penulis'],
  ['/admin/akun', 'Akun saya'],
]

export default async function PanelLayout({ children }) {
  const { admin } = await requireAdmin()
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-hijau-dark px-5 py-5 text-kartu md:w-60 md:shrink-0">
        <p className="font-serif text-lg font-semibold">Panel admin</p>
        <p className="mb-4 text-sm text-kartu/70">{admin.nama || admin.username}</p>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm md:flex-col md:gap-1">
          {MENU.map(([href, label]) => (
            <Link key={href} href={href} className="rounded px-2 py-1.5 hover:bg-kartu/10">{label}</Link>
          ))}
          <Link href="/" target="_blank" className="rounded px-2 py-1.5 hover:bg-kartu/10">Lihat situs</Link>
        </nav>
        <form action={logout} className="mt-4">
          <button className="rounded border border-kartu/40 px-3 py-1.5 text-sm hover:bg-kartu/10" type="submit">Keluar</button>
        </form>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-8">{children}</main>
    </div>
  )
}
