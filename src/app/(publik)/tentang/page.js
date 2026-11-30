import { getProfile } from '@/lib/data'
import ProfilSections from '@/components/ProfilSections'

export const metadata = { title: 'Tentang penulis' }

export default async function Tentang() {
  const p = await getProfile()
  if (!p) return <p className="panel">Profil penulis belum diisi.</p>

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="panel">
          {p.foto_url && <img src={p.foto_url} alt={p.nama} className="mb-4 w-full rounded object-cover" />}
          <h1 className="text-2xl font-bold leading-snug">{p.nama}</h1>
          {p.tagline && <p className="mt-2 text-sm text-ink/70">{p.tagline}</p>}
        </div>
      </aside>
      <div>
        {p.ringkasan && <p className="mb-6 font-serif text-lg leading-8">{p.ringkasan}</p>}
        <ProfilSections sections={p.sections} />
      </div>
    </div>
  )
}
