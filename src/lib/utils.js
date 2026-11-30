import { JENIS } from './constants'

export function slugify(teks = '') {
  return (
    teks
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 80) || 'koleksi'
  )
}

export function fileExt(nama = '') {
  const i = nama.lastIndexOf('.')
  return i >= 0 ? nama.slice(i + 1).toLowerCase() : ''
}

// Menentukan cara menampilkan preview berdasarkan ekstensi file.
export function previewKind(nama = '') {
  const e = fileExt(nama)
  if (e === 'pdf') return 'pdf'
  if (['ppt', 'pptx', 'doc', 'docx', 'xls', 'xlsx'].includes(e)) return 'office'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(e)) return 'image'
  return null
}

export function jenisDariExt(e) {
  if (['ppt', 'pptx'].includes(e)) return 'ppt'
  if (e === 'pdf') return 'pdf'
  if (['doc', 'docx', 'xls', 'xlsx', 'txt'].includes(e)) return 'dokumen'
  return null
}

export function tanggal(d) {
  if (!d) return ''
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(d))
}

// Nomor panggil ala katalog perpustakaan, contoh: ART.2026.A3F9
export function nomorPanggil(k) {
  const awalan = JENIS[k.jenis]?.awalan || 'LNY'
  const tahun = new Date(k.created_at).getFullYear()
  const kode = String(k.id).replace(/-/g, '').slice(-4).toUpperCase()
  return `${awalan}.${tahun}.${kode}`
}

export function publicUrl(path, bucket = 'koleksi') {
  if (!path) return null
  if (/^https?:\/\//i.test(path) || path.startsWith('/api/uploads/')) return path
  return `/api/uploads/${bucket}/${path.split('/').pop()}`
}
