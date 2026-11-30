import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/api-auth';
import { queryOne, run } from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(request) {
  const guard = await requireApiAdmin(request);
  if (guard.error) return guard.error;
  const { nama, slug } = await request.json();
  if (!String(nama || '').trim()) return NextResponse.json({ error: 'Nama wajib diisi.' }, { status: 400 });
  try {
    const result = await run('INSERT INTO categories (id, nama, slug) VALUES (?, ?, ?)', [
      crypto.randomUUID(),
      String(nama).trim(),
      String(slug || nama).trim(),
    ]);
    return NextResponse.json({ ok: true, id: String(result.insertId || '') });
  } catch (error) {
    const duplicate = String(error?.code || '').startsWith('ER_DUP');
    return NextResponse.json({ error: duplicate ? 'Kategori dengan nama itu sudah ada.' : error.message }, { status: duplicate ? 409 : 500 });
  }
}

export async function PATCH(request) {
  const guard = await requireApiAdmin(request);
  if (guard.error) return guard.error;
  const { id, nama } = await request.json();
  const row = await queryOne('SELECT id FROM categories WHERE id = ?', [id]);
  if (!row) return NextResponse.json({ error: 'Kategori tidak ditemukan.' }, { status: 404 });
  await run('UPDATE categories SET nama = ? WHERE id = ?', [String(nama || '').trim(), id]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request) {
  const guard = await requireApiAdmin(request);
  if (guard.error) return guard.error;
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id wajib diisi.' }, { status: 400 });
  await run('DELETE FROM categories WHERE id = ?', [id]);
  return NextResponse.json({ ok: true });
}
