import test from 'node:test';
import assert from 'node:assert/strict';
import {
  estimateReadingMinutes,
  extractYears,
  filterAndSortCollections,
  nomorPanggil,
  paginateItems,
  parseArticleBlocks,
  previewKind,
  slugify,
} from './catalog';
import type { Collection } from '../types';

const sampleCollections: Collection[] = [
  {
    id: '11111111-1111-1111-1111-11111111a3f9',
    judul: 'Genggam Semangat Moderasi Beragama',
    slug: 'genggam-semangat-moderasi-beragama',
    deskripsi: 'Meneguhkan nilai-nilai rahmatan lil alamin dalam masyarakat majemuk.',
    jenis: 'artikel',
    isi_artikel: '## Pendahuluan\n\nParagraf pembuka yang penuh makna.\n\n> Kutipan hikmah editorial.',
    file_path: null,
    file_name: null,
    cover_url: null,
    category_id: 'cat-1',
    category_nama: 'Moderasi Beragama',
    category_slug: 'moderasi-beragama',
    tahun: 2026,
    featured: true,
    dilihat: 42,
    created_at: '2026-05-10T08:00:00.000Z',
    updated_at: '2026-05-10T08:00:00.000Z',
    categories: { nama: 'Moderasi Beragama', slug: 'moderasi-beragama' },
  },
  {
    id: '22222222-2222-2222-2222-22222222b7c2',
    judul: 'Inovasi Manajemen Pendidikan Islam',
    slug: 'inovasi-manajemen-pendidikan-islam',
    deskripsi: 'Transformasi tata kelola madrasah dan pesantren modern.',
    jenis: 'pdf',
    isi_artikel: null,
    file_path: 'inovasi-manajemen.pdf',
    file_name: 'inovasi-manajemen.pdf',
    cover_url: null,
    category_id: 'cat-2',
    category_nama: 'Pendidikan Islam',
    category_slug: 'pendidikan-islam',
    tahun: 2025,
    featured: true,
    dilihat: 120,
    created_at: '2025-11-15T08:00:00.000Z',
    updated_at: '2025-11-15T08:00:00.000Z',
    categories: { nama: 'Pendidikan Islam', slug: 'pendidikan-islam' },
  },
  {
    id: '33333333-3333-3333-3333-33333333c9d1',
    judul: 'Aman Nyaman Ayo Mondok',
    slug: 'aman-nyaman-ayo-mondok',
    deskripsi: 'Refleksi menuju generasi emas santri Indonesia.',
    jenis: 'ppt',
    isi_artikel: '## Kerangka Presentasi\n\nPenjelasan ringkas mengenai ekosistem pesantren.',
    file_path: 'ayo-mondok.pptx',
    file_name: 'ayo-mondok.pptx',
    cover_url: null,
    category_id: 'cat-2',
    category_nama: 'Pendidikan Islam',
    category_slug: 'pendidikan-islam',
    tahun: 2024,
    featured: false,
    dilihat: 15,
    created_at: '2024-08-01T08:00:00.000Z',
    updated_at: '2024-08-01T08:00:00.000Z',
    categories: { nama: 'Pendidikan Islam', slug: 'pendidikan-islam' },
  },
];

test('slugify normalizes Indonesian titles with accents and punctuation', () => {
  assert.equal(
    slugify("Sejenak Temukan Inspirasi Al-Qur'an: Buku 1!"),
    'sejenak-temukan-inspirasi-al-qur-an-buku-1',
  );
  assert.equal(slugify('   '), 'koleksi');
});

test('nomorPanggil builds archival call numbers deterministically', () => {
  assert.equal(nomorPanggil(sampleCollections[0]), 'ART.2026.A3F9');
  assert.equal(nomorPanggil(sampleCollections[1]), 'PDF.2025.B7C2');
});

test('previewKind detects pdf, office, and image extensions', () => {
  assert.equal(previewKind('kajian.PDF'), 'pdf');
  assert.equal(previewKind('materi.pptx'), 'office');
  assert.equal(previewKind('sampul.webp'), 'image');
  assert.equal(previewKind('arsip.zip'), null);
});

test('filterAndSortCollections filters by search, format, category, year, and access', () => {
  const bySearch = filterAndSortCollections(sampleCollections, { search: 'moderasi' });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].slug, 'genggam-semangat-moderasi-beragama');

  const byAccessRead = filterAndSortCollections(sampleCollections, { akses: 'baca-penuh' });
  assert.equal(byAccessRead.length, 2);

  const byAccessDownload = filterAndSortCollections(sampleCollections, { akses: 'unduhan' });
  assert.equal(byAccessDownload.length, 2);

  const byYear = filterAndSortCollections(sampleCollections, { tahun: 2024 });
  assert.equal(byYear.length, 1);
  assert.equal(byYear[0].slug, 'aman-nyaman-ayo-mondok');

  const popular = filterAndSortCollections(sampleCollections, { sort: 'terpopuler' });
  assert.equal(popular[0].dilihat, 120);
});

test('extractYears and paginateItems return ordered slices', () => {
  assert.deepEqual(extractYears(sampleCollections), [2026, 2025, 2024]);
  const page = paginateItems(sampleCollections, 2, 2);
  assert.equal(page.total, 3);
  assert.equal(page.totalPages, 2);
  assert.equal(page.currentPage, 2);
  assert.equal(page.items.length, 1);
});

test('parseArticleBlocks parses headings, quotes, and paragraphs cleanly', () => {
  const blocks = parseArticleBlocks(sampleCollections[0].isi_artikel);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[0].text, 'Pendahuluan');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[2].type, 'quote');
  assert.equal(blocks[2].text, 'Kutipan hikmah editorial.');
});

test('estimateReadingMinutes returns sensible reading duration', () => {
  assert.equal(estimateReadingMinutes('kata '.repeat(450), false), 3);
  assert.equal(estimateReadingMinutes(null, true), 8);
});
