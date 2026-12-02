import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config({ path: '.env.local' });

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3307),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
});

const SOURCE_DIR = '/home/wafa/Unduhan/foto ASN Kemenag Wnsbo';
const UPLOAD_DIR = path.resolve(process.cwd(), 'public/uploads/koleksi');
const profile = JSON.parse(
  await fs.readFile(path.resolve(process.cwd(), 'server/data/author-profile.json'), 'utf8'),
);

const photoNames = [
  'M FAKIH KHUSNI.jpg',
  'NUR KHOLIS.jpg',
  'SLAMET SUBAGYO.jpg',
  'A.H SOLIHIN.jpg',
  'MUHSIN.jpg',
  'ROMADHON.jpg',
  'TITIN.jpg',
  'TONI PANDU.jpg',
];

const judul = [
  '[TEST] Catatan Lapangan Moderasi Beragama',
  '[TEST] Panduan Literasi Pesantren',
  '[TEST] Merawat Kerukunan di Ruang Publik',
  '[TEST] Manajemen Pendidikan Islam',
  '[TEST] Refleksi Manasik Haji',
  '[TEST] Arsip Kegiatan Kemenag',
  '[TEST] Kajian Tafsir Tematis',
  '[TEST] Peran Penghulu di Masyarakat',
];

const kategori = [
  ['Tausiyah', 'tausiyah'],
  ['Pendidikan Islam', 'pendidikan-islam'],
  ['Moderasi Beragama', 'moderasi-beragama'],
  ['Haji dan Umrah', 'haji-dan-umrah'],
  ['Umum', 'umum'],
];

await fs.mkdir(UPLOAD_DIR, { recursive: true });
const connection = await pool.getConnection();
try {
  await connection.beginTransaction();
  await connection.execute('DELETE FROM collections');
  await connection.execute('DELETE FROM categories');
  await connection.execute('DELETE FROM admins');
  await connection.execute('DELETE FROM author_profile');

  const categoryIds = [];
  for (const [nama, slug] of kategori) {
    const id = crypto.randomUUID();
    categoryIds.push(id);
    await connection.execute(
      'INSERT INTO categories (id, nama, slug, created_at) VALUES (?, ?, ?, ?)',
      [id, nama, slug, '2026-12-01 00:00:00'],
    );
  }

  for (let i = 0; i < photoNames.length; i += 1) {
    const ext = path.extname(photoNames[i]).toLowerCase();
    const name = `${crypto.randomUUID()}${ext}`;
    await fs.copyFile(path.join(SOURCE_DIR, photoNames[i]), path.join(UPLOAD_DIR, name));
    const created = new Date(Date.now() - i * 86400000).toISOString().slice(0, 19).replace('T', ' ');
    await connection.execute(
      `INSERT INTO collections (id, judul, slug, deskripsi, jenis, isi_artikel, file_path,
        file_name, cover_url, category_id, tahun, featured, dilihat, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        judul[i],
        `${judul[i].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${crypto.randomBytes(3).toString('hex')}`,
        `Data uji untuk ${judul[i]}. gambar diambil dari folder Unduhan.`,
        'artikel',
        `## Tulisan uji ${i + 1}\n\nIni adalah konten contoh untuk keperluan pengujian tampilan dan pencarian.`,
        null,
        null,
        `/api/uploads/koleksi/${name}`,
        categoryIds[i % categoryIds.length],
        2026,
        i < 2 ? 1 : 0,
        (i + 1) * 17,
        created,
        created,
      ],
    );
  }

  await connection.execute(
    `INSERT INTO author_profile (id, site_title, nama, tagline, foto_url, ringkasan, sections, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
    [
      '[TEST] Perpustakaan Digital',
      '[TEST] Dr. H. Muhammad Fakih Khusni',
      'Data uji pasca migrasi MariaDB.',
      '/foto-penulis.jpg',
      'Profil contoh untuk pengujian tampilan.',
      JSON.stringify(profile),
      '2026-12-01 00:00:00',
    ],
  );

  const email = process.env.ADMIN_EMAIL || 'admin@fakih.local';
  const password = process.env.ADMIN_PASSWORD || 'rahasia12345';
  await connection.execute(
    'INSERT INTO admins (id, username, email, nama, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [
      crypto.randomUUID(),
      process.env.ADMIN_USERNAME || 'admin',
      email,
      process.env.ADMIN_NAMA || 'Administrator',
      await bcrypt.hash(password, 10),
      '2026-12-01 00:00:00',
    ],
  );

  await connection.commit();
  console.log('Seed selesai: 5 kategori, 8 koleksi, 1 profil, 1 admin.');
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  connection.release();
  await pool.end();
}
