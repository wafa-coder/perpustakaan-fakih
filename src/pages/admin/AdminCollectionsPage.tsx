import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import ConfirmModal from '../../components/ConfirmModal';
import { deleteAdminCollection, fetchAdminCollections } from '../../lib/api';
import { JENIS, nomorPanggil, tanggal } from '../../lib/catalog';
import { Link } from '../../lib/router';
import type { Collection } from '../../types';

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Collection | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = () => {
    setLoading(true);
    fetchAdminCollections()
      .then((res) => {
        setCollections(res.collections);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Gagal memuat koleksi.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminCollection(deleteTarget.id);
      setCollections((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus koleksi.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-5">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">Kelola Koleksi</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Tambah, sunting, atau perbarui berkas dan naskah pada katalog perpustakaan.
          </p>
        </div>
        <Link
          href="/admin/koleksi/baru"
          className="glass-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Koleksi
        </Link>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-burgundy/30 bg-burgundy/10 px-4 py-3 text-sm text-burgundy">
          {error}
        </p>
      )}

      {loading ? (
        <div className="glass-surface h-64 animate-pulse rounded-2xl" />
      ) : collections.length === 0 ? (
        <div className="glass-surface rounded-2xl p-8 text-center">
          <p className="text-sm text-ink-muted">
            Belum ada koleksi. Klik Tambah Koleksi untuk mengunggah karya pertama.
          </p>
        </div>
      ) : (
        <div className="glass-surface overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-ink/10 bg-white/45 text-xs font-semibold text-ink-muted uppercase">
              <tr>
                <th className="px-4 py-3.5">No. Panggil</th>
                <th className="px-4 py-3.5">Judul Karya</th>
                <th className="px-4 py-3.5">Format</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5 text-right">Pembaca</th>
                <th className="px-4 py-3.5">Diperbarui</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {collections.map((k) => (
                <tr key={k.id} className="transition-colors hover:bg-white/45">
                  <td className="px-4 py-3.5 font-mono text-xs text-ink-subtle tabular-nums">
                    {nomorPanggil(k)}
                  </td>
                  <td className="max-w-xs px-4 py-3.5">
                    <Link
                      href={`/koleksi/${k.slug}`}
                      className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-emerald hover:underline"
                    >
                      <span className="truncate max-w-[260px]">{k.judul}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-ink-subtle" aria-hidden="true" />
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 text-ink-muted">{JENIS[k.jenis]?.label}</td>
                  <td className="px-4 py-3.5 text-ink-muted">{k.categories?.nama || '-'}</td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">{k.dilihat}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-xs text-ink-subtle">
                    {tanggal(k.created_at)}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/koleksi/${k.id}/edit`}
                        className="glass-chip inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-ink transition-all hover:bg-white/85"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(k)}
                        className="inline-flex items-center gap-1 rounded-xl border border-burgundy/25 bg-white/50 px-2.5 py-1.5 text-xs font-medium text-burgundy transition-colors hover:bg-burgundy/10"
                        aria-label={`Hapus '${k.judul}'`}
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Koleksi"
        message={`Hapus "${deleteTarget?.judul}" beserta berkas lampirannya? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Koleksi"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
