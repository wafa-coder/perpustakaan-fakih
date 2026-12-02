# Perpustakaan Digital Dr. H. Muhammad Fakih Khusni

Stack: React 19 + Vite + Express, **MariaDB** via `mysql2`, Passport + express-session untuk login, file di `public/uploads/`.

## Menjalankan lokal

1. Node.js 18+ dan MariaDB. Di mesin ini MariaDB berjalan sebagai container Docker `mariadb-fakih` pada port 3307.
2. Buat database (sekali):

   ```sh
   docker exec mariadb-fakih mariadb -uroot -pfakih_root_2026 \
     -e "CREATE DATABASE IF NOT EXISTS perpustakaan_digital_fakih CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; GRANT ALL PRIVILEGES ON perpustakaan_digital_fakih.* TO 'fakih'@'%'; FLUSH PRIVILEGES;"
   ```

3. Salin `.env.example` menjadi `.env.local`, isi `SESSION_SECRET`, koneksi `DB_*`, dan opsional `ADMIN_EMAIL`/`ADMIN_PASSWORD`. Skema dibuat otomatis dari `db/schema.sql` saat aplikasi start, lalu data awal diisi bila database masih kosong.
4. `npm install`, `npm run build`, lalu `npm run dev` atau `npm start`.

Situs: http://localhost:3000, admin: `/admin/login`.

## Catatan

- Session disimpan di server lewat `session-file-store` pada `server/data/sessions/`, bukan JWT stateless.
- `server/data/store.json` dari versi lama tidak dipakai lagi.
- Untuk produksi, set `APP_URL=https://domain-anda` agar cookie sesi memakai `Secure`.
- `data/` dan `public/uploads/` harus berada pada storage persisten.
