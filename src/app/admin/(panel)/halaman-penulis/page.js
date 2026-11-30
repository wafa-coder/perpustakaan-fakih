import { getProfile } from '@/lib/data'
import ProfilForm from '@/components/admin/ProfilForm'

export const metadata = { title: 'Edit halaman penulis' }

export default async function HalamanPenulis() {
  const data = await getProfile()
  const awal = data || { site_title: '', nama: '', tagline: '', ringkasan: '', foto_url: '', sections: [] }
  return (
    <div className="max-w-3xl">
      <h1 className="mb-1 text-3xl font-bold">Halaman penulis</h1>
      <p className="mb-5 text-ink/70">Ubah profil yang tampil di halaman <b>Tentang penulis</b> dan nama situs di bagian atas web.</p>
      <ProfilForm awal={awal} />
    </div>
  )
}
