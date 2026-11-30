import { getCategories } from '@/lib/data'
import KategoriManager from '@/components/admin/KategoriManager'

export const metadata = { title: 'Kelola kategori' }

export default async function Kategori() {
  const data = await getCategories()
  return (
    <div className="max-w-2xl">
      <h1 className="mb-5 text-3xl font-bold">Kategori</h1>
      <KategoriManager daftar={data || []} />
    </div>
  )
}
