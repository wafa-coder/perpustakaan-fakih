import type {
  AccessFilter,
  CatalogFilterInput,
  Collection,
  JenisKey,
} from '../types';

export interface JenisMeta {
  label: string;
  awalan: string;
  warna: string;
}

export const JENIS: Record<JenisKey, JenisMeta> = {
  artikel: { label: 'Artikel', awalan: 'ART', warna: '#164236' },
  pdf: { label: 'Naskah PDF', awalan: 'PDF', warna: '#8B6220' },
  ppt: { label: 'Presentasi', awalan: 'PPT', warna: '#7A2832' },
  dokumen: { label: 'Dokumen', awalan: 'DOK', warna: '#35506B' },
  lainnya: { label: 'Lainnya', awalan: 'LNY', warna: '#57534E' },
};

export const JENIS_LIST = Object.entries(JENIS) as [JenisKey, JenisMeta][];

export function slugify(teks = ''): string {
  return (
    teks
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 80) || 'koleksi'
  );
}

export function fileExt(nama = ''): string {
  const i = nama.lastIndexOf('.');
  return i >= 0 ? nama.slice(i + 1).toLowerCase() : '';
}

export function previewKind(nama = ''): 'pdf' | 'office' | 'image' | null {
  const e = fileExt(nama);
  if (e === 'pdf') return 'pdf';
  if (['ppt', 'pptx', 'doc', 'docx', 'xls', 'xlsx'].includes(e)) return 'office';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(e)) return 'image';
  return null;
}

export function jenisDariExt(e: string): JenisKey | null {
  const ext = e.toLowerCase().replace(/^\./, '');
  if (['ppt', 'pptx'].includes(ext)) return 'ppt';
  if (ext === 'pdf') return 'pdf';
  if (['doc', 'docx', 'xls', 'xlsx', 'txt'].includes(ext)) return 'dokumen';
  return null;
}

export function tanggal(d: string | Date | null | undefined): string {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(date);
}

export function nomorPanggil(k: Pick<Collection, 'id' | 'jenis' | 'created_at' | 'tahun'>): string {
  const awalan = JENIS[k.jenis]?.awalan || 'LNY';
  const tahun = k.tahun || new Date(k.created_at).getFullYear();
  const kode = String(k.id).replace(/-/g, '').slice(-4).toUpperCase() || '0000';
  return `${awalan}.${tahun}.${kode}`;
}

export function publicUrl(filePath: string | null | undefined, bucket = 'koleksi'): string | null {
  if (!filePath) return null;
  if (/^https?:\/\//i.test(filePath) || filePath.startsWith('/api/uploads/') || filePath.startsWith('/src/assets/')) {
    return filePath;
  }
  const cleanName = filePath.split('/').pop();
  return cleanName ? `/api/uploads/${bucket}/${cleanName}` : null;
}

export function estimateReadingMinutes(
  isiArtikel: string | null | undefined,
  hasFile = false,
): number {
  if (!isiArtikel || !isiArtikel.trim()) {
    return hasFile ? 8 : 2;
  }
  const words = isiArtikel.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function getAccessMode(k: Pick<Collection, 'isi_artikel' | 'file_path'>): 'baca-penuh' | 'unduhan' {
  if (k.isi_artikel && k.isi_artikel.trim().length > 0 && !k.file_path) {
    return 'baca-penuh';
  }
  if (k.file_path && (!k.isi_artikel || k.isi_artikel.trim().length === 0)) {
    return 'unduhan';
  }
  return k.file_path ? 'unduhan' : 'baca-penuh';
}

export function matchesAccessFilter(
  k: Pick<Collection, 'isi_artikel' | 'file_path'>,
  akses: AccessFilter | undefined,
): boolean {
  if (!akses || akses === 'semua') return true;
  if (akses === 'baca-penuh') return Boolean(k.isi_artikel && k.isi_artikel.trim().length > 0);
  if (akses === 'unduhan') return Boolean(k.file_path);
  return true;
}

export function extractYears(collections: Pick<Collection, 'tahun' | 'created_at'>[]): number[] {
  const years = new Set<number>();
  for (const item of collections) {
    const y = item.tahun || new Date(item.created_at).getFullYear();
    if (!Number.isNaN(y) && y > 1900) years.add(y);
  }
  return Array.from(years).sort((a, b) => b - a);
}

export function filterAndSortCollections(
  collections: Collection[],
  filters: CatalogFilterInput = {},
): Collection[] {
  const q = (filters.search || '').trim().toLowerCase();
  const jenis = filters.jenis && JENIS[filters.jenis] ? filters.jenis : '';
  const categorySlug = (filters.categorySlug || '').trim().toLowerCase();
  const tahun = filters.tahun || null;
  const akses = filters.akses || 'semua';
  const sort = filters.sort || 'terbaru';

  const filtered = collections.filter((item) => {
    if (q) {
      const haystack = [
        item.judul,
        item.deskripsi || '',
        item.isi_artikel || '',
        item.categories?.nama || item.category_nama || '',
        nomorPanggil(item),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (jenis && item.jenis !== jenis) return false;
    if (categorySlug) {
      const slug = (item.categories?.slug || item.category_slug || '').toLowerCase();
      if (slug !== categorySlug) return false;
    }
    if (tahun) {
      const itemYear = item.tahun || new Date(item.created_at).getFullYear();
      if (itemYear !== tahun) return false;
    }
    if (!matchesAccessFilter(item, akses)) return false;
    return true;
  });

  const sorted = [...filtered];
  if (sort === 'terpopuler') {
    sorted.sort((a, b) => b.dilihat - a.dilihat || b.created_at.localeCompare(a.created_at));
  } else if (sort === 'judul') {
    sorted.sort((a, b) => a.judul.localeCompare(b.judul, 'id'));
  } else {
    sorted.sort(
      (a, b) =>
        b.tahun - a.tahun ||
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }
  return sorted;
}

export function paginateItems<T>(
  items: T[],
  page = 1,
  perPage = 12,
): { items: T[]; total: number; totalPages: number; currentPage: number } {
  const safePerPage = Math.max(1, perPage);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safePerPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * safePerPage;
  return {
    items: items.slice(start, start + safePerPage),
    total,
    totalPages,
    currentPage,
  };
}

export interface ArticleBlock {
  type: 'heading' | 'quote' | 'paragraph';
  id?: string;
  text: string;
}

export function parseArticleBlocks(teks: string | null | undefined): ArticleBlock[] {
  if (!teks || !teks.trim()) return [];
  const rawBlocks = teks
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return rawBlocks.map((block, index) => {
    if (block.startsWith('## ')) {
      const headingText = block.slice(3).trim();
      return {
        type: 'heading',
        id: `bagian-${index}-${slugify(headingText).slice(0, 32)}`,
        text: headingText,
      };
    }
    if (block.startsWith('> ')) {
      return {
        type: 'quote',
        text: block
          .split('\n')
          .map((line) => line.replace(/^>\s?/, ''))
          .join(' ')
          .trim(),
      };
    }
    return {
      type: 'paragraph',
      text: block,
    };
  });
}
