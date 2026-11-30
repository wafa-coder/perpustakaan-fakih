'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { JENIS_LIST } from '@/lib/constants'
import { fileExt, jenisDariExt } from '@/lib/utils'

const MAKS_MB = 50

export default function KoleksiForm({ kategori, awal = null }) {
  const router = useRouter()
  const [judul, setJudul] = useState(awal?.judul || '')
  const [deskripsi, setDeskripsi] = useState(awal?.deskripsi || '')
  const [jenis, setJenis] = useState(awal?.jenis || 'artikel')
  const [kategoriId, setKategoriId] = useState(awal?.category_id || '')
  const [isi, setIsi] = useState(awal?.isi_artikel || '')
  const [fileBaru, setFileBaru] = useState(null)
  const [hapusFile, setHapusFile] = useState(false)
  const [error, setError] = useState('')
  const [sibuk, setSibuk] = useState(false)

  function pilihFile(e) {
    const f = e.target.files?.[0] || null
    setFileBaru(f)
    if (f) {
      const j = jenisDariExt(fileExt(f.name))
      if (j) setJenis(j)
    }
  }

  async function simpan(e) {
    e.preventDefault()
    setError('')

    if (!judul.trim()) return setError('Judul wajib diisi.')
    if (fileBaru && fileBaru.size > MAKS_MB * 1024 * 1024) return setError(`Ukuran file maksimal ${MAKS_MB} MB.`)

    const adaFileLama = awal?.file_path && !hapusFile
    if (!fileBaru && !adaFileLama && !isi.trim()) return setError('Isi artikel atau unggah file terlebih dahulu.')

    setSibuk(true)

    try {
      const data = new FormData()
      if (awal) data.set('id', awal.id)
      data.set('judul', judul.trim())
      data.set('deskripsi', deskripsi.trim())
      data.set('jenis', jenis)
      data.set('category_id', kategoriId)
      data.set('isi_artikel', isi.trim())
      data.set('hapus_file', hapusFile ? 'true' : 'false')
      if (awal?.file_path) data.set('file_path_lama', awal.file_path)
      if (awal?.file_name) data.set('file_name_lama', awal.file_name)
      if (fileBaru) data.set('file', fileBaru)

      const res = await fetch('/api/admin/collections', {
        method: awal ? 'PATCH' : 'POST',
        body: data,
      })
      const hasil = await res.json()
      if (!res.ok) throw new Error(hasil.error || 'Gagal menyimpan koleksi.')

      router.push('/admin/koleksi')
      router.refresh()
    } catch (err) {
      setError(err.message || 'Gagal menyimpan koleksi.')
      setSibuk(false)
    }
  }

  return (
    <form onSubmit={simpan} className="panel space-y-5">
      <div>
        <label htmlFor="judul" className="label">Judul</label>
        <input id="judul" className="input" value={judul} onChange={(e) => setJudul(e.target.value)} required />
      </div>
      <div>
        <label htmlFor="deskripsi" className="label">Deskripsi singkat</label>
        <textarea id="deskripsi" rows={3} className="input" value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="jenis" className="label">Jenis</label>
          <select id="jenis" className="input" value={jenis} onChange={(e) => setJenis(e.target.value)}>
            {JENIS_LIST.map(([key, j]) => <option key={key} value={key}>{j.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="kategori" className="label">Kategori</label>
          <select id="kategori" className="input" value={kategoriId} onChange={(e) => setKategoriId(e.target.value)}>
            <option value="">Tanpa kategori</option>
            {kategori.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="file" className="label">File (PPT, PDF, Word, dan lainnya, maksimal {MAKS_MB} MB)</label>
        {awal?.file_path && !hapusFile && !fileBaru && (
          <p className="mb-2 text-sm">
            File saat ini: <b>{awal.file_name || awal.file_path}</b>{' '}
            <button type="button" className="text-anggur underline" onClick={() => setHapusFile(true)}>Hapus file</button>
          </p>
        )}
        {hapusFile && <p className="mb-2 text-sm text-anggur">File akan dihapus saat disimpan. <button type="button" className="underline" onClick={() => setHapusFile(false)}>Batalkan</button></p>}
        <input id="file" type="file" onChange={pilihFile} className="block w-full text-sm file:mr-3 file:rounded file:border-0 file:bg-hijau file:px-4 file:py-2 file:text-sm file:text-kartu" />
        {awal?.file_path && fileBaru && <p className="mt-1 text-xs text-ink/60">File lama akan diganti dengan file ini.</p>}
      </div>

      <div>
        <label htmlFor="isi" className="label">Isi artikel (opsional jika sudah mengunggah file)</label>
        <textarea id="isi" rows={12} className="input font-serif text-base leading-7" value={isi} onChange={(e) => setIsi(e.target.value)} />
        <p className="mt-1 text-xs text-ink/60">Pisahkan paragraf dengan satu baris kosong. Awali baris dengan ## untuk membuat subjudul.</p>
      </div>

      {error && <p role="alert" className="rounded bg-anggur/10 px-3 py-2 text-sm text-anggur">{error}</p>}

      <div className="flex gap-3">
        <button type="submit" disabled={sibuk} className="btn-primary">{sibuk ? 'Menyimpan…' : awal ? 'Simpan perubahan' : 'Simpan koleksi'}</button>
        <button type="button" className="btn-outline" onClick={() => router.push('/admin/koleksi')} disabled={sibuk}>Batal</button>
      </div>
    </form>
  )
}
