import './globals.css'
import { getProfile } from '@/lib/data'

export const dynamic = 'force-dynamic'

export async function generateMetadata() {
  let judul = 'Perpustakaan Digital'
  try {
    const profil = await getProfile()
    if (profil?.site_title) judul = profil.site_title
  } catch {}
  return {
    title: { default: judul, template: `%s | ${judul}` },
    description: `Perpustakaan digital ${judul}: artikel, presentasi, dan karya tulis.`,
  }
}

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
