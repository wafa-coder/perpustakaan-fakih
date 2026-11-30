import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { getStats } from '@/lib/data'
import { JENIS, JENIS_LIST } from '@/lib/constants'
import { tanggal } from '@/lib/utils'

export default async function Dashboard() {
  const { admin } = await requireAdmin()
  const { dilihat: totalDilihat, kategori: jmlKategori, semua } = await getStats()
  const daftar = semua
  const terpopuler = [...daftar].sort((a, b) => b.dilihat - a.dilihat).slice(0, 5).filter((k) => k.dilihat > 0)

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Selamat datang, {admin.nama || admin.username}</h1>
        <p className="mt-1 text-ink/70">Ringkasan isi perpustakaan.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel"><p className="text-3xl font-semibold">{daftar.length}</p><p className="text-sm text-ink/70">Total koleksi</p></div>
        <div className="panel"><p className="text-3xl font-semibold">{jmlKategori || 0}</p><p className="text-sm text-ink/70">Kategori</p></div>
        <div className="panel"><p className="text-3xl font-semibold">{totalDilihat}</p><p className="text-sm text-ink/70">Total dilihat</p></div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/admin/koleksi/baru" className="btn-primary">Tambah koleksi</Link>
        <Link href="/admin/halaman-penulis" className="btn-outline">Edit halaman penulis</Link>
        <Link href="/admin/akun" className="btn-outline">Keamanan akun</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel">
          <h2 className="mb-3 text-lg font-semibold">Jumlah per jenis</h2>
          <ul className="space-y-1.5 text-sm">
            {JENIS_LIST.map(([key, j]) => (
              <li key={key} className="flex justify-between">
                <span>{j.label}</span>
                <span className="font-medium">{daftar.filter((k) => k.jenis === key).length}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2 className="mb-3 text-lg font-semibold">Paling sering dilihat</h2>
          {terpopuler.length ? (
            <ul className="space-y-1.5 text-sm">
              {terpopuler.map((k) => (
                <li key={k.id} className="flex justify-between gap-3">
                  <Link href={`/admin/koleksi/${k.id}/edit`} className="truncate hover:underline">{k.judul}</Link>
                  <span className="shrink-0 font-medium">{k.dilihat}x</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink/70">Belum ada yang dilihat pengunjung.</p>}
        </section>
      </div>

      <section className="panel">
        <h2 className="mb-3 text-lg font-semibold">Koleksi terbaru</h2>
        {daftar.length ? (
          <ul className="divide-y divide-ink/10 text-sm">
            {daftar.slice(0, 5).map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-3 py-2">
                <span className="truncate">{k.judul}</span>
                <span className="shrink-0 text-ink/60">{JENIS[k.jenis]?.label}, {tanggal(k.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-ink/70">Belum ada koleksi. Mulai dengan menambahkan koleksi pertama.</p>}
      </section>
    </div>
  )
}
