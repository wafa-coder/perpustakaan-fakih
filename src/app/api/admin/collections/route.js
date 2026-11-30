import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/api-auth';
import { run } from '@/lib/db';
import { saveUpload, removeUpload } from '@/lib/storage';
import { slugify } from '@/lib/utils';

export const runtime = 'nodejs';

function fields(form) {
  return {
    judul: String(form.get('judul') || '').trim(),
    deskripsi: String(form.get('deskripsi') || '').trim() || null,
    jenis: String(form.get('jenis') || 'artikel'),
    categoryId: String(form.get('category_id') || '') || null,
    isi: String(form.get('isi_artikel') || '').trim() || null,
    file: form.get('file'),
    hapusFile: form.get('hapus_file') === 'true',
  };
}

export async function POST(request) {
  const guard = await requireApiAdmin(request);
  if (guard.error) return guard.error;
  const form = await request.formData();
  const data = fields(form);
  if (!data.judul) return NextResponse.json({ error: 'Judul wajib diisi.' }, { status: 400 });
  if ((!data.isi && (!data.file || data.file.size === 0)) || (data.file && data.file.size === 0)) {
    return NextResponse.json({ error: 'Isi artikel atau file wajib diisi.' }, { status: 400 });
  }

  let path = null;
  let fileName = null;
  try {
    if (data.file && data.file.size > 0) {
      path = await saveUpload(data.file, 'koleksi');
      fileName = data.file.name;
    }
    await run(
      `INSERT INTO collections (id, judul, slug, deskripsi, jenis, isi_artikel, file_path, file_name, category_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        data.judul,
        `${slugify(data.judul)}-${crypto.randomBytes(3).toString('hex')}`,
        data.deskripsi,
        data.jenis,
        data.isi,
        path,
        fileName,
        data.categoryId,
      ],
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (path) await removeUpload(path, 'koleksi');
    return NextResponse.json({ error: error.message || 'Gagal menyimpan.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  const guard = await requireApiAdmin(request);
  if (guard.error) return guard.error;
  const form = await request.formData();
  const data = fields(form);
  const id = String(form.get('id') || '');
  if (!id || !data.judul) return NextResponse.json({ error: 'id dan judul wajib diisi.' }, { status: 400 });

  let path = null;
  let fileName = null;
  try {
    if (data.file && data.file.size > 0) {
      path = await saveUpload(data.file, 'koleksi');
      fileName = data.file.name;
    }
    const old = form.get('file_path_lama') ? String(form.get('file_path_lama')) : null;
    const hapus = data.hapusFile || Boolean(path);
    await run(
      `UPDATE collections SET judul = ?, deskripsi = ?, jenis = ?, isi_artikel = ?,
       file_path = ?, file_name = ?, category_id = ? WHERE id = ?`,
      [
        data.judul,
        data.deskripsi,
        data.jenis,
        data.isi,
        hapus ? path : old,
        hapus ? fileName : (form.get('file_name_lama') ? String(form.get('file_name_lama')) : null),
        data.categoryId,
        id,
      ],
    );
    if (hapus && old) await removeUpload(old, 'koleksi');
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (path) await removeUpload(path, 'koleksi');
    return NextResponse.json({ error: error.message || 'Gagal menyimpan.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const guard = await requireApiAdmin(request);
  if (guard.error) return guard.error;
  const params = new URL(request.url).searchParams;
  const id = params.get('id');
  if (!id) return NextResponse.json({ error: 'id wajib diisi.' }, { status: 400 });
  await run('DELETE FROM collections WHERE id = ?', [id]);
  const file = params.get('file');
  if (file) await removeUpload(file, 'koleksi');
  return NextResponse.json({ ok: true });
}
