import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import session, { type CookieOptions } from 'express-session';
import multer from 'multer';
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import FileStoreFactory from 'session-file-store';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  normalizeIdentifier,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  validateEmail,
  validatePassword,
  validateUsername,
  verifyPassword,
} from './server/auth-lib';
import {
  ensureEnvAdminSynced,
  getStore,
  hydrateCollection,
  initStore,
  saveStore,
  toPublicAdmin,
  type StoredAdmin,
} from './server/store';
import { filterAndSortCollections, slugify } from './src/lib/catalog';
import type { AdminUser, JenisKey } from './src/types';

dotenv.config({ path: '.env.local' });
dotenv.config();

const PORT = 3000;
const HOST = '0.0.0.0';

const SESSION_SECRET_RAW =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const UPLOADS_ROOT = path.resolve(process.cwd(), 'public', 'uploads');
const ALLOWED_KOLEKSI_EXTS = new Set([
  '.pdf',
  '.ppt',
  '.pptx',
  '.doc',
  '.docx',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
]);
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const MIME_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function createUploadMiddleware(bucket: 'koleksi' | 'profil', maxSizeBytes: number, allowedExts: Set<string>) {
  const targetDir = path.join(UPLOADS_ROOT, bucket);
  fs.mkdirSync(targetDir, { recursive: true });
  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, targetDir),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        cb(null, `${crypto.randomUUID()}${ext}`);
      },
    }),
    limits: { fileSize: maxSizeBytes },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (!allowedExts.has(ext)) {
        cb(new Error('Jenis berkas tidak didukung.'));
        return;
      }
      cb(null, true);
    },
  });
}

const uploadKoleksi = createUploadMiddleware('koleksi', 50 * 1024 * 1024, ALLOWED_KOLEKSI_EXTS);
const uploadProfil = createUploadMiddleware('profil', 5 * 1024 * 1024, ALLOWED_IMAGE_EXTS);

// Accept the attachment and an optional cover image in one multipart request.
const uploadCollectionFiles = (req: Request, res: Response, next: NextFunction) => {
  uploadKoleksi.fields([
    { name: 'file', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ])(req, res, (error?: unknown) => {
    if (error) {
      next(error as Error);
      return;
    }
    const uploaded = (req.files || {}) as Record<string, Express.Multer.File[] | undefined>;
    (req as Request & { file?: Express.Multer.File }).file = uploaded.file?.[0];
    (req as Request & { cover?: Express.Multer.File }).cover = uploaded.cover?.[0];
    next();
  });
};

function isHttpsRequest(req: Request): boolean {
  if (process.env.APP_URL?.startsWith('https://')) return true;
  const forwarded = req.headers['x-forwarded-proto'];
  if (typeof forwarded === 'string' && forwarded.split(',')[0].trim() === 'https') return true;
  return (req as Request & { secure?: boolean }).secure === true;
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimited(key: string, max = 10, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  bucket.count += 1;
  return bucket.count > max;
}

function requestKey(req: Request, identity = ''): string {
  return `${req.socket.remoteAddress || 'unknown'}:${identity}`;
}

function safeRemoveUpload(filePath: string | null | undefined, bucket: 'koleksi' | 'profil'): void {
  if (!filePath) return;
  const baseName = path.basename(filePath);
  if (!baseName || baseName === '.' || baseName === '..') return;
  const bucketDir = path.resolve(UPLOADS_ROOT, bucket);
  const resolved = path.resolve(bucketDir, baseName);
  if (!resolved.startsWith(bucketDir + path.sep)) return;
  fs.promises.unlink(resolved).catch(() => {});
}

interface AuthedRequest extends Request {
  admin?: AdminUser;
  user?: StoredAdmin;
}

function credentialOf(admin: StoredAdmin): string {
  return `${admin.password_hash}|${admin.username}|${admin.email}`;
}

function resolveSessionAdmin(req: Request): AdminUser | null {
  const user = (req as AuthedRequest).user;
  if (!user) return null;
  const saved = (req.session as unknown as { credential?: string })?.credential;
  if (saved && saved !== credentialOf(user)) return null;
  return toPublicAdmin(user);
}

function logInAdmin(req: Request, admin: StoredAdmin): Promise<void> {
  return new Promise((resolve, reject) => {
    (req as Request & { logIn(user: unknown, cb: (err?: unknown) => void): void }).logIn(
      admin,
      (err) => {
        if (err) {
          reject(err);
          return;
        }
        (req.session as unknown as { credential?: string }).credential = credentialOf(admin);
        resolve();
      },
    );
  });
}

function refreshSessionCredential(req: Request, admin: StoredAdmin): void {
  (req.session as unknown as { credential?: string }).credential = credentialOf(admin);
}

function logOutAdmin(req: Request): Promise<void> {
  return new Promise((resolve) => {
    (req as Request & { logout(cb: () => void): void }).logout(() => {
      req.session.destroy(() => resolve());
    });
  });
}

function verifyCsrfOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) return true;
    } catch {
      return false;
    }
    return false;
  }
  return Boolean(req.headers['x-requested-with'] || req.headers.authorization);
}

