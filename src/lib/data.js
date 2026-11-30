import { query, queryOne, run } from './db';

export async function getProfile() {
  return queryOne('SELECT * FROM author_profile WHERE id = 1');
}

export async function getCategories() {
  return query('SELECT * FROM categories ORDER BY nama');
}

const KOLEKSI_SELECT = `SELECT k.*, c.nama AS category_nama, c.slug AS category_slug
  FROM collections k LEFT JOIN categories c ON c.id = k.category_id`;

export async function getCollections({ limit, search, jenis, categoryId, offset = 0 } = {}) {
  const where = [];
  const params = [];
  if (search) {
    where.push('(k.judul LIKE ? OR k.deskripsi LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like);
  }
  if (jenis) { where.push('k.jenis = ?'); params.push(jenis); }
  if (categoryId) { where.push('k.category_id = ?'); params.push(categoryId); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sql = `${KOLEKSI_SELECT} ${clause} ORDER BY k.created_at DESC`;
  const rows = limit ? await query(`${sql} LIMIT ? OFFSET ?`, [...params, limit, offset]) : await query(sql, params);
  return rows.map((row) => ({
    ...row,
    categories: row.category_nama ? { nama: row.category_nama, slug: row.category_slug } : null,
  }));
}

export async function countCollections({ search, jenis, categoryId } = {}) {
  const where = [];
  const params = [];
  if (search) {
    where.push('(judul LIKE ? OR deskripsi LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like);
  }
  if (jenis) { where.push('jenis = ?'); params.push(jenis); }
  if (categoryId) { where.push('category_id = ?'); params.push(categoryId); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const row = await queryOne(`SELECT COUNT(*) AS n FROM collections ${clause}`, params);
  return Number(row?.n || 0);
}

export async function getCollectionBySlug(slug) {
  const row = await queryOne(`${KOLEKSI_SELECT} WHERE k.slug = ?`, [slug]);
  if (!row) return null;
  return { ...row, categories: row.category_nama ? { nama: row.category_nama, slug: row.category_slug } : null };
}

export async function getCollectionById(id) {
  return queryOne('SELECT * FROM collections WHERE id = ?', [id]);
}

export async function incrementView(slug) {
  await run('UPDATE collections SET dilihat = dilihat + 1 WHERE slug = ?', [slug]);
}

export async function getStats() {
  const [total, dilihat, kategori, semua] = await Promise.all([
    queryOne('SELECT COUNT(*) AS n FROM collections'),
    queryOne('SELECT COALESCE(SUM(dilihat), 0) AS n FROM collections'),
    queryOne('SELECT COUNT(*) AS n FROM categories'),
    query(`${KOLEKSI_SELECT} ORDER BY k.created_at DESC`),
  ]);
  return {
    total: Number(total?.n || 0),
    dilihat: Number(dilihat?.n || 0),
    kategori: Number(kategori?.n || 0),
    semua,
    terbaru: semua.slice(0, 5),
  };
}
