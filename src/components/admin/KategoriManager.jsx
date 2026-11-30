'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { slugify } from '@/lib/utils'

export default function KategoriManager({ daftar }) {
  const router = useRouter()
  const [nama, setNama] = useState('')
  const [edit, setEdit] = useState(null)
  const [pesan, setPesan] = useState('')

  async function tambah(e) {
    e.preventDefault()
    setPesan('')
    if (!nama.trim()) return
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nama: nama.trim(), slug: slugify(nama) }),
    })
    const hasil = await res.json()
    if (!res.ok) return setPesan(hasil.error || 'Gagal menambah kategori.')
    setNama('')
    router.refresh()
  }

  async function simpanEdit() {
    setPesan('')
    if (!edit.nama.trim()) return
    const res = await fetch('/api/admin/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: edit.id, nama: edit.nama.trim() }),
    })
    const hasil = await res.json()
    if (!res.ok) return setPesan(hasil.error || 'Gagal menyimpan kategori.')
    setEdit(null)
    router.refresh()
  }

  async function hapus(k) {
    if (!confirm(`Hapus kategori "${k.nama}"? Koleksi di dalamnya tidak ikut terhapus, hanya menjadi tanpa kategori.`)) return
    const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(k.id)}`, { method: 'DELETE' })
    const hasil = await res.json()
    if (!res.ok) return setPesan(hasil.error || 'Gagal menghapus kategori.')
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <form onSubmit={tambah} className="panel flex gap-3">
        <label htmlFor="nama-kategori" className="sr-only">Nama kategori baru</label>
        <input id="nama-kategori" className="input" placeholder="Nama kategori baru" value={nama} onChange={(e) => setNama(e.target.value)} />
        <button className="btn-primary shrink-0" type="submit">Tambah kategori</button>
      </form>

      {pesan && <p role="alert" className="rounded bg-anggur/10 px-3 py-2 text-sm text-anggur">{pesan}</p>}

      <div className="panel !p-0">
        {daftar.length ? (
          <ul className="divide-y divide-ink/10">
            {daftar.map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-3 px-4 py-3">
                {edit?.id === k.id ? (
                  <>
                    <input className="input" value={edit.nama} onChange={(e) => setEdit({ ...edit, nama: e.target.value })} aria-label="Nama kategori" />
                    <div className="flex shrink-0 gap-2">
                      <button type="button" className="btn-primary !px-3 !py-1" onClick={simpanEdit}>Simpan</button>
                      <button type="button" className="btn-outline !px-3 !py-1" onClick={() => setEdit(null)}>Batal</button>
                    </div>
                  </>
                ) : (
                  <>
                    <span>{k.nama}</span>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" className="btn-outline !px-3 !py-1" onClick={() => setEdit({ id: k.id, nama: k.nama })}>Ubah nama</button>
                      <button type="button" className="btn-danger !px-3 !py-1" onClick={() => hapus(k)}>Hapus</button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="p-4 text-sm text-ink/70">Belum ada kategori. Tambahkan yang pertama di atas.</p>}
      </div>
    </div>
  )
}