function requireAdminMiddleware(req: Request, res: Response, next: NextFunction) {
  const admin = resolveSessionAdmin(req);
  if (!admin) {
    res.status(401).json({ error: 'Sesi tidak valid atau belum masuk.' });
    return;
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !verifyCsrfOrigin(req)) {
    res.status(403).json({ error: 'Asal permintaan tidak diizinkan.' });
    return;
  }
  (req as AuthedRequest).admin = admin;
  next();
}

async function startServer() {
  await initStore();
  await ensureEnvAdminSynced();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  passport.use(
    new LocalStrategy(
      { usernameField: 'identitas', passwordField: 'password' },
      async (identitas, password, done) => {
        try {
          const identity = normalizeIdentifier(identitas);
          const admin = getStore().admins.find(
            (a) => a.email === identity || a.username === identity,
          );
          if (!admin || !(await verifyPassword(password, admin.password_hash))) {
            done(null, false, { message: 'Username/email atau sandi salah.' });
            return;
          }
          done(null, admin);
        } catch (error) {
          done(error as Error);
        }
      },
    ),
  );
  passport.serializeUser((admin, done) => done(null, (admin as StoredAdmin).id));
  passport.deserializeUser((id, done) => {
    const admin = getStore().admins.find((a) => a.id === id);
    done(null, admin || false);
  });

  const https = Boolean(process.env.APP_URL?.startsWith('https://'));
  const FileStore = FileStoreFactory(session);
  app.use(
    session({
      name: SESSION_COOKIE_NAME,
      secret: SESSION_SECRET_RAW,
      store: new FileStore({ path: path.resolve(process.cwd(), 'server', 'data', 'sessions'), retries: 0 }),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        secure: https,
        sameSite: https ? 'none' : 'lax',
        maxAge: SESSION_TTL_SECONDS * 1000,
        partitioned: https,
      } as CookieOptions,
    }),
  );
  app.use(passport.initialize());
  app.use(passport.session());

  // Serve public assets (including /foto-penulis.jpg)
  app.use(express.static(path.resolve(process.cwd(), 'public')));

  // Safe path-confined file serving for uploaded documents & profile photos
  app.get('/api/uploads/:bucket/:name', async (req, res) => {
    const bucket = req.params.bucket;
    if (bucket !== 'koleksi' && bucket !== 'profil') {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    const baseName = path.basename(req.params.name || '');
    if (!baseName || baseName === '.' || baseName === '..') {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    const bucketDir = path.resolve(UPLOADS_ROOT, bucket);
    const resolved = path.resolve(bucketDir, baseName);
    if (!resolved.startsWith(bucketDir + path.sep)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    try {
      const data = await fs.promises.readFile(resolved);
      const ext = path.extname(baseName).toLowerCase();
      res.setHeader('Content-Type', MIME_MAP[ext] || 'application/octet-stream');
      res.setHeader('Content-Length', String(data.length));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (req.query.download === '1') {
        res.setHeader('Content-Disposition', `attachment; filename="${baseName}"`);
      }
      res.send(data);
    } catch {
      res.status(404).json({ error: 'Berkas tidak ditemukan.' });
    }
  });

  // Public Catalog & Author Routes
  app.get('/api/home', (_req, res) => {
    const store = getStore();
    const hydrated = store.collections.map((c) => hydrateCollection(c, store.categories));
    const sorted = filterAndSortCollections(hydrated, { sort: 'terbaru' });
    const featured = sorted.filter((c) => c.featured).slice(0, 4);
    const latest = sorted.slice(0, 6);
    res.json({
      profile: store.author_profile,
      categories: store.categories.slice().sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
      featured,
      latest,
      totalCount: hydrated.length,
    });
  });

  app.get('/api/collections', (req, res) => {
    const store = getStore();
    const hydrated = store.collections.map((c) => hydrateCollection(c, store.categories));
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const jenis = typeof req.query.jenis === 'string' ? (req.query.jenis as JenisKey | '') : '';
    const kategori = typeof req.query.kategori === 'string' ? req.query.kategori : '';
    const tahunRaw = typeof req.query.tahun === 'string' ? Number(req.query.tahun) : NaN;
    const tahun = Number.isFinite(tahunRaw) && tahunRaw > 1900 ? tahunRaw : null;
    const akses =
      req.query.akses === 'baca-penuh' || req.query.akses === 'unduhan' ? req.query.akses : 'semua';
    const sort =
      req.query.sort === 'terpopuler' || req.query.sort === 'judul' ? req.query.sort : 'terbaru';

    const items = filterAndSortCollections(hydrated, {
      search: q,
      jenis,
      categorySlug: kategori,
      tahun,
      akses,
      sort,
    });
    res.json({
      collections: items,
      categories: store.categories.slice().sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
    });
  });

  app.get('/api/collections/:slug', async (req, res) => {
    const store = getStore();
    const index = store.collections.findIndex((c) => c.slug === req.params.slug);
    if (index === -1) {
      res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
      return;
    }
    store.collections[index].dilihat += 1;
    await saveStore(store);

    const item = hydrateCollection(store.collections[index], store.categories);
    const related = store.collections
      .filter((c) => c.slug !== item.slug && c.category_id === item.category_id)
      .slice(0, 3)
      .map((c) => hydrateCollection(c, store.categories));

    res.json({ collection: item, related });
  });

  app.get('/api/profile', (_req, res) => {
    const store = getStore();
    res.json({ profile: store.author_profile });
  });

  // Auth Routes (bcryptjs + jose JWT)
  app.get('/api/auth/status', async (req, res) => {
    const store = getStore();
    const admin = await resolveSessionAdmin(req);
    res.json({
      needsSetup: store.admins.length === 0,
      authenticated: Boolean(admin),
      admin,
    });
  });

  app.post('/api/auth/setup', async (req, res) => {
    if (rateLimited(requestKey(req, 'setup'))) {
      res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
      return;
    }
    if (!verifyCsrfOrigin(req)) {
      res.status(403).json({ error: 'Asal permintaan tidak diizinkan.' });
      return;
    }
    const store = getStore();
    if (store.admins.length > 0) {
      res.status(409).json({ error: 'Akun pengelola sudah terdaftar. Silakan masuk.' });
      return;
    }

    const username = normalizeIdentifier(String(req.body?.username || ''));
    const email = normalizeIdentifier(String(req.body?.email || ''));
    const nama = String(req.body?.nama || '').trim() || 'Pengelola Perpustakaan';
    const password = String(req.body?.password || '');

    const usernameErr = validateUsername(username);
    if (usernameErr) {
      res.status(400).json({ error: usernameErr });
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      res.status(400).json({ error: emailErr });
      return;
    }
    const passwordErr = validatePassword(password);
    if (passwordErr) {
      res.status(400).json({ error: passwordErr });
      return;
    }

    const passwordHash = await hashPassword(password);
    const newAdmin = {
      id: crypto.randomUUID(),
      username,
      email,
      nama,
      password_hash: passwordHash,
      created_at: new Date().toISOString(),
    };
    store.admins.push(newAdmin);
    await saveStore(store);

    const publicAdmin = toPublicAdmin(newAdmin);
    await logInAdmin(req, newAdmin);
    res.status(201).json({ admin: publicAdmin });
  });

  app.post('/api/auth/login', async (req, res) => {
    if (!verifyCsrfOrigin(req)) {
      res.status(403).json({ error: 'Asal permintaan tidak diizinkan.' });
      return;
    }
    const identitas = normalizeIdentifier(String(req.body?.identitas || ''));
    if (rateLimited(requestKey(req, identitas))) {
      res.status(429).json({ error: 'Terlalu banyak percobaan masuk. Coba lagi nanti.' });
      return;
    }
    const password = String(req.body?.password || '');
    if (!identitas || !password) {
      res.status(400).json({ error: 'Isi username/email dan sandi.' });
      return;
    }

    const admin = await new Promise<StoredAdmin | null>((resolve, reject) => {
      passport.authenticate('local', (error: unknown, user: StoredAdmin | false) => {
        if (error) reject(error);
        else resolve(user || null);
      })(req, res, () => resolve(null));
    });
    if (!admin) {
      res.status(401).json({ error: 'Username/email atau sandi salah.' });
      return;
    }

    await logInAdmin(req, admin);
    res.json({ admin: toPublicAdmin(admin) });
  });

  app.post('/api/auth/logout', async (req, res) => {
    if (!verifyCsrfOrigin(req)) {
      res.status(403).json({ error: 'Asal permintaan tidak diizinkan.' });
      return;
    }
    await logOutAdmin(req);
    res.clearCookie(SESSION_COOKIE_NAME, {
      path: '/',
      httpOnly: true,
      secure: isHttpsRequest(req),
      sameSite: isHttpsRequest(req) ? 'none' : 'lax',
    });
    res.json({ ok: true });
  });

  // Protected Admin Routes
  app.get('/api/admin/stats', requireAdminMiddleware, (_req, res) => {
    const store = getStore();
    const hydrated = store.collections.map((c) => hydrateCollection(c, store.categories));
    const totalDilihat = hydrated.reduce((acc, c) => acc + c.dilihat, 0);
    const sortedRecent = filterAndSortCollections(hydrated, { sort: 'terbaru' });
    const sortedPopular = filterAndSortCollections(hydrated, { sort: 'terpopuler' }).filter(
      (c) => c.dilihat > 0,
    );

    res.json({
      total: hydrated.length,
      totalDilihat,
      totalKategori: store.categories.length,
      semua: sortedRecent,
      terpopuler: sortedPopular.slice(0, 5),
      terbaru: sortedRecent.slice(0, 5),
    });
  });

  app.get('/api/admin/collections', requireAdminMiddleware, (_req, res) => {
    const store = getStore();
    const hydrated = store.collections.map((c) => hydrateCollection(c, store.categories));
    res.json({
      collections: filterAndSortCollections(hydrated, { sort: 'terbaru' }),
      categories: store.categories.slice().sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
    });
  });

  app.get('/api/admin/collections/:id', requireAdminMiddleware, (req, res) => {
    const store = getStore();
    const item = store.collections.find((c) => c.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
      return;
    }
    res.json({
      collection: hydrateCollection(item, store.categories),
      categories: store.categories.slice().sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
    });
  });

  app.post(
    '/api/admin/collections',
    requireAdminMiddleware,
    uploadCollectionFiles,
    async (req, res) => {
      const store = getStore();
      const judul = String(req.body?.judul || '').trim();
      const deskripsi = String(req.body?.deskripsi || '').trim() || null;
      const jenis = (String(req.body?.jenis || 'artikel') as JenisKey) || 'artikel';
      const categoryId = String(req.body?.category_id || '').trim() || null;
      const isi = String(req.body?.isi_artikel || '').trim() || null;
      const tahunNum = Number(req.body?.tahun || new Date().getFullYear());
      const tahun = Number.isFinite(tahunNum) && tahunNum > 1900 ? tahunNum : new Date().getFullYear();
      const featured = req.body?.featured === 'true';
      const cover = (req as Request & { cover?: Express.Multer.File }).cover;
      const cleanupUploads = () => {
        if (req.file) safeRemoveUpload(req.file.filename, 'koleksi');
        if (cover) safeRemoveUpload(cover.filename, 'koleksi');
      };

      if (!judul) {
        cleanupUploads();
        res.status(400).json({ error: 'Judul wajib diisi.' });
        return;
      }
      if (cover && cover.size > 5 * 1024 * 1024) {
        cleanupUploads();
        res.status(400).json({ error: 'Gambar sampul maksimal 5 MB.' });
        return;
      }
      if (!isi && !req.file) {
        cleanupUploads();
        res.status(400).json({ error: 'Isi artikel atau berkas wajib diisi.' });
        return;
      }

      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      const slug = `${slugify(judul)}-${crypto.randomBytes(2).toString('hex')}`;
      const newItem = {
        id,
        judul,
        slug,
        deskripsi,
        jenis,
        isi_artikel: isi,
        file_path: req.file ? req.file.filename : null,
        file_name: req.file ? req.file.originalname : null,
        cover_url: cover ? `/api/uploads/koleksi/${cover.filename}` : null,
        category_id: categoryId,
        tahun,
        featured,
        dilihat: 0,
        created_at: now,
        updated_at: now,
      };
      store.collections.unshift(newItem);
      await saveStore(store);

      res.status(201).json({
        ok: true,
        collection: hydrateCollection(newItem, store.categories),
      });
    },
  );

  app.patch(
    '/api/admin/collections/:id',
    requireAdminMiddleware,
    uploadCollectionFiles,
    async (req, res) => {
      const store = getStore();
      const cover = (req as Request & { cover?: Express.Multer.File }).cover;
      const cleanupUploads = () => {
        if (req.file) safeRemoveUpload(req.file.filename, 'koleksi');
        if (cover) safeRemoveUpload(cover.filename, 'koleksi');
      };
      const index = store.collections.findIndex((c) => c.id === req.params.id);
      if (index === -1) {
        cleanupUploads();
        res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
        return;
      }

      const current = store.collections[index];
      const judul = String(req.body?.judul || '').trim();
      if (!judul) {
        cleanupUploads();
        res.status(400).json({ error: 'Judul wajib diisi.' });
        return;
      }
      if (cover && cover.size > 5 * 1024 * 1024) {
        cleanupUploads();
        res.status(400).json({ error: 'Gambar sampul maksimal 5 MB.' });
        return;
      }

      const deskripsi = String(req.body?.deskripsi || '').trim() || null;
      const jenis = (String(req.body?.jenis || current.jenis) as JenisKey) || current.jenis;
      const categoryId = String(req.body?.category_id || '').trim() || null;
      const isi = String(req.body?.isi_artikel || '').trim() || null;
      const tahunNum = Number(req.body?.tahun || current.tahun);
      const tahun = Number.isFinite(tahunNum) && tahunNum > 1900 ? tahunNum : current.tahun;
      const featured =
        typeof req.body?.featured === 'string' ? req.body.featured === 'true' : current.featured;
      const hapusFile = req.body?.hapus_file === 'true';

      let nextFilePath = current.file_path;
      let nextFileName = current.file_name;

      if (req.file) {
        if (current.file_path) safeRemoveUpload(current.file_path, 'koleksi');
        nextFilePath = req.file.filename;
        nextFileName = req.file.originalname;
      } else if (hapusFile) {
        if (current.file_path) safeRemoveUpload(current.file_path, 'koleksi');
        nextFilePath = null;
        nextFileName = null;
      }

      let nextCoverUrl = current.cover_url;
      if (cover) {
        if (current.cover_url) safeRemoveUpload(current.cover_url, 'koleksi');
        nextCoverUrl = `/api/uploads/koleksi/${cover.filename}`;
      } else if (req.body?.hapus_cover === 'true') {
        if (current.cover_url) safeRemoveUpload(current.cover_url, 'koleksi');
        nextCoverUrl = null;
      }

      if (!isi && !nextFilePath) {
        res.status(400).json({ error: 'Isi artikel atau berkas wajib diisi.' });
        return;
      }

      store.collections[index] = {
        ...current,
        judul,
        deskripsi,
        jenis,
        isi_artikel: isi,
        file_path: nextFilePath,
        file_name: nextFileName,
        cover_url: nextCoverUrl,
        category_id: categoryId,
        tahun,
        featured,
        updated_at: new Date().toISOString(),
      };
      await saveStore(store);

      res.json({
        ok: true,
        collection: hydrateCollection(store.collections[index], store.categories),
      });
    },
  );

  app.delete('/api/admin/collections/:id', requireAdminMiddleware, async (req, res) => {
    const store = getStore();
    const index = store.collections.findIndex((c) => c.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
      return;
    }
    const [removed] = store.collections.splice(index, 1);
    if (removed.file_path) safeRemoveUpload(removed.file_path, 'koleksi');
    await saveStore(store);
    res.json({ ok: true });
  });

  app.get('/api/admin/categories', requireAdminMiddleware, (_req, res) => {
    const store = getStore();
    res.json({
      categories: store.categories.slice().sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
    });
  });

  app.post('/api/admin/categories', requireAdminMiddleware, async (req, res) => {
    const store = getStore();
    const nama = String(req.body?.nama || '').trim();
    if (!nama) {
      res.status(400).json({ error: 'Nama kategori wajib diisi.' });
      return;
    }
    const slug = slugify(String(req.body?.slug || nama));
    if (store.categories.some((c) => c.slug === slug || c.nama.toLowerCase() === nama.toLowerCase())) {
      res.status(409).json({ error: 'Kategori dengan nama tersebut sudah ada.' });
      return;
    }
    const newCat = {
      id: crypto.randomUUID(),
      nama,
      slug,
      created_at: new Date().toISOString(),
    };
    store.categories.push(newCat);
    await saveStore(store);
    res.status(201).json({ ok: true, category: newCat });
  });

  app.patch('/api/admin/categories/:id', requireAdminMiddleware, async (req, res) => {
    const store = getStore();
    const cat = store.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Kategori tidak ditemukan.' });
      return;
    }
    const nama = String(req.body?.nama || '').trim();
    if (!nama) {
      res.status(400).json({ error: 'Nama kategori wajib diisi.' });
      return;
    }
    const newSlug = slugify(nama);
    if (store.categories.some((c) => c.id !== cat.id && (c.slug === newSlug || c.nama.toLowerCase() === nama.toLowerCase()))) {
      res.status(409).json({ error: 'Kategori dengan nama tersebut sudah ada.' });
      return;
    }
    cat.nama = nama;
    cat.slug = newSlug;
    await saveStore(store);
    res.json({ ok: true, category: cat });
  });

  app.delete('/api/admin/categories/:id', requireAdminMiddleware, async (req, res) => {
    const store = getStore();
    const index = store.categories.findIndex((c) => c.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Kategori tidak ditemukan.' });
      return;
    }
    const [removed] = store.categories.splice(index, 1);
    for (const col of store.collections) {
      if (col.category_id === removed.id) col.category_id = null;
    }
    await saveStore(store);
    res.json({ ok: true });
  });

  app.post(
    '/api/admin/profile',
    requireAdminMiddleware,
    uploadProfil.single('foto'),
    async (req, res) => {
      const store = getStore();
      const siteTitle = String(req.body?.site_title || '').trim();
      const nama = String(req.body?.nama || '').trim();
      if (!siteTitle || !nama) {
        if (req.file) safeRemoveUpload(req.file.filename, 'profil');
        res.status(400).json({ error: 'Nama situs dan nama penulis wajib diisi.' });
        return;
      }

      let sections = store.author_profile.sections;
      try {
        if (req.body?.sections) sections = JSON.parse(String(req.body.sections));
      } catch {
        // Keep existing sections if malformed
      }

      let fotoUrl = String(req.body?.foto_url || store.author_profile.foto_url || '');
      if (req.file) {
        if (store.author_profile.foto_url?.startsWith('/api/uploads/profil/')) {
          safeRemoveUpload(store.author_profile.foto_url, 'profil');
        }
        fotoUrl = `/api/uploads/profil/${req.file.filename}`;
      }

      store.author_profile = {
        ...store.author_profile,
        site_title: siteTitle,
        nama,
        tagline: String(req.body?.tagline || '').trim(),
        ringkasan: String(req.body?.ringkasan || '').trim(),
        foto_url: fotoUrl,
        sections,
        updated_at: new Date().toISOString(),
      };
      await saveStore(store);
      res.json({ ok: true, profile: store.author_profile, foto_url: fotoUrl });
    },
  );

  app.patch('/api/admin/account', requireAdminMiddleware, async (req: Request, res) => {
    if (rateLimited(requestKey(req, `account:${(req as AuthedRequest).admin!.id}`))) {
      res.status(429).json({ error: 'Terlalu banyak perubahan akun. Coba lagi nanti.' });
      return;
    }
    const store = getStore();
    const admin = store.admins.find((a) => a.id === (req as AuthedRequest).admin!.id);
    if (!admin) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    const nama = String(req.body?.nama || '').trim();
    const username = normalizeIdentifier(String(req.body?.username || ''));
    const email = normalizeIdentifier(String(req.body?.email || ''));
    const currentPassword = String(req.body?.sandi || '');

    const usernameErr = validateUsername(username);
    if (usernameErr) {
      res.status(400).json({ error: usernameErr });
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      res.status(400).json({ error: emailErr });
      return;
    }
    if (!(await verifyPassword(currentPassword, admin.password_hash))) {
      res.status(401).json({ error: 'Sandi saat ini salah.' });
      return;
    }
    if (store.admins.some((a) => a.id !== admin.id && (a.username === username || a.email === email))) {
      res.status(409).json({ error: 'Username atau email tersebut sudah dipakai.' });
      return;
    }

    admin.nama = nama || null;
    admin.username = username;
    admin.email = email;
    await saveStore(store);
    refreshSessionCredential(req, admin);

    const publicAdmin = toPublicAdmin(admin);
    res.json({ ok: true, admin: publicAdmin });
  });

  app.post('/api/admin/account/password', requireAdminMiddleware, async (req: Request, res) => {
    if (rateLimited(requestKey(req, `password:${(req as AuthedRequest).admin!.id}`))) {
      res.status(429).json({ error: 'Terlalu banyak percobaan sandi. Coba lagi nanti.' });
      return;
    }
    const store = getStore();
    const admin = store.admins.find((a) => a.id === (req as AuthedRequest).admin!.id);
    if (!admin) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    const lama = String(req.body?.lama || '');
    const baru = String(req.body?.baru || '');
    const ulang = String(req.body?.ulang || '');

    const pwdErr = validatePassword(baru);
    if (pwdErr) {
      res.status(400).json({ error: pwdErr });
      return;
    }
    if (baru !== ulang) {
      res.status(400).json({ error: 'Pengulangan sandi baru tidak sama.' });
      return;
    }
    if (baru === lama) {
      res.status(400).json({ error: 'Sandi baru harus berbeda dari sandi lama.' });
      return;
    }
    if (!(await verifyPassword(lama, admin.password_hash))) {
      res.status(401).json({ error: 'Sandi saat ini salah.' });
      return;
    }

    admin.password_hash = await hashPassword(baru);
    await saveStore(store);
    refreshSessionCredential(req, admin);
    res.json({ ok: true, message: 'Sandi berhasil diganti.' });
  });

  // Multer & API error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(400).json({ error: err.message || 'Permintaan tidak dapat diproses.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const listenHost = process.env.NODE_ENV === 'production' ? HOST : '127.0.0.1';
  app.listen(PORT, listenHost, () => {
    console.log(`Perpustakaan Digital listening on http://${listenHost}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
