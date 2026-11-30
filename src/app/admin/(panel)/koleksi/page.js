import Link from 'next/link'
import { getCollections } from '@/lib/data'
import { JENIS } from '@/lib/constants'
import { tanggal } from '@/lib/utils'
import HapusKoleksi from '@/components/admin/HapusKoleksi'

export const metadata = { title: 'Kelola koleksi' }

export default async function KelolaKoleksi() {
  const data = await getCollections()
  return (
    <div className="max-w-6xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Koleksi</h1>
        <Link href="/admin/koleksi/baru" className="btn-primary">Tambah koleksi</Link>
      </div>
      {data?.length ? (
        <div className="panel overflow-x-auto !p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-ink/15 bg-hijau-light/60">
              <tr>
                <th className="px-4 py-3 font-semibold">Judul</th>
                <th className="px-4 py-3 font-semibold">Jenis</th>
                <th className="px-4 py-3 font-semibold">Kategori</th>
                <th className="px-4 py-3 font-semibold">Dilihat</th>
                <th className="px-4 py-3 font-semibold">Dibuat</th>
                <th className="px-4 py-3 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {data.map((k) => (
                <tr key={k.id}>
                  <td className="max-w-xs px-4 py-3"><Link href={`/koleksi/${k.slug}`} target="_blank" className="hover:underline">{k.judul}</Link></td>
                  <td className="px-4 py-3">{JENIS[k.jenis]?.label}</td>
                  <td className="px-4 py-3">{k.categories?.nama || '-'}</td>
                  <td className="px-4 py-3">{k.dilihat}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{tanggal(k.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Link href={`/admin/koleksi/${k.id}/edit`} className="btn-outline !px-3 !py-1">Edit</Link>
                      <HapusKoleksi id={k.id} filePath={k.file_path} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="panel text-ink/70">Belum ada koleksi. Klik <b>Tambah koleksi</b> untuk mengunggah artikel, PPT, atau PDF pertama.</p>
      )}
    </div>
  )
}
