import { requireAdmin } from '@/lib/auth'
import { tanggal } from '@/lib/utils'
import AkunForms from './AkunForms'

export const metadata = { title: 'Akun saya' }

export default async function Akun() {
  const { admin } = await requireAdmin()
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Akun saya</h1>

      <section className="panel">
        <h2 className="mb-3 text-xl font-semibold">Profil</h2>
        <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
          <dt className="text-ink/60">Nama</dt><dd>{admin.nama || '-'}</dd>
          <dt className="text-ink/60">Username</dt><dd>{admin.username}</dd>
          <dt className="text-ink/60">Email</dt><dd>{admin.email}</dd>
          <dt className="text-ink/60">Terdaftar</dt><dd>{tanggal(admin.created_at)}</dd>
        </dl>
      </section>

      <AkunForms awal={{ nama: admin.nama || '', username: admin.username, email: admin.email }} />
    </div>
  )
}
