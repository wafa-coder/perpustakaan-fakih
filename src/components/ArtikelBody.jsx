// Menampilkan isi artikel: paragraf dipisah baris kosong, baris berawalan "## " jadi subjudul.
export default function ArtikelBody({ teks }) {
  if (!teks) return null
  const blok = teks.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)
  return (
    <div className="space-y-5 font-serif text-lg leading-8">
      {blok.map((b, i) =>
        b.startsWith('## ') ? (
          <h2 key={i} className="pt-4 text-2xl font-semibold">{b.slice(3)}</h2>
        ) : (
          <p key={i} className="whitespace-pre-line">{b}</p>
        )
      )}
    </div>
  )
}
