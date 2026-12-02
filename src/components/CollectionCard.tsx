import { Bookmark } from 'lucide-react';
import {
  estimateReadingMinutes,
  JENIS,
  nomorPanggil,
} from '../lib/catalog';
import { useReadingSpace } from '../lib/readingState';
import { Link } from '../lib/router';
import type { Collection } from '../types';
import CollectionCover from './CollectionCover';

interface CollectionCardProps {
  collection: Collection;
  showCover?: boolean;
  variant?: 'grid' | 'list';
}

export default function CollectionCard({
  collection,
  showCover = false,
  variant = 'grid',
}: CollectionCardProps) {
  const { isSaved, toggleSaved } = useReadingSpace();
  const saved = isSaved(collection.slug);
  const jenis = JENIS[collection.jenis] || JENIS.lainnya;
  const callNum = nomorPanggil(collection);
  const readMins = estimateReadingMinutes(collection.isi_artikel, Boolean(collection.file_path));
  const categoryLabel = collection.categories?.nama || collection.category_nama;

  if (variant === 'list') {
    return (
      <article className="group flex flex-col gap-3 border-b border-ink/10 py-5 transition-colors first:border-t sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-subtle tabular-nums">
            <span>{callNum}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans font-medium text-emerald">{jenis.label}</span>
            {categoryLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans">{categoryLabel}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{collection.tahun}</span>
          </div>
          <h3 className="mt-1.5 font-serif text-xl font-medium leading-snug text-ink">
            <Link
              href={`/koleksi/${collection.slug}`}
              className="hover:text-emerald transition-colors"
            >
              {collection.judul}
            </Link>
          </h3>
          {collection.deskripsi && (
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-ink-muted line-clamp-2">
              {collection.deskripsi}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-4 pt-1 text-xs text-ink-subtle tabular-nums">
          <span>{readMins} mnt baca</span>
          <span>{collection.dilihat} pembaca</span>
          <button
            type="button"
            onClick={() => toggleSaved(collection.slug)}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors sm:h-9 sm:w-9 ${
              saved
                ? 'border-emerald/30 bg-emerald-tint text-emerald'
                : 'glass-chip text-ink-muted hover:bg-white/80 hover:text-ink'
            }`}
            aria-label={saved ? `Hapus '${collection.judul}' dari daftar baca` : `Simpan '${collection.judul}' ke daftar baca`}
            aria-pressed={saved}
          >
            <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="glass-card group flex h-full flex-col rounded-2xl p-5">
      {showCover && (
        <Link href={`/koleksi/${collection.slug}`} className="mb-4 block">
          <CollectionCover collection={collection} aspect="3/4" />
        </Link>
      )}

      {/* Unboxed archival metadata header */}
      <div className="flex items-center justify-between gap-2 border-b border-ink/8 pb-2.5">
        <span className="font-mono text-[11px] tracking-wide text-ink-subtle tabular-nums">
          {callNum}
        </span>
        <span className="text-xs font-medium text-emerald">
          {jenis.label}
        </span>
      </div>

      <h3 className="mt-3.5 font-serif text-lg font-medium leading-snug text-ink">
        <Link
          href={`/koleksi/${collection.slug}`}
          className="hover:text-emerald transition-colors"
        >
          {collection.judul}
        </Link>
      </h3>

      {collection.deskripsi && (
        <p className="mt-2 text-sm leading-relaxed text-ink-muted line-clamp-3">
          {collection.deskripsi}
        </p>
      )}

      {/* Quiet unboxed footer metadata */}
      <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-ink-subtle">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 tabular-nums">
          {categoryLabel && (
            <>
              <span className="truncate font-medium text-ink-muted">{categoryLabel}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{collection.tahun}</span>
          <span aria-hidden="true">·</span>
          <span>{readMins} mnt</span>
        </div>

        <button
          type="button"
          onClick={() => toggleSaved(collection.slug)}
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors sm:h-8 sm:w-8 ${
            saved
              ? 'bg-emerald-tint text-emerald'
              : 'text-ink-subtle hover:bg-white/75 hover:text-ink'
          }`}
          aria-label={saved ? `Hapus '${collection.judul}' dari daftar baca` : `Simpan '${collection.judul}' ke daftar baca`}
          aria-pressed={saved}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
