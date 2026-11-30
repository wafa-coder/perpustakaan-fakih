# Perpustakaan Digital Dr. H. Muhammad Fakih Khusni

Stack: Next.js 14 (App Router), Tailwind CSS, **MariaDB** (mysql2), login dan sesi sendiri (scrypt + cookie HttpOnly), file disimpan di `public/uploads/`.

## A. Menjalankan lokal

1. Pastikan Node.js 18+ dan MariaDB berjalan. Di mesin ini MariaDB sudah berjalan sebagai container Docker `mariadb-fakih` pada port 3307; nyalakan dengan `docker start mariadb-fakih` bila perlu.
2. Buat database dan user:

   ```sql
   CREATE DATABASE perpustakaan_fakih CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'fakih'@'%' IDENTIFIED BY 'password-anda';
   GRANT ALL PRIVILEGES ON perpustakaan_fakih.* TO 'fakih'@'%';
   FLUSH PRIVILEGES;
   ```

3. Import skema:

   ```sh
   mysql -u fakih -p perpustakaan_fakih < db/schema.sql
   ```

4. Salin konfigurasi:

   ```sh
   cp .env.example .env.local
   ```

   Isi `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, dan `SESSION_SECRET` (minimal 16 karakter, sebaiknya 64 hex).

5. Isi profil penulis dan akun admin pertama:

   ```sh
   ADMIN_EMAIL=admin@domain.sekolah ADMIN_PASSWORD=sandi-kuat npm run seed
   ```

6. Jalankan:

   ```sh
   npm install
   npm run dev
   ```

   Situs: http://localhost:3000, admin: http://localhost:3000/admin/login.

## B. Deploy

- `npm run build` lalu `npm start` dengan environment variables yang sama.
- Pastikan `public/uploads/` berada di storage persisten, kalau tidak foto dan berkas hilang saat restart.
- Set `SESSION_SECRET` yang kuat dan jangan pernah membagikannya.
- Untuk TLS, termination proxy (Caddy/Nginx) dan arahkan ke port aplikasi.

## C. Catatan

- Login menerima username atau email. Sandi di-hash scrypt; sesi berupa cookie HttpOnly yang diverifikasi terhadap tabel `sessions`.
- File diunggah ke `public/uploads/koleksi` dan `public/uploads/profil`, maksimal 50 MB.
- `data/` tidak dipakai; semua data ada di MariaDB.
- Akun admin dibuat lewat `npm run seed`.
