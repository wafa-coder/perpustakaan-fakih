import { getCategories } from '@/lib/data'
import KoleksiForm from '@/components/admin/KoleksiForm'

export const metadata = { title: 'Tambah koleksi' }

export default async function Baru() {
  const kategori = await getCategories()
  return (
    <div className="max-w-3xl">
      <h1 className="mb-5 text-3xl font-bold">Tambah koleksi</h1>
      <KoleksiForm kategori={kategori || []} />
    </div>
  )
}
