import Link from 'next/link'
import { countCollections, getCategories, getCollections, getProfile } from '@/lib/data'
import KoleksiCard from '@/components/KoleksiCard'

export default async function Beranda() {
  const [profil, kategori, terbaru, count] = await Promise.all([
    getProfile(),
    getCategories(),
    getCollections({ limit: 6 }),
    countCollections(),
  ])

  return (
    <div className="space-y-12">
      <section className="rounded-lg bg-hijau px-6 py-12 text-kartu md:px-12">
        <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-5xl">{profil?.nama || 'Perpustakaan Digital'}</h1>
        <p className="mt-3 max-w-xl text-kartu/80">{profil?.tagline || 'Artikel, presentasi, dan karya tulis dalam satu perpustakaan.'}</p>

        <form action="/koleksi" className="kartu mt-8 max-w-xl !pb-4 text-ink">
          <div className="kartu-kepala !mb-2 !border-b-0 !pb-0"><span>Cari di katalog</span><span>{count ?? 0} koleksi</span></div>
          <div className="flex gap-2">
            <input name="q" className="input" placeholder="Ketik judul atau kata kunci" aria-label="Kata kunci pencarian" />
            <button className="btn-primary" type="submit">Cari</button>
          </div>
        </form>
      </section>

      {kategori?.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl font-semibold">Jelajahi menurut kategori</h2>
          <div className="flex flex-wrap gap-2">
            {kategori.map((k) => (
              <Link key={k.id} href={`/koleksi?kategori=${k.slug}`} className="rounded-full border border-hijau/40 px-4 py-1.5 text-sm text-hijau hover:bg-hijau-light">
                {k.nama}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-2xl font-semibold">Koleksi terbaru</h2>
          <Link href="/koleksi" className="text-sm text-hijau underline">Lihat semua koleksi</Link>
        </div>
        {terbaru?.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {terbaru.map((k) => <KoleksiCard key={k.id} k={k} />)}
          </div>
        ) : (
          <p className="panel text-ink/70">Belum ada koleksi. Admin bisa menambahkannya lewat panel admin.</p>
        )}
      </section>

      {profil && (
        <section className="panel flex flex-col gap-6 md:flex-row md:items-center">
          {profil.foto_url && <img src={profil.foto_url} alt={profil.nama} className="h-44 w-36 rounded object-cover" />}
          <div>
            <h2 className="mb-2 text-2xl font-semibold">Tentang penulis</h2>
            <p className="max-w-2xl leading-relaxed text-ink/80">{profil.ringkasan}</p>
            <Link href="/tentang" className="btn-outline mt-4">Baca profil lengkap</Link>
          </div>
        </section>
      )}
    </div>
  )
}
