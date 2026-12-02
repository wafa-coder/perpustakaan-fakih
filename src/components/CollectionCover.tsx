import { useState } from 'react';
import { BookOpen, FileText, Presentation } from 'lucide-react';
import { JENIS, nomorPanggil } from '../lib/catalog';
import type { Collection } from '../types';

interface CollectionCoverProps {
  collection: Collection;
  aspect?: '3/4' | '4/3';
  className?: string;
}

export default function CollectionCover({
  collection,
  aspect = '3/4',
  className = '',
}: CollectionCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const jenis = JENIS[collection.jenis] || JENIS.lainnya;
  const callNum = nomorPanggil(collection);

  const aspectClass = aspect === '3/4' ? 'aspect-[3/4]' : 'aspect-[4/3]';

  if (collection.cover_url && !imgFailed) {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-white/80 bg-white/50 shadow-sm ${aspectClass} ${className}`}
      >
        <img
          src={collection.cover_url}
          alt={collection.judul}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const FormatIcon =
    collection.jenis === 'ppt'
      ? Presentation
      : collection.jenis === 'pdf' || collection.jenis === 'dokumen'
        ? FileText
        : BookOpen;

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-xl border border-white/80 bg-gradient-to-br from-white/85 via-[#EFF6F3]/80 to-[#E2EEE8]/85 p-5 text-ink shadow-sm ${aspectClass} ${className}`}
    >
      <div className="flex items-center justify-between border-b border-ink/10 pb-2.5">
        <span className="font-mono text-[11px] tracking-wider text-ink-subtle tabular-nums">
          {callNum}
        </span>
        <FormatIcon className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
      </div>

      <div className="my-auto py-3">
        <p className="font-serif text-lg leading-snug font-medium text-ink line-clamp-4">
          {collection.judul}
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-ink/10 pt-2.5 text-[11px] text-ink-muted">
        <span>{jenis.label}</span>
        <span className="tabular-nums">{collection.tahun}</span>
      </div>
    </div>
  );
}
