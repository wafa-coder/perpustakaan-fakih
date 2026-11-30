import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCollectionBySlug, incrementView } from '@/lib/data'
import { JENIS } from '@/lib/constants'
import { nomorPanggil, previewKind, publicUrl, tanggal } from '@/lib/utils'
import ArtikelBody from '@/components/ArtikelBody'

async function ambil(slug) {
  return getCollectionBySlug(slug)
}

export async function generateMetadata({ params }) {
  const k = await ambil(params.slug)
  return { title: k?.judul || 'Koleksi tidak ditemukan', description: k?.deskripsi || undefined }
}

export default async function DetailKoleksi({ params }) {
  const k = await ambil(params.slug)
  if (!k) notFound()
  await incrementView(k.slug)

  const jenis = JENIS[k.jenis] || JENIS.lainnya
  const url = k.file_path ? publicUrl(k.file_path) : null
  const unduh = url ? `${url}?download=1` : null
  const kind = previewKind(k.file_name || k.file_path || '')

  return (
    <article className="mx-auto max-w-4xl">
      <Link href="/koleksi" className="text-sm text-hijau underline">Kembali ke koleksi</Link>

      <div className="kartu mt-4 !pb-6">
        <div className="kartu-kepala">
          <span>{nomorPanggil(k)}</span>
          <span className="rounded-sm px-1.5 py-0.5 font-sans text-[11px] font-medium text-kartu" style={{ background: jenis.warna }}>{jenis.label}</span>
        </div>
        <h1 className="text-3xl font-bold leading-tight md:text-4xl">{k.judul}</h1>
        <p className="mt-2 text-sm text-ink/60">
          {k.categories?.nama ? `${k.categories.nama}, ` : ''}{tanggal(k.created_at)}, dilihat {k.dilihat + 1}x
        </p>
        {k.deskripsi && <p className="mt-4 leading-relaxed text-ink/80">{k.deskripsi}</p>}
        {unduh && (
          <a href={url} download={k.file_name || true} className="btn-primary mt-5 self-start">Unduh {k.file_name || 'file'}</a>
        )}
      </div>

      {k.isi_artikel && (
        <div className="mt-8"><ArtikelBody teks={k.isi_artikel} /></div>
      )}

      {url && kind === 'pdf' && (
        <iframe src={url} title={k.judul} className="mt-8 h-[80vh] w-full rounded border border-ink/20 bg-white" />
      )}
      {url && kind === 'office' && (
        <iframe
          src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`}
          title={k.judul}
          className="mt-8 h-[80vh] w-full rounded border border-ink/20 bg-white"
        />
      )}
      {url && kind === 'image' && <img src={url} alt={k.judul} className="mt-8 w-full rounded border border-ink/20" />}
      {url && !kind && <p className="panel mt-8 text-sm text-ink/70">Jenis file ini tidak bisa dipreview. Silakan unduh untuk membukanya.</p>}
    </article>
  )
}
