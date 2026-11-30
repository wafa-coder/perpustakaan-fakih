import Link from 'next/link'
import { JENIS } from '@/lib/constants'
import { nomorPanggil, tanggal } from '@/lib/utils'

// Setiap koleksi tampil sebagai kartu katalog perpustakaan.
export default function KoleksiCard({ k }) {
  const jenis = JENIS[k.jenis] || JENIS.lainnya
  return (
    <Link href={`/koleksi/${k.slug}`} className="kartu group h-full transition-shadow hover:shadow-md">
      <div className="kartu-kepala">
        <span>{nomorPanggil(k)}</span>
        <span className="rounded-sm px-1.5 py-0.5 font-sans text-[11px] font-medium text-kartu" style={{ background: jenis.warna }}>
          {jenis.label}
        </span>
      </div>
      <h3 className="mb-2 text-lg font-semibold leading-snug group-hover:underline">{k.judul}</h3>
      {k.deskripsi && <p className="mb-3 line-clamp-3 text-sm leading-relaxed text-ink/75">{k.deskripsi}</p>}
      <p className="mt-auto text-xs text-ink/60">
        {k.categories?.nama ? `${k.categories.nama}, ` : ''}
        {tanggal(k.created_at)}
        {k.dilihat > 0 ? `, dilihat ${k.dilihat}x` : ''}
      </p>
    </Link>
  )
}
