import { notFound } from 'next/navigation'
import { getCategories, getCollectionById } from '@/lib/data'
import KoleksiForm from '@/components/admin/KoleksiForm'

export const metadata = { title: 'Edit koleksi' }

export default async function Edit({ params }) {
  const [k, kategori] = await Promise.all([
    getCollectionById(params.id),
    getCategories(),
  ])
  if (!k) notFound()
  return (
    <div className="max-w-3xl">
      <h1 className="mb-5 text-3xl font-bold">Edit koleksi</h1>
      <KoleksiForm kategori={kategori || []} awal={k} />
    </div>
  )
}
