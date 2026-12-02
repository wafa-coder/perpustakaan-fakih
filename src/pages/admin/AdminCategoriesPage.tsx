import { Pencil, Plus, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import ConfirmModal from '../../components/ConfirmModal';
import {
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
} from '../../lib/api';
import { slugify } from '../../lib/catalog';
import type { Category } from '../../types';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [namaBaru, setNamaBaru] = useState('');
  const [editTarget, setEditTarget] = useState<{ id: string; nama: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = () => {
    fetchAdminCategories()
      .then((res) => {
        setCategories(res.categories);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Gagal memuat kategori.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!namaBaru.trim()) return;
    setBusy(true);
    try {
      const res = await createAdminCategory({
        nama: namaBaru.trim(),
        slug: slugify(namaBaru),
      });
      setCategories((prev) =>
        [...prev, res.category].sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
      );
      setNamaBaru('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah kategori.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editTarget || !editTarget.nama.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const res = await updateAdminCategory(editTarget.id, editTarget.nama.trim());
      setCategories((prev) =>
        prev
          .map((c) => (c.id === res.category.id ? res.category : c))
          .sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
      );
      setEditTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah kategori.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteAdminCategory(deleteTarget.id);
      setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus kategori.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border-b border-ink/10 pb-5">
        <h1 className="font-serif text-3xl font-medium text-ink">Kelola Kategori</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Atur topik pengelompokan koleksi untuk memudahkan pencarian pembaca.
        </p>
      </div>

      <form onSubmit={handleCreate} className="glass-surface flex gap-3 rounded-2xl p-4">
        <label htmlFor="nama-kategori-baru" className="sr-only">
          Nama kategori baru
        </label>
        <input
          id="nama-kategori-baru"
          type="text"
          value={namaBaru}
          onChange={(e) => setNamaBaru(e.target.value)}
          placeholder="Tulis nama kategori baru…"
          className="glass-input h-10 flex-1 rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !namaBaru.trim()}
          className="glass-btn-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-all disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-xl border border-burgundy/30 bg-burgundy/10 px-4 py-2.5 text-xs font-medium text-burgundy">
          {error}
        </p>
      )}

      <div className="glass-surface rounded-2xl">
        {loading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-white/40" />
        ) : categories.length === 0 ? (
          <p className="p-6 text-sm text-ink-muted">Belum ada kategori.</p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {categories.map((cat) => (
              <li key={cat.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                {editTarget?.id === cat.id ? (
                  <>
                    <input
                      type="text"
                      value={editTarget.nama}
                      onChange={(e) => setEditTarget({ ...editTarget, nama: e.target.value })}
                      aria-label="Ubah nama kategori"
                      className="glass-input h-9 flex-1 rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                    />
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        disabled={busy}
                        className="glass-btn-primary rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditTarget(null)}
                        className="glass-chip rounded-xl px-3 py-1.5 text-xs font-medium text-ink"
                      >
                        Batal
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-sm font-medium text-ink">{cat.nama}</p>
                      <p className="font-mono text-[11px] text-ink-subtle">/{cat.slug}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => setEditTarget({ id: cat.id, nama: cat.nama })}
                        className="glass-chip inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-ink transition-all hover:bg-white/85"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        className="inline-flex items-center gap-1 rounded-xl border border-burgundy/25 bg-white/50 px-2.5 py-1.5 text-xs font-medium text-burgundy transition-colors hover:bg-burgundy/10"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Kategori"
        message={`Hapus kategori "${deleteTarget?.nama}"? Koleksi di dalamnya tidak ikut terhapus dan hanya menjadi tanpa kategori.`}
        confirmLabel="Hapus Kategori"
        destructive
        busy={busy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
