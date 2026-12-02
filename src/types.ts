export type JenisKey = 'artikel' | 'ppt' | 'pdf' | 'dokumen' | 'lainnya';

export type AccessFilter = 'semua' | 'baca-penuh' | 'unduhan';
export type SortOption = 'terbaru' | 'terpopuler' | 'judul';

export interface Category {
  id: string;
  nama: string;
  slug: string;
  created_at: string;
}

export interface Collection {
  id: string;
  judul: string;
  slug: string;
  deskripsi: string | null;
  jenis: JenisKey;
  isi_artikel: string | null;
  file_path: string | null;
  file_name: string | null;
  cover_url: string | null;
  category_id: string | null;
  category_nama?: string | null;
  category_slug?: string | null;
  tahun: number;
  featured: boolean;
  dilihat: number;
  created_at: string;
  updated_at: string;
  categories?: {
    nama: string;
    slug: string;
  } | null;
}

export interface ProfileSection {
  judul: string;
  bernomor: boolean;
  items: string[];
}

export interface AuthorProfile {
  id: number;
  site_title: string;
  nama: string;
  tagline: string;
  foto_url: string;
  ringkasan: string;
  sections: ProfileSection[];
  updated_at: string;
}

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  nama: string | null;
  created_at: string;
}

export interface AuthStatus {
  needsSetup: boolean;
  authenticated: boolean;
  admin: AdminUser | null;
}

export interface ReadingProgressItem {
  slug: string;
  judul: string;
  jenis: JenisKey;
  categoryNama: string | null;
  coverUrl: string | null;
  progressPercent: number;
  updatedAt: string;
}

export interface ReadingNote {
  id: string;
  slug: string;
  judul: string;
  quote?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogFilterInput {
  search?: string;
  jenis?: JenisKey | '';
  categorySlug?: string;
  tahun?: number | null;
  akses?: AccessFilter;
  sort?: SortOption;
}
