import bcrypt from 'bcryptjs';

export const SESSION_COOKIE_NAME = 'fa.sid';
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export function normalizeIdentifier(value: string): string {
  return String(value || '').trim().toLowerCase();
}

export function validateUsername(username: string): string | null {
  const clean = normalizeIdentifier(username);
  if (!/^[a-z0-9_.-]{3,30}$/.test(clean)) {
    return 'Username harus 3–30 karakter (huruf kecil, angka, titik, garis bawah, atau strip).';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  const clean = normalizeIdentifier(email);
  if (!/^\S+@\S+\.\S+$/.test(clean)) {
    return 'Format alamat email tidak valid.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Sandi minimal 8 karakter.';
  }
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!password || !hash || typeof hash !== 'string') return false;
  return bcrypt.compare(password, hash);
}
