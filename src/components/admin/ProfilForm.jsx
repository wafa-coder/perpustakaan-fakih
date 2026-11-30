'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'


export default function ProfilForm({ awal }) {
  const router = useRouter()
  const [f, setF] = useState({
    site_title: awal.site_title || '',
    nama: awal.nama || '',
    tagline: awal.tagline || '',
    ringkasan: awal.ringkasan || '',
    foto_url: awal.foto_url || '',
  })
  const [sections, setSections] = useState(
    (awal.sections || []).map((s) => ({ judul: s.judul, bernomor: !!s.bernomor, teks: (s.items || []).join('\n') }))
  )
  const [fotoBaru, setFotoBaru] = useState(null)
  const [pesan, setPesan] = useState(null)
  const [sibuk, setSibuk] = useState(false)

  const ubah = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const ubahSection = (i, patch) => setSections(sections.map((s, j) => (j === i ? { ...s, ...patch } : s)))
  const hapusSection = (i) => {
    if (confirm(`Hapus bagian "${sections[i].judul || 'tanpa judul'}"?`)) setSections(sections.filter((_, j) => j !== i))
  }
  const pindah = (i, arah) => {
    const j = i + arah
    if (j < 0 || j >= sections.length) return
    const baru = [...sections]
    ;[baru[i], baru[j]] = [baru[j], baru[i]]
    setSections(baru)
  }

  async function simpan(e) {
    e.preventDefault()
    setPesan(null)
    if (!f.site_title.trim() || !f.nama.trim()) return setPesan({ error: 'Nama situs dan nama penulis wajib diisi.' })
    if (fotoBaru && fotoBaru.size > 5 * 1024 * 1024) return setPesan({ error: 'Ukuran foto maksimal 5 MB.' })

    setSibuk(true)
    try {
      const data = new FormData()
      data.set('site_title', f.site_title.trim())
      data.set('nama', f.nama.trim())
      data.set('tagline', f.tagline.trim())
      data.set('ringkasan', f.ringkasan.trim())
      data.set('foto_url', f.foto_url)
      data.set('sections', JSON.stringify(
        sections
          .filter((s) => s.judul.trim())
          .map((s) => ({ judul: s.judul.trim(), bernomor: s.bernomor, items: s.teks.split('\n').map((x) => x.trim()).filter(Boolean) }))
      ))
      if (fotoBaru) data.set('foto', fotoBaru)

      const res = await fetch('/api/admin/profile', { method: 'POST', body: data })
      const hasil = await res.json()
      if (!res.ok) throw new Error(hasil.error || 'Gagal menyimpan.')

      setF({ ...f, foto_url: hasil.foto_url || f.foto_url })
      setFotoBaru(null)
      setPesan({ ok: 'Halaman penulis berhasil disimpan.' })
      router.refresh()
    } catch (err) {
      setPesan({ error: err.message || 'Gagal menyimpan.' })
    }
    setSibuk(false)
  }

  const fotoTampil = fotoBaru ? URL.createObjectURL(fotoBaru) : f.foto_url

  return (
    <form onSubmit={simpan} className="space-y-6">
      <section className="panel space-y-4">
        <h2 className="text-xl font-semibold">Identitas</h2>
        <div>
          <label htmlFor="site_title" className="label">Nama situs (tampil di bagian atas dan judul tab)</label>
          <input id="site_title" className="input" value={f.site_title} onChange={ubah('site_title')} />
        </div>
        <div>
          <label htmlFor="nama" className="label">Nama lengkap penulis beserta gelar</label>
          <input id="nama" className="input" value={f.nama} onChange={ubah('nama')} />
        </div>
        <div>
          <label htmlFor="tagline" className="label">Kalimat singkat di bawah nama</label>
          <input id="tagline" className="input" value={f.tagline} onChange={ubah('tagline')} />
        </div>
        <div>
          <label htmlFor="ringkasan" className="label">Ringkasan profil</label>
          <textarea id="ringkasan" rows={5} className="input" value={f.ringkasan} onChange={ubah('ringkasan')} />
        </div>
        <div>
          <label htmlFor="foto" className="label">Foto penulis</label>
          {fotoTampil && <img src={fotoTampil} alt="Foto penulis saat ini" className="mb-3 h-40 w-32 rounded object-cover" />}
          <input id="foto" type="file" accept="image/*" onChange={(e) => setFotoBaru(e.target.files?.[0] || null)} className="block w-full text-sm file:mr-3 file:rounded file:border-0 file:bg-hijau file:px-4 file:py-2 file:text-sm file:text-kartu" />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Bagian profil</h2>
        <p className="text-sm text-ink/70">Tiap bagian berisi judul dan daftar butir. Tulis satu butir per baris.</p>
        {sections.map((s, i) => (
          <div key={i} className="panel space-y-3">
            <div className="flex gap-2">
              <input className="input font-semibold" value={s.judul} onChange={(e) => ubahSection(i, { judul: e.target.value })} placeholder="Judul bagian" aria-label={`Judul bagian ${i + 1}`} />
              <button type="button" className="btn-outline !px-3" onClick={() => pindah(i, -1)} disabled={i === 0} aria-label="Naikkan bagian">Naik</button>
              <button type="button" className="btn-outline !px-3" onClick={() => pindah(i, 1)} disabled={i === sections.length - 1} aria-label="Turunkan bagian">Turun</button>
            </div>
            <textarea rows={Math.min(14, Math.max(4, s.teks.split('\n').length + 1))} className="input" value={s.teks} onChange={(e) => ubahSection(i, { teks: e.target.value })} aria-label={`Butir bagian ${i + 1}`} />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={s.bernomor} onChange={(e) => ubahSection(i, { bernomor: e.target.checked })} />
                Tampilkan dengan nomor urut
              </label>
              <button type="button" className="btn-danger !px-3 !py-1" onClick={() => hapusSection(i)}>Hapus bagian</button>
            </div>
          </div>
        ))}
        <button type="button" className="btn-outline" onClick={() => setSections([...sections, { judul: '', bernomor: false, teks: '' }])}>Tambah bagian</button>
      </section>

      {pesan?.error && <p role="alert" className="rounded bg-anggur/10 px-3 py-2 text-sm text-anggur">{pesan.error}</p>}
      {pesan?.ok && <p role="status" className="rounded bg-hijau-light px-3 py-2 text-sm text-hijau">{pesan.ok}</p>}

      <button type="submit" disabled={sibuk} className="btn-primary">{sibuk ? 'Menyimpan…' : 'Simpan halaman penulis'}</button>
    </form>
  )
}
