import type {
  AdminUser,
  AuthStatus,
  AuthorProfile,
  Category,
  Collection,
} from '../types';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error('Respons server tidak valid.');
  }
  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Permintaan gagal (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function fetchHomeData() {
  const res = await fetch('/api/home');
  return parseJsonResponse<{
    profile: AuthorProfile;
    categories: Category[];
    featured: Collection[];
    latest: Collection[];
    totalCount: number;
  }>(res);
}

export async function fetchCollections(params?: {
  q?: string;
  jenis?: string;
  kategori?: string;
  tahun?: number | null;
  akses?: string;
  sort?: string;
}) {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  if (params?.jenis) sp.set('jenis', params.jenis);
  if (params?.kategori) sp.set('kategori', params.kategori);
  if (params?.tahun) sp.set('tahun', String(params.tahun));
  if (params?.akses && params.akses !== 'semua') sp.set('akses', params.akses);
  if (params?.sort) sp.set('sort', params.sort);
  const query = sp.toString();
  const res = await fetch(`/api/collections${query ? `?${query}` : ''}`);
  return parseJsonResponse<{
    collections: Collection[];
    categories: Category[];
  }>(res);
}

export async function fetchCollectionDetail(slug: string) {
  const res = await fetch(`/api/collections/${encodeURIComponent(slug)}`);
  return parseJsonResponse<{
    collection: Collection;
    related: Collection[];
  }>(res);
}

export async function fetchAuthorProfile() {
  const res = await fetch('/api/profile');
  return parseJsonResponse<{ profile: AuthorProfile }>(res);
}

export async function fetchAuthStatus() {
  const res = await fetch('/api/auth/status');
  return parseJsonResponse<AuthStatus>(res);
}

export async function setupFirstAdmin(payload: {
  nama: string;
  username: string;
  email: string;
  password: string;
}) {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ admin: AdminUser }>(res);
}

export async function loginAdmin(payload: { identitas: string; password: string }) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ admin: AdminUser }>(res);
}

export async function logoutAdmin() {
  const res = await fetch('/api/auth/logout', {
    method: 'POST',
    headers: { 'X-Requested-With': 'fetch' },
  });
  return parseJsonResponse<{ ok: boolean }>(res);
}

export async function fetchAdminStats() {
  const res = await fetch('/api/admin/stats');
  return parseJsonResponse<{
    total: number;
    totalDilihat: number;
    totalKategori: number;
    semua: Collection[];
    terpopuler: Collection[];
    terbaru: Collection[];
  }>(res);
}

export async function fetchAdminCollections() {
  const res = await fetch('/api/admin/collections');
  return parseJsonResponse<{ collections: Collection[]; categories: Category[] }>(res);
}

export async function fetchAdminCollectionById(id: string) {
  const res = await fetch(`/api/admin/collections/${encodeURIComponent(id)}`);
  return parseJsonResponse<{ collection: Collection; categories: Category[] }>(res);
}

export async function createAdminCollection(formData: FormData) {
  const res = await fetch('/api/admin/collections', {
    method: 'POST',
    headers: { 'X-Requested-With': 'fetch' },
    body: formData,
  });
  return parseJsonResponse<{ ok: boolean; collection: Collection }>(res);
}

export async function updateAdminCollection(id: string, formData: FormData) {
  const res = await fetch(`/api/admin/collections/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'X-Requested-With': 'fetch' },
    body: formData,
  });
  return parseJsonResponse<{ ok: boolean; collection: Collection }>(res);
}

export async function deleteAdminCollection(id: string) {
  const res = await fetch(`/api/admin/collections/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'X-Requested-With': 'fetch' },
  });
  return parseJsonResponse<{ ok: boolean }>(res);
}

export async function fetchAdminCategories() {
  const res = await fetch('/api/admin/categories');
  return parseJsonResponse<{ categories: Category[] }>(res);
}

export async function createAdminCategory(payload: { nama: string; slug: string }) {
  const res = await fetch('/api/admin/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ ok: boolean; category: Category }>(res);
}

export async function updateAdminCategory(id: string, nama: string) {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: JSON.stringify({ nama }),
  });
  return parseJsonResponse<{ ok: boolean; category: Category }>(res);
}

export async function deleteAdminCategory(id: string) {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'X-Requested-With': 'fetch' },
  });
  return parseJsonResponse<{ ok: boolean }>(res);
}

export async function updateAdminProfile(formData: FormData) {
  const res = await fetch('/api/admin/profile', {
    method: 'POST',
    headers: { 'X-Requested-With': 'fetch' },
    body: formData,
  });
  return parseJsonResponse<{ ok: boolean; profile: AuthorProfile; foto_url: string }>(res);
}

export async function updateAdminAccount(payload: {
  nama: string;
  username: string;
  email: string;
  sandi: string;
}) {
  const res = await fetch('/api/admin/account', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ ok: boolean; admin: AdminUser }>(res);
}

export async function changeAdminPassword(payload: {
  lama: string;
  baru: string;
  ulang: string;
}) {
  const res = await fetch('/api/admin/account/password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ ok: boolean; message: string }>(res);
}
