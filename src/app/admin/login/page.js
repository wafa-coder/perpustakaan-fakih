import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdmin } from '@/lib/auth'
import LoginForm from './LoginForm'

export const metadata = { title: 'Masuk admin', robots: { index: false } }

export default async function LoginPage() {
  if (await getAdmin()) redirect('/admin')
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="kartu w-full max-w-sm !pb-6">
        <div className="kartu-kepala"><span>Ruang pengelola</span></div>
        <h1 className="mb-1 text-2xl font-bold">Masuk admin</h1>
        <p className="mb-5 text-sm text-ink/70">Halaman ini khusus pengelola perpustakaan.</p>
        <LoginForm />
        <Link href="/" className="mt-5 text-center text-sm text-hijau underline">Kembali ke perpustakaan</Link>
      </div>
    </div>
  )
}
