'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function HapusKoleksi({ id, filePath }) {
  const router = useRouter()
  const [sibuk, setSibuk] = useState(false)

  async function hapus() {
    if (!confirm('Hapus koleksi ini beserta filenya? Tindakan ini tidak bisa dibatalkan.')) return
    setSibuk(true)
    const url = `/api/admin/collections?id=${encodeURIComponent(id)}${filePath ? `&file=${encodeURIComponent(filePath)}` : ''}`
    const res = await fetch(url, { method: 'DELETE' })
    const hasil = await res.json()
    if (!res.ok) {
      alert('Gagal menghapus: ' + (hasil.error || 'unknown'))
      setSibuk(false)
      return
    }
    router.refresh()
  }

  return (
    <button type="button" onClick={hapus} disabled={sibuk} className="btn-danger !px-3 !py-1">
      {sibuk ? 'Menghapus…' : 'Hapus'}
    </button>
  )
}
