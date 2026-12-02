import { Bookmark, Download, Edit3, History, NotebookPen, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import CollectionCard from '../components/CollectionCard';
import { fetchCollections } from '../lib/api';
import { JENIS, tanggal } from '../lib/catalog';
import { useReadingSpace } from '../lib/readingState';
import { Link, useRouter } from '../lib/router';
import type { Collection } from '../types';

type TabKey = 'tersimpan' | 'riwayat' | 'catatan';

export default function ReadingListPage() {
  const { search } = useRouter();
  const initialTab = new URLSearchParams(search).get('tab');
  const [tab, setTab] = useState<TabKey>(
    initialTab === 'riwayat' || initialTab === 'catatan' ? initialTab : 'tersimpan',
  );

  const {
    savedSlugs,
    continueReading,
    notes,
    removeProgress,
    updateNote,
    deleteNote,
  } = useReadingSpace();

  const [allCollections, setAllCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  useEffect(() => {
    fetchCollections()
      .then((res) => {
        setAllCollections(res.collections);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const savedCollections = useMemo(
    () =>
      savedSlugs
        .map((slug) => allCollections.find((c) => c.slug === slug))
        .filter((c): c is Collection => Boolean(c)),
    [savedSlugs, allCollections],
  );

  const handleExportNotes = () => {
    const lines = [
      '# Catatan Bacaan — Perpustakaan Digital Dr. H. Muhammad Fakih Khusni',
      '',
      ...notes.flatMap((n) => [
        `## ${n.judul}`,
        n.quote ? `> ${n.quote}` : '',
        n.content,
        `_${tanggal(n.updatedAt)}_`,
        '',
      ]),
    ]
      .filter((l) => l !== undefined)
      .join('\n');

    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'catatan-perpustakaan-fakih.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-ink/10 pb-6">
        <p className="text-xs font-medium tracking-[0.12em] text-ink-subtle uppercase">
          Ruang Studi Pribadi
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl">
          Daftar Baca & Catatan
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Kelola koleksi yang Anda simpan, lanjutkan bacaan terakhir, serta tinjau atau ekspor catatan pribadi Anda.
        </p>
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-4">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Kategori ruang studi">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'tersimpan'}
            onClick={() => setTab('tersimpan')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition-all sm:min-h-0 ${
              tab === 'tersimpan'
                ? 'glass-btn-primary'
                : 'glass-chip text-ink-muted hover:bg-white/85 hover:text-ink'
            }`}
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            Daftar Baca ({savedSlugs.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'riwayat'}
            onClick={() => setTab('riwayat')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition-all sm:min-h-0 ${
              tab === 'riwayat'
                ? 'glass-btn-primary'
                : 'glass-chip text-ink-muted hover:bg-white/85 hover:text-ink'
            }`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            Riwayat Bacaan ({continueReading.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'catatan'}
            onClick={() => setTab('catatan')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition-all sm:min-h-0 ${
              tab === 'catatan'
                ? 'glass-btn-primary'
                : 'glass-chip text-ink-muted hover:bg-white/85 hover:text-ink'
            }`}
          >
            <NotebookPen className="h-4 w-4" aria-hidden="true" />
            Catatan Saya ({notes.length})
          </button>
        </div>

        {tab === 'catatan' && notes.length > 0 && (
          <button
            type="button"
            onClick={handleExportNotes}
            className="glass-chip inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink transition-all hover:bg-white/85 sm:min-h-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Ekspor Catatan (.md)
          </button>
        )}
      </div>

      {/* Tab 1: Daftar Baca */}
      {tab === 'tersimpan' && (
        <div>
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="glass-surface h-48 animate-pulse rounded-2xl" />
              ))}
            </div>
          ) : savedCollections.length === 0 ? (
            <div className="glass-surface rounded-2xl p-10 text-center">
              <p className="font-serif text-xl font-medium text-ink">
                Daftar baca Anda masih kosong
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                Ketuk ikon penanda buku pada kartu katalog untuk menyimpannya di sini.
              </p>
              <Link
                href="/koleksi"
                className="glass-btn-primary mt-5 inline-flex items-center rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                Jelajahi Katalog
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedCollections.map((col) => (
                <CollectionCard key={col.id} collection={col} showCover={Boolean(col.cover_url)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Riwayat Bacaan */}
      {tab === 'riwayat' && (
        <div>
          {continueReading.length === 0 ? (
            <div className="glass-surface rounded-2xl p-10 text-center">
              <p className="font-serif text-xl font-medium text-ink">
                Belum ada riwayat bacaan
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                Setiap karya yang Anda buka akan terekam di sini lengkap dengan progres terakhirnya.
              </p>
              <Link
                href="/koleksi"
                className="glass-btn-primary mt-5 inline-flex items-center rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                Mulai Membaca
              </Link>
            </div>
          ) : (
            <div className="glass-surface divide-y divide-ink/10 rounded-2xl">
              {continueReading.map((item) => (
                <div
                  key={item.slug}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-ink-subtle">
                      {JENIS[item.jenis]?.label || 'Karya'}
                      {item.categoryNama ? ` · ${item.categoryNama}` : ''} · Dibuka{' '}
                      {tanggal(item.updatedAt)}
                    </p>
                    <h2 className="mt-1 font-serif text-lg font-medium text-ink">
                      <Link href={`/koleksi/${item.slug}`} className="hover:text-emerald transition-colors">
                        {item.judul}
                      </Link>
                    </h2>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-32">
                      <div className="mb-1 flex justify-between text-xs text-ink-muted tabular-nums">
                        <span>Progres</span>
                        <span className="font-semibold text-emerald">{item.progressPercent}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                        <div
                          className="h-full bg-emerald"
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>
                    </div>
                    <Link
                      href={`/koleksi/${item.slug}`}
                      className="glass-btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
                    >
                      Lanjutkan
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeProgress(item.slug)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-subtle transition-colors hover:bg-white/75 hover:text-burgundy sm:h-9 sm:w-9"
                      aria-label={`Hapus '${item.judul}' dari riwayat`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Catatan Pribadi */}
      {tab === 'catatan' && (
        <div>
          {notes.length === 0 ? (
            <div className="glass-surface rounded-2xl p-10 text-center">
              <p className="font-serif text-xl font-medium text-ink">
                Belum ada catatan bacaan
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                Buka salah satu karya di katalog dan tuliskan catatan refleksi Anda pada panel samping ruang baca.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {notes.map((note) => (
                <article key={note.id} className="glass-card rounded-2xl p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink/8 pb-3">
                    <Link
                      href={`/koleksi/${note.slug}`}
                      className="font-serif text-lg font-medium text-emerald hover:underline"
                    >
                      {note.judul}
                    </Link>
                    <span className="text-xs text-ink-subtle">{tanggal(note.updatedAt)}</span>
                  </div>

                  {note.quote && (
                    <p className="mt-3 font-serif text-sm italic text-ink-muted">
                      “{note.quote}”
                    </p>
                  )}

                  {editingNoteId === note.id ? (
                    <div className="mt-3 space-y-3">
                      <textarea
                        rows={3}
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        aria-label="Ubah isi catatan"
                        className="glass-input w-full rounded-xl p-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            updateNote(note.id, editingText);
                            setEditingNoteId(null);
                          }}
                          className="glass-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="glass-chip rounded-xl px-3.5 py-1.5 text-xs font-medium text-ink"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm leading-relaxed text-ink whitespace-pre-line">
                      {note.content}
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-4 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteId(note.id);
                        setEditingText(note.content);
                      }}
                      className="inline-flex items-center gap-1 py-1 font-medium text-ink-muted hover:text-emerald"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNote(note.id)}
                      className="inline-flex items-center gap-1 py-1 font-medium text-burgundy hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
