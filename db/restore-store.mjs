import fs from 'node:fs/promises';
import path from 'node:path';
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

const dbDate = (value) => new Date(value).toISOString().slice(0, 19).replace('T', ' ');
const store = JSON.parse(await fs.readFile(path.resolve(process.cwd(), 'server/data/store.json'), 'utf8'));
const uploadDir = path.resolve(process.cwd(), 'public/uploads/koleksi');

const [testCovers] = await pool.execute("SELECT cover_url FROM collections WHERE cover_url LIKE '/api/uploads/%'");
for (const row of testCovers) {
  const name = path.basename(row.cover_url);
  await fs.unlink(path.join(uploadDir, name)).catch(() => {});
}

const connection = await pool.getConnection();
try {
  await connection.beginTransaction();
  await connection.execute('DELETE FROM collections');
  await connection.execute('DELETE FROM categories');
  await connection.execute('DELETE FROM admins');
  await connection.execute('DELETE FROM author_profile');

  for (const a of store.admins) {
    await connection.execute(
      'INSERT INTO admins (id, username, email, nama, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [a.id, a.username, a.email, a.nama, a.password_hash, dbDate(a.created_at)],
    );
  }
  for (const c of store.categories) {
    await connection.execute(
      'INSERT INTO categories (id, nama, slug, created_at) VALUES (?, ?, ?, ?)',
      [c.id, c.nama, c.slug, dbDate(c.created_at)],
    );
  }
  for (const k of store.collections) {
    await connection.execute(
      `INSERT INTO collections (id, judul, slug, deskripsi, jenis, isi_artikel, file_path,
        file_name, cover_url, category_id, tahun, featured, dilihat, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        k.id, k.judul, k.slug, k.deskripsi, k.jenis, k.isi_artikel, k.file_path,
        k.file_name, k.cover_url, k.category_id, k.tahun, k.featured ? 1 : 0,
        k.dilihat, dbDate(k.created_at), dbDate(k.updated_at),
      ],
    );
  }
  const p = store.author_profile;
  await connection.execute(
    `INSERT INTO author_profile (id, site_title, nama, tagline, foto_url, ringkasan, sections, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
    [p.site_title, p.nama, p.tagline, p.foto_url, p.ringkasan, JSON.stringify(p.sections), dbDate(p.updated_at)],
  );
  await connection.commit();
  console.log('Restore selesai:', store.admins.length, 'admin,', store.categories.length, 'kategori,', store.collections.length, 'koleksi.');
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  connection.release();
  await pool.end();
}
