import Link from 'next/link'
import SiteHeader from '@/components/SiteHeader'
import { getProfile } from '@/lib/data'

export default async function PublikLayout({ children }) {
  const profil = await getProfile()
  const judul = profil?.site_title || 'Perpustakaan Digital'
  return (
    <>
      <SiteHeader judul={judul} />
      <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
      <footer className="mt-10 border-t border-ink/15 py-6 text-center text-sm text-ink/60">
        © {new Date().getFullYear()} {judul}.{' '}
        <Link href="/admin/login" className="underline">Masuk admin</Link>
      </footer>
    </>
  )
}
