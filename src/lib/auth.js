import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { queryOne, run } from './db';

export const SESSION_COOKIE = 'fa_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 16) throw new Error('SESSION_SECRET belum diisi di .env.local');
  return value;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [salt, expected] = stored.split(':');
  if (!salt || !expected || !/^[0-9a-f]+$/i.test(expected)) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(expected, 'hex');
  return derived.length === original.length && crypto.timingSafeEqual(derived, original);
}

function hashToken(token) {
  return crypto.createHmac('sha256', secret()).update(token).digest('hex');
}

export async function createSession(adminId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_TTL_MS);
  await run(
    'INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES (?, ?, ?)',
    [hashToken(token), adminId, expires],
  );
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires,
  });
  return token;
}

export async function getSession() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await queryOne(
    `SELECT a.id, a.username, a.email, a.nama, a.created_at, s.token_hash, s.expires_at
     FROM sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = ?`,
    [hashToken(token)],
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await run('DELETE FROM sessions WHERE token_hash = ?', [row.token_hash]);
    return null;
  }
  return { id: row.id, username: row.username, email: row.email, nama: row.nama, created_at: row.created_at };
}

export async function getAdmin() {
  return getSession();
}

export async function requireAdmin() {
  const admin = await getSession();
  if (!admin) redirect('/admin/login');
  return { admin };
}

export async function destroySession() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token) await run('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
  cookies().delete(SESSION_COOKIE);
}
