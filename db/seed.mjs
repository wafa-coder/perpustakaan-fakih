import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3307),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
});

const sections = fs.readFileSync(path.join(process.cwd(), 'db/author-profile.json'), 'utf8');

await pool.execute(
  `INSERT INTO author_profile (id, site_title, nama, tagline, foto_url, ringkasan, sections)
   VALUES (1, ?, ?, ?, ?, ?, ?)
   ON DUPLICATE KEY UPDATE site_title = VALUES(site_title), nama = VALUES(nama),
     tagline = VALUES(tagline), foto_url = VALUES(foto_url), ringkasan = VALUES(ringkasan)`,
  [
    'Dr. H. Muhammad Fakih Khusni',
    'Dr. H. Muhammad Fakih Khusni, S.Ag., M.S.I., M.M.',
    'Perpustakaan digital: artikel, presentasi, dan karya tulis.',
    '/foto-penulis.jpg',
    'Aparatur Sipil Negara Kementerian Agama di Wonosobo, Jawa Tengah, yang saat ini menjabat Kasi Penma Kankemenag Wonosobo. Beliau juga mengajar sebagai dosen Pascasarjana di UNSIQ Wonosobo, aktif berdakwah dan mengasuh pengajian, serta telah menulis 14 buku.',
    sections,
  ],
);

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (email && password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  const row = await pool.execute('SELECT id FROM admins WHERE email = ?', [email]);
  if (row[0].length) {
    await pool.execute('UPDATE admins SET password_hash = ?, username = ?, nama = ? WHERE email = ?', [
      `${salt}:${hash}`,
      process.env.ADMIN_USERNAME || 'admin',
      process.env.ADMIN_NAMA || 'Administrator',
      email,
    ]);
    console.log('Admin diperbarui:', email);
  } else {
    await pool.execute(
      'INSERT INTO admins (id, username, email, nama, password_hash) VALUES (?, ?, ?, ?, ?)',
      [crypto.randomUUID(), process.env.ADMIN_USERNAME || 'admin', email, process.env.ADMIN_NAMA || 'Administrator', `${salt}:${hash}`],
    );
    console.log('Admin dibuat:', email);
  }
} else {
  console.log('Profil tersimpan. Set ADMIN_EMAIL dan ADMIN_PASSWORD untuk membuat akun admin.');
}

await pool.end();
