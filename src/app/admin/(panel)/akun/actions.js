'use server'
import { revalidatePath } from 'next/cache'
import { hashPassword, requireAdmin, verifyPassword } from '@/lib/auth'
import { queryOne, run } from '@/lib/db'

async function sandiBenar(adminId, sandi) {
  if (!sandi) return false
  const row = await queryOne('SELECT password_hash FROM admins WHERE id = ?', [adminId])
  return Boolean(row && verifyPassword(sandi, row.password_hash))
}

export async function updateAkun(_prev, formData) {
  const { admin } = await requireAdmin()
  const nama = String(formData.get('nama') || '').trim()
  const username = String(formData.get('username') || '').trim().toLowerCase()
  const email = String(formData.get('email') || '').trim().toLowerCase()
  const sandi = String(formData.get('sandi') || '')

  if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
    return { error: 'Username 3 sampai 30 karakter: huruf kecil, angka, titik, garis bawah, atau strip.' }
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: 'Format email tidak valid.' }
  if (!(await sandiBenar(admin.id, sandi))) return { error: 'Sandi saat ini salah.' }

  try {
    await run('UPDATE admins SET username = ?, email = ?, nama = ? WHERE id = ?', [
      username,
      email,
      nama || null,
      admin.id,
    ])
  } catch (error) {
    if (String(error?.code).startsWith('ER_DUP')) return { error: 'Username atau email itu sudah dipakai.' }
    return { error: 'Gagal menyimpan: ' + error.message }
  }

  revalidatePath('/admin', 'layout')
  return { ok: 'Data akun berhasil diperbarui.' }
}

export async function gantiSandi(_prev, formData) {
  const { admin } = await requireAdmin()
  const lama = String(formData.get('lama') || '')
  const baru = String(formData.get('baru') || '')
  const ulang = String(formData.get('ulang') || '')

  if (baru.length < 8) return { error: 'Sandi baru minimal 8 karakter.' }
  if (baru !== ulang) return { error: 'Pengulangan sandi baru tidak sama.' }
  if (baru === lama) return { error: 'Sandi baru harus berbeda dari sandi lama.' }
  if (!(await sandiBenar(admin.id, lama))) return { error: 'Sandi saat ini salah.' }

  await run('UPDATE admins SET password_hash = ? WHERE id = ?', [hashPassword(baru), admin.id])
  return { ok: 'Sandi berhasil diganti. Gunakan sandi baru saat login berikutnya.' }
}
