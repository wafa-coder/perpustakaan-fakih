import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchAdminStats } from '../../lib/api';
import { JENIS, JENIS_LIST, tanggal } from '../../lib/catalog';
import { Link } from '../../lib/router';
import type { AdminUser, Collection } from '../../types';

interface AdminDashboardPageProps {
  admin: AdminUser;
}

export default function AdminDashboardPage({ admin }: AdminDashboardPageProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<{
    total: number;
    totalDilihat: number;
    totalKategori: number;
    semua: Collection[];
    terpopuler: Collection[];
    terbaru: Collection[];
  } | null>(null);

  useEffect(() => {
    fetchAdminStats()
      .then((res) => {
        setStats(res);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <div className="max-w-5xl space-y-6">
        <div className="glass-surface h-10 w-64 animate-pulse rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-surface h-28 animate-pulse rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
        <div>
          <p className="text-xs font-medium tracking-wider text-ink-subtle uppercase">
            Ikhtisar Perpustakaan
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink">
            Selamat datang, {admin.nama || admin.username}
          </h1>
        </div>
        <Link
          href="/admin/koleksi/baru"
          className="glass-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Koleksi
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-card rounded-2xl p-5">
          <p className="font-serif text-3xl font-medium text-ink tabular-nums">{stats.total}</p>
          <p className="mt-1 text-xs font-medium text-ink-muted">Total Koleksi</p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="font-serif text-3xl font-medium text-ink tabular-nums">
            {stats.totalKategori}
          </p>
          <p className="mt-1 text-xs font-medium text-ink-muted">Kategori Topik</p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="font-serif text-3xl font-medium text-ink tabular-nums">
            {stats.totalDilihat}
          </p>
          <p className="mt-1 text-xs font-medium text-ink-muted">Total Kunjungan Baca</p>
        </div>
      </div>

      {/* Format Breakdown & Top Works */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass-surface rounded-2xl p-6">
          <h2 className="border-b border-ink/10 pb-3 font-serif text-lg font-medium text-ink">
            Distribusi per Format
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {JENIS_LIST.map(([key, meta]) => {
              const count = stats.semua.filter((k) => k.jenis === key).length;
              return (
                <li key={key} className="flex items-center justify-between">
                  <span className="text-ink-muted">{meta.label}</span>
                  <span className="font-mono text-sm font-medium text-ink tabular-nums">
                    {count}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="glass-surface rounded-2xl p-6">
          <h2 className="border-b border-ink/10 pb-3 font-serif text-lg font-medium text-ink">
            Paling Sering Dibaca
          </h2>
          {stats.terpopuler.length > 0 ? (
            <ul className="mt-4 space-y-2.5 text-sm">
              {stats.terpopuler.map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-4">
                  <Link
                    href={`/admin/koleksi/${k.id}/edit`}
                    className="truncate text-ink hover:text-emerald hover:underline"
                  >
                    {k.judul}
                  </Link>
                  <span className="shrink-0 font-mono text-xs text-ink-muted tabular-nums">
                    {k.dilihat}x
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-ink-muted">Belum ada catatan kunjungan baca.</p>
          )}
        </section>
      </div>

      {/* Recent Collections */}
      <section className="glass-surface rounded-2xl p-6">
        <div className="flex items-center justify-between border-b border-ink/10 pb-3">
          <h2 className="font-serif text-lg font-medium text-ink">Koleksi Terbaru</h2>
          <Link href="/admin/koleksi" className="text-xs font-semibold text-emerald hover:underline">
            Kelola Semua
          </Link>
        </div>
        {stats.terbaru.length > 0 ? (
          <ul className="divide-y divide-ink/8 text-sm">
            {stats.terbaru.map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-4 py-3">
                <Link
                  href={`/admin/koleksi/${k.id}/edit`}
                  className="truncate font-medium text-ink hover:text-emerald"
                >
                  {k.judul}
                </Link>
                <span className="shrink-0 text-xs text-ink-subtle tabular-nums">
                  {JENIS[k.jenis]?.label} · {tanggal(k.created_at)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-ink-muted">Belum ada koleksi.</p>
        )}
      </section>
    </div>
  );
}
