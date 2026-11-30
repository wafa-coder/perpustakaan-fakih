import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/api-auth';
import { run } from '@/lib/db';
import { saveUpload } from '@/lib/storage';

export const runtime = 'nodejs';

export async function POST(request) {
  const guard = await requireApiAdmin(request);
  if (guard.error) return guard.error;
  const form = await request.formData();
  const foto = form.get('foto');
  const siteTitle = String(form.get('site_title') || '').trim();
  const nama = String(form.get('nama') || '').trim();
  if (!siteTitle || !nama) return NextResponse.json({ error: 'Nama situs dan nama penulis wajib diisi.' }, { status: 400 });

  let fotoUrl = String(form.get('foto_url') || '');
  try {
    let sections = [];
    try { sections = JSON.parse(String(form.get('sections') || '[]')); } catch { sections = []; }
    if (foto && foto.size > 0) {
      const name = await saveUpload(foto, 'profil');
      fotoUrl = `/api/uploads/profil/${name}`;
    }
    await run(
      `INSERT INTO author_profile (id, site_title, nama, tagline, foto_url, ringkasan, sections)
       VALUES (1, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE site_title = VALUES(site_title), nama = VALUES(nama),
         tagline = VALUES(tagline), foto_url = VALUES(foto_url), ringkasan = VALUES(ringkasan), sections = VALUES(sections)`,
      [
        siteTitle,
        nama,
        String(form.get('tagline') || '').trim(),
        fotoUrl,
        String(form.get('ringkasan') || '').trim(),
        JSON.stringify(sections),
      ],
    );
    return NextResponse.json({ ok: true, foto_url: fotoUrl });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Gagal menyimpan.' }, { status: 500 });
  }
}
