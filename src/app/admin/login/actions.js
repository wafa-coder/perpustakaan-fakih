'use server'
import { redirect } from 'next/navigation'
import { destroySession, createSession, verifyPassword } from '@/lib/auth'
import { queryOne } from '@/lib/db'

const SALAH = 'Username/email atau sandi salah.'

export async function login(_prev, formData) {
  const identitas = String(formData.get('identitas') || '').trim().toLowerCase()
  const sandi = String(formData.get('sandi') || '')
  if (!identitas || !sandi) return { error: 'Isi username/email dan sandi.' }

  const admin = await queryOne(
    'SELECT id, email, username, password_hash FROM admins WHERE email = ? OR username = ?',
    [identitas, identitas],
  )
  if (!admin || !verifyPassword(sandi, admin.password_hash)) return { error: SALAH }

  await createSession(admin.id)
  redirect('/admin')
}

export async function logout() {
  await destroySession()
  redirect('/admin/login')
}
