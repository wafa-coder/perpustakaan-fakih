-- Perpustakaan Digital Dr. H. Muhammad Fakih Khusni - skema MariaDB.
-- Jalankan: docker exec -i mariadb-fakih mariadb -uroot -pfakih_root_2026 perpustakaan_fakih < db/schema.sql

CREATE TABLE IF NOT EXISTS admins (
  id CHAR(36) PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  nama VARCHAR(255),
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  token_hash CHAR(64) NOT NULL UNIQUE,
  admin_id CHAR(36) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  id CHAR(36) PRIMARY KEY,
  nama VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS collections (
  id CHAR(36) PRIMARY KEY,
  judul VARCHAR(500) NOT NULL,
  slug VARCHAR(500) NOT NULL UNIQUE,
  deskripsi TEXT,
  jenis VARCHAR(20) NOT NULL DEFAULT 'artikel',
  isi_artikel LONGTEXT,
  file_path VARCHAR(500),
  file_name VARCHAR(500),
  category_id CHAR(36) NULL,
  dilihat INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS author_profile (
  id INT PRIMARY KEY,
  site_title VARCHAR(255) NOT NULL,
  nama VARCHAR(500) NOT NULL,
  tagline TEXT,
  foto_url VARCHAR(500),
  ringkasan LONGTEXT,
  sections JSON NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO categories (id, nama, slug) VALUES
  (UUID(), 'Tausiyah', 'tausiyah'),
  (UUID(), 'Pendidikan Islam', 'pendidikan-islam'),
  (UUID(), 'Moderasi Beragama', 'moderasi-beragama'),
  (UUID(), 'Haji dan Umrah', 'haji-dan-umrah'),
  (UUID(), 'Umum', 'umum');
