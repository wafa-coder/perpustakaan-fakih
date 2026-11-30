import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.join(process.cwd(), 'public', 'uploads');
const MAX_SIZE = 50 * 1024 * 1024;

function safeName(original) {
  const ext = path.extname(original || '').toLowerCase();
  const allowed = new Set(['.pdf', '.ppt', '.pptx', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.webp']);
  return allowed.has(ext) ? ext : '';
}

export function publicUrl(filePath, bucket = 'koleksi') {
  if (!filePath) return null;
  if (/^https?:\/\//i.test(filePath)) return filePath;
  if (filePath.startsWith('/api/uploads/')) return filePath;
  return `/api/uploads/${bucket}/${path.basename(filePath)}`;
}

export async function saveUpload(file, bucket = 'koleksi') {
  if (!file || typeof file.arrayBuffer !== 'function') throw new Error('Berkas tidak ditemukan.');
  if (file.size > MAX_SIZE) throw new Error('Ukuran berkas melebihi 50 MB.');
  const ext = safeName(file.name);
  if (!ext) throw new Error('Jenis berkas tidak didukung.');
  const name = `${crypto.randomUUID()}${ext}`;
  const dir = path.join(ROOT, bucket);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return name;
}

export async function removeUpload(filePath, bucket = 'koleksi') {
  if (!filePath) return;
  const name = path.basename(filePath);
  if (!name || name === '.' || name === '..') return;
  await fs.unlink(path.join(ROOT, bucket, name)).catch(() => {});
}
