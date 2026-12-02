import { ArrowLeft } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  createAdminCollection,
  fetchAdminCategories,
  fetchAdminCollectionById,
  updateAdminCollection,
} from '../../lib/api';
import { fileExt, JENIS_LIST, jenisDariExt } from '../../lib/catalog';
import { Link, useRouter } from '../../lib/router';
import type { Category, JenisKey } from '../../types';

interface AdminCollectionFormPageProps {
  collectionId?: string;
}

interface FieldErrorItem {
  fieldId: string;
  label: string;
  message: string;
}

const MAX_MB = 50;

export default function AdminCollectionFormPage({ collectionId }: AdminCollectionFormPageProps) {
  const { navigate } = useRouter();
  const isEdit = Boolean(collectionId);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);

  const [judul, setJudul] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [jenis, setJenis] = useState<JenisKey>('artikel');
  const [categoryId, setCategoryId] = useState('');
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [featured, setFeatured] = useState(false);
  const [isiArtikel, setIsiArtikel] = useState('');

  const [existingFileName, setExistingFileName] = useState<string | null>(null);
  const [hapusFile, setHapusFile] = useState(false);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [existingCoverUrl, setExistingCoverUrl] = useState<string | null>(null);
  const [newCover, setNewCover] = useState<File | null>(null);
  const [hapusCover, setHapusCover] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorItem[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (collectionId) {
      fetchAdminCollectionById(collectionId)
        .then((res) => {
          if (!active) return;
          const col = res.collection;
          setCategories(res.categories);
          setJudul(col.judul);
          setDeskripsi(col.deskripsi || '');
          setJenis(col.jenis);
          setCategoryId(col.category_id || '');
          setTahun(col.tahun || new Date().getFullYear());
          setFeatured(Boolean(col.featured));
          setIsiArtikel(col.isi_artikel || '');
          setExistingFileName(col.file_name || col.file_path || null);
          setExistingCoverUrl(col.cover_url || null);
          setLoading(false);
        })
        .catch((err) => {
          if (!active) return;
          setServerError(err.message || 'Gagal memuat data koleksi.');
          setLoading(false);
        });
    } else {
      fetchAdminCategories()
        .then((res) => {
          if (!active) return;
          setCategories(res.categories);
          setLoading(false);
        })
        .catch((err) => {
          if (!active) return;
          setServerError(err.message || 'Gagal memuat kategori.');
          setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [collectionId]);

  const focusErrorSummary = () => {
    window.requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
    });
  };

  const getFieldError = (fieldId: string) =>
    fieldErrors.find((err) => err.fieldId === fieldId)?.message || null;

  const focusField = (e: React.MouseEvent<HTMLAnchorElement>, fieldId: string) => {
    e.preventDefault();
    document.getElementById(fieldId)?.focus();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setNewFile(file);
    if (file) {
      setHapusFile(false);
      const detected = jenisDariExt(fileExt(file.name));
      if (detected) setJenis(detected);
    }
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setNewCover(file);
    if (file) setHapusCover(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const errors: FieldErrorItem[] = [];
    if (!judul.trim()) {
      errors.push({
        fieldId: 'judul-koleksi',
        label: 'Judul Karya',
        message: 'Judul koleksi wajib diisi.',
      });
    }
    const willHaveFile = Boolean(newFile || (existingFileName && !hapusFile));
    if (!isiArtikel.trim() && !willHaveFile) {
      errors.push({
        fieldId: 'isi-koleksi',
        label: 'Isi Naskah atau Lampiran',
        message: 'Isi naskah atau unggah berkas lampiran wajib tersedia.',
      });
    }
    if (newFile && newFile.size > MAX_MB * 1024 * 1024) {
      errors.push({
        fieldId: 'file-koleksi',
        label: 'Berkas Lampiran',
        message: `Ukuran berkas melebihi batas maksimal ${MAX_MB} MB.`,
      });
    }
    if (newCover && !['image/jpeg', 'image/png', 'image/webp'].includes(newCover.type)) {
      errors.push({
        fieldId: 'cover-koleksi',
        label: 'Gambar Sampul',
        message: 'Sampul harus berupa JPG, PNG, atau WebP.',
      });
    }
    if (newCover && newCover.size > 5 * 1024 * 1024) {
      errors.push({
        fieldId: 'cover-koleksi',
        label: 'Gambar Sampul',
        message: 'Ukuran sampul maksimal 5 MB.',
      });
    }

    if (errors.length > 0) {
      setFieldErrors(errors);
      focusErrorSummary();
      return;
    }

    setFieldErrors([]);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.set('judul', judul.trim());
      formData.set('deskripsi', deskripsi.trim());
      formData.set('jenis', jenis);
      formData.set('category_id', categoryId);
      formData.set('tahun', String(tahun));
      formData.set('featured', String(featured));
      formData.set('isi_artikel', isiArtikel.trim());
      if (hapusFile) formData.set('hapus_file', 'true');
      if (newFile) formData.set('file', newFile);
      if (hapusCover) formData.set('hapus_cover', 'true');
      if (newCover) formData.set('cover', newCover);

      if (collectionId) {
        await updateAdminCollection(collectionId, formData);
      } else {
        await createAdminCollection(formData);
      }
      navigate('/admin/koleksi');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Gagal menyimpan koleksi.');
      focusErrorSummary();
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="glass-surface h-96 max-w-3xl animate-pulse rounded-2xl" />;
  }

  const hasErrorSummary = fieldErrors.length > 0 || Boolean(serverError);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link
          href="/admin/koleksi"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Kembali ke Daftar Koleksi
        </Link>
        <h1 className="mt-3 font-serif text-3xl font-medium text-ink">
          {isEdit ? 'Sunting Koleksi' : 'Tambah Koleksi Baru'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="glass-surface space-y-5 rounded-2xl p-6 sm:p-8">
        {hasErrorSummary && (
          <div
            ref={errorSummaryRef}
            tabIndex={-1}
            role="alert"
            aria-labelledby="collection-error-summary-title"
            className="rounded-xl border border-burgundy/35 bg-burgundy/10 p-4 text-xs text-burgundy focus-visible:ring-2 focus-visible:ring-burgundy/50 focus-visible:outline-none"
          >
            <p id="collection-error-summary-title" className="font-semibold">
              Koleksi belum dapat disimpan:
            </p>
            {serverError && <p className="mt-1">{serverError}</p>}
            {fieldErrors.length > 0 && (
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {fieldErrors.map((err) => (
                  <li key={err.fieldId}>
                    <a
                      href={`#${err.fieldId}`}
                      onClick={(e) => focusField(e, err.fieldId)}
                      className="font-medium underline hover:text-ink"
                    >
                      {err.label}: {err.message}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div>
          <label htmlFor="judul-koleksi" className="block text-xs font-semibold text-ink">
            Judul Karya
          </label>
          <input
            id="judul-koleksi"
            type="text"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            aria-invalid={Boolean(getFieldError('judul-koleksi'))}
            className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          />
          {getFieldError('judul-koleksi') && (
            <p className="mt-1 text-xs text-burgundy">{getFieldError('judul-koleksi')}</p>
          )}
        </div>

        <div>
          <label htmlFor="deskripsi-koleksi" className="block text-xs font-semibold text-ink">
            Ringkasan / Abstrak Singkat
          </label>
          <textarea
            id="deskripsi-koleksi"
            rows={3}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            className="glass-input mt-1.5 w-full rounded-xl p-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="jenis-koleksi" className="block text-xs font-semibold text-ink">
              Format
            </label>
            <select
              id="jenis-koleksi"
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisKey)}
              className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            >
              {JENIS_LIST.map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="kategori-koleksi" className="block text-xs font-semibold text-ink">
              Kategori
            </label>
            <select
              id="kategori-koleksi"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            >
              <option value="">Tanpa kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tahun-koleksi" className="block text-xs font-semibold text-ink">
              Tahun Terbit
            </label>
            <input
              id="tahun-koleksi"
              type="number"
              min={1970}
              max={2100}
              value={tahun}
              onChange={(e) => setTahun(Number(e.target.value) || new Date().getFullYear())}
              className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm text-ink tabular-nums focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-ink">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="h-4 w-4 accent-emerald"
          />
          Tampilkan pada Rak Pilihan Kurator di Beranda
        </label>

        <div>
          <label htmlFor="cover-koleksi" className="block text-xs font-semibold text-ink">
            Gambar Sampul Buku (JPG, PNG, atau WebP, maks. 5 MB)
          </label>
          {existingCoverUrl && !hapusCover && !newCover && (
            <div className="mt-2 flex items-center gap-3 text-xs text-ink-muted">
              <img
                src={existingCoverUrl}
                alt="Sampul saat ini"
                referrerPolicy="no-referrer"
                className="h-16 w-12 rounded object-cover"
              />
              <button
                type="button"
                onClick={() => setHapusCover(true)}
                className="font-semibold text-burgundy hover:underline"
              >
                Hapus sampul
              </button>
            </div>
          )}
          {hapusCover && (
            <div className="mt-2 flex items-center gap-3 text-xs text-burgundy">
              <span>Sampul lama akan dihapus saat disimpan.</span>
              <button type="button" onClick={() => setHapusCover(false)} className="font-semibold underline">
                Batalkan
              </button>
            </div>
          )}
          <input
            id="cover-koleksi"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleCoverChange}
            aria-invalid={Boolean(getFieldError('cover-koleksi'))}
            className="mt-2 block w-full text-xs text-ink-muted file:mr-3 file:rounded-xl file:border-0 file:bg-emerald file:px-4 file:py-2 file:text-xs file:font-semibold file:text-ivory hover:file:bg-emerald-deep"
          />
          {getFieldError('cover-koleksi') && (
            <p className="mt-1 text-xs text-burgundy">{getFieldError('cover-koleksi')}</p>
          )}
        </div>

        <div>
          <label htmlFor="file-koleksi" className="block text-xs font-semibold text-ink">
            Berkas Lampiran (PDF, PPT/PPTX, Word, atau Gambar, maks. {MAX_MB} MB)
          </label>
          {existingFileName && !hapusFile && !newFile && (
            <div className="mt-2 flex items-center gap-3 text-xs text-ink-muted">
              <span>
                Berkas saat ini: <strong className="text-ink">{existingFileName}</strong>
              </span>
              <button
                type="button"
                onClick={() => setHapusFile(true)}
                className="font-semibold text-burgundy hover:underline"
              >
                Hapus berkas
              </button>
            </div>
          )}
          {hapusFile && (
            <div className="mt-2 flex items-center gap-3 text-xs text-burgundy">
              <span>Berkas lama akan dihapus saat disimpan.</span>
              <button
                type="button"
                onClick={() => setHapusFile(false)}
                className="font-semibold underline"
              >
                Batalkan
              </button>
            </div>
          )}
          <input
            id="file-koleksi"
            type="file"
            onChange={handleFileChange}
            aria-invalid={Boolean(getFieldError('file-koleksi'))}
            className="mt-2 block w-full text-xs text-ink-muted file:mr-3 file:rounded-xl file:border-0 file:bg-emerald file:px-4 file:py-2 file:text-xs file:font-semibold file:text-ivory hover:file:bg-emerald-deep"
          />
          {getFieldError('file-koleksi') && (
            <p className="mt-1 text-xs text-burgundy">{getFieldError('file-koleksi')}</p>
          )}
        </div>

        <div>
          <label htmlFor="isi-koleksi" className="block text-xs font-semibold text-ink">
            Isi Naskah / Artikel (opsional jika melampirkan berkas)
          </label>
          <textarea
            id="isi-koleksi"
            rows={12}
            value={isiArtikel}
            onChange={(e) => setIsiArtikel(e.target.value)}
            aria-invalid={Boolean(getFieldError('isi-koleksi'))}
            className="glass-input mt-1.5 w-full rounded-xl p-4 font-serif text-base leading-relaxed text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          />
          {getFieldError('isi-koleksi') && (
            <p className="mt-1 text-xs text-burgundy">{getFieldError('isi-koleksi')}</p>
          )}
          <p className="mt-1.5 text-xs text-ink-subtle">
            Pisahkan paragraf dengan satu baris kosong. Awali baris dengan <code>## </code> untuk subjudul, atau <code>&gt; </code> untuk kutipan sorotan.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="glass-btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
          >
            {submitting ? 'Menyimpan…' : isEdit ? 'Simpan Perubahan' : 'Terbitkan Koleksi'}
          </button>
          <Link
            href="/admin/koleksi"
            className="glass-chip rounded-xl px-5 py-2.5 text-sm font-medium text-ink transition-all hover:bg-white/85"
          >
            Batal
          </Link>
        </div>
      </form>
    </div>
  );
}
