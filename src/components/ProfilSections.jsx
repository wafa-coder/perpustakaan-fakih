// Menampilkan bagian-bagian profil penulis (pendidikan, pengalaman, karya, dst).
export default function ProfilSections({ sections = [] }) {
  return (
    <div className="space-y-6">
      {sections.map((s, i) => {
        const Daftar = s.bernomor ? 'ol' : 'ul'
        return (
          <section key={i} className="panel">
            <h2 className="mb-3 border-b border-anggur/40 pb-2 text-xl font-semibold">{s.judul}</h2>
            <Daftar className={`space-y-1.5 pl-5 text-[15px] leading-relaxed ${s.bernomor ? 'list-decimal' : 'list-disc'}`}>
              {(s.items || []).map((it, j) => (
                <li key={j}>{it}</li>
              ))}
            </Daftar>
          </section>
        )
      })}
    </div>
  )
}
