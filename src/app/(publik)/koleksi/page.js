import Link from 'next/link'
import { countCollections, getCategories, getCollections } from '@/lib/data'
import { JENIS, JENIS_LIST } from '@/lib/constants'
import KoleksiCard from '@/components/KoleksiCard'

export const metadata = { title: 'Koleksi' }
const PER_HALAMAN = 12

export default async function Koleksi({ searchParams }) {
  const q = (searchParams.q || '').trim().replace(/[,()%*]/g, ' ').trim()
  const jenis = JENIS[searchParams.jenis] ? searchParams.jenis : ''
  const kat = searchParams.kategori || ''
  const halaman = Math.max(1, parseInt(searchParams.halaman || '1', 10) || 1)

  const kategori = await getCategories()
  const katObj = kategori.find((k) => k.slug === kat)

  const filter = {
    search: q,
    jenis,
    categoryId: katObj?.id,
    limit: PER_HALAMAN,
    offset: (halaman - 1) * PER_HALAMAN,
  }
  const [data, count] = await Promise.all([
    getCollections(filter),
    countCollections(filter),
  ])

  const totalHalaman = Math.max(1, Math.ceil((count || 0) / PER_HALAMAN))
  const linkHalaman = (n) => {
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    if (jenis) p.set('jenis', jenis)
    if (katObj) p.set('kategori', katObj.slug)
    p.set('halaman', String(n))
    return `/koleksi?${p.toString()}`
  }

  return (
    <div>
      <h1 className="mb-5 text-3xl font-bold">Koleksi</h1>

      <form className="panel mb-8 grid gap-3 md:grid-cols-[2fr_1fr_1fr_auto]">
        <input name="q" defaultValue={q} className="input" placeholder="Cari judul atau deskripsi" aria-label="Kata kunci" />
        <select name="kategori" defaultValue={katObj?.slug || ''} className="input" aria-label="Kategori">
          <option value="">Semua kategori</option>
          {kategori?.map((k) => <option key={k.id} value={k.slug}>{k.nama}</option>)}
        </select>
        <select name="jenis" defaultValue={jenis} className="input" aria-label="Jenis koleksi">
          <option value="">Semua jenis</option>
          {JENIS_LIST.map(([key, j]) => <option key={key} value={key}>{j.label}</option>)}
        </select>
        <button className="btn-primary" type="submit">Terapkan</button>
      </form>

      <p className="mb-4 text-sm text-ink/70">{count || 0} koleksi ditemukan</p>

      {data?.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((k) => <KoleksiCard key={k.id} k={k} />)}
        </div>
      ) : (
        <p className="panel text-ink/70">
          Tidak ada koleksi yang cocok. Coba kata kunci lain atau <Link href="/koleksi" className="underline">hapus filter</Link>.
        </p>
      )}

      {totalHalaman > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-3 text-sm" aria-label="Halaman">
          {halaman > 1 && <Link href={linkHalaman(halaman - 1)} className="btn-outline">Sebelumnya</Link>}
          <span>Halaman {halaman} dari {totalHalaman}</span>
          {halaman < totalHalaman && <Link href={linkHalaman(halaman + 1)} className="btn-outline">Berikutnya</Link>}
        </nav>
      )}
    </div>
  )
}
