import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Download,
  FileText,
  Maximize2,
  NotebookPen,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import CollectionCard from '../components/CollectionCard';
import { fetchCollectionDetail } from '../lib/api';
import {
  estimateReadingMinutes,
  JENIS,
  nomorPanggil,
  parseArticleBlocks,
  previewKind,
  publicUrl,
  tanggal,
} from '../lib/catalog';
import { useReadingSpace } from '../lib/readingState';
import { Link } from '../lib/router';
import type { Collection } from '../types';

interface ReaderPageProps {
  slug: string;
}

type FontSizePreset = 'sm' | 'md' | 'lg';
type PaperPreset = 'ivory' | 'warm' | 'sepia';

export default function ReaderPage({ slug }: ReaderPageProps) {
  const { isSaved, toggleSaved, recordProgress, addNote, deleteNote, getNotesForSlug } =
    useReadingSpace();

  const [collection, setCollection] = useState<Collection | null>(null);
  const [related, setRelated] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fontSize, setFontSize] = useState<FontSizePreset>('md');
  const [paperTone, setPaperTone] = useState<PaperPreset>('ivory');
  const [scrollProgress, setScrollProgress] = useState(10);
  const [pdfExpanded, setPdfExpanded] = useState(false);
  const [copiedCitation, setCopiedCitation] = useState(false);

  const [noteContent, setNoteContent] = useState('');
  const [noteQuote, setNoteQuote] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchCollectionDetail(slug)
      .then((res) => {
        if (!active) return;
        setCollection(res.collection);
        setRelated(res.related);
        setLoading(false);
        recordProgress(res.collection, 12);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Koleksi tidak ditemukan.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, recordProgress]);

  // Track reading scroll progress smoothly
  useEffect(() => {
    if (!collection) return;
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(10, (window.scrollY / docHeight) * 100)) : 100;
      setScrollProgress(pct);
      if (pct > 15) {
        recordProgress(collection, pct);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [collection, recordProgress]);

  useEffect(() => {
    if (!pdfExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPdfExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pdfExpanded]);

  const blocks = useMemo(
    () => parseArticleBlocks(collection?.isi_artikel),
    [collection?.isi_artikel],
  );
  const headings = useMemo(
    () => blocks.filter((b) => b.type === 'heading'),
    [blocks],
  );

  const slugNotes = getNotesForSlug(slug);

  const handleCopyCitation = () => {
    if (!collection) return;
    const citation = `Khusni, M. F. (${collection.tahun}). "${collection.judul}". Perpustakaan Digital Dr. H. Muhammad Fakih Khusni. No. Panggil: ${nomorPanggil(collection)}.`;
    navigator.clipboard?.writeText(citation).catch(() => {});
    setCopiedCitation(true);
    setTimeout(() => setCopiedCitation(false), 2000);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collection || !noteContent.trim()) return;
    addNote(collection, noteContent, noteQuote);
    setNoteContent('');
    setNoteQuote('');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 py-4">
        <div className="glass-surface h-8 w-44 animate-pulse rounded-xl" />
        <div className="glass-surface h-44 animate-pulse rounded-2xl" />
        <div className="glass-surface h-96 animate-pulse rounded-2xl" />
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="glass-surface mx-auto max-w-2xl rounded-2xl p-10 text-center">
        <h1 className="font-serif text-2xl font-medium text-ink">Koleksi Tidak Ditemukan</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {error || 'Karya yang Anda cari belum tersedia atau telah dipindahkan.'}
        </p>
        <Link
          href="/koleksi"
          className="glass-btn-primary mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const jenis = JENIS[collection.jenis] || JENIS.lainnya;
  const callNum = nomorPanggil(collection);
  const readMins = estimateReadingMinutes(collection.isi_artikel, Boolean(collection.file_path));
  const fileUrl = collection.file_path ? publicUrl(collection.file_path) : null;
  const downloadUrl = fileUrl ? `${fileUrl}?download=1` : null;
  const fileKind = previewKind(collection.file_name || collection.file_path || '');
  const saved = isSaved(collection.slug);

  const paperClass =
    paperTone === 'sepia'
      ? 'bg-[#F3EBD8]/92 backdrop-blur-md border border-[#DFD2B5] shadow-lg'
      : paperTone === 'warm'
        ? 'bg-[#FAF7F0]/90 backdrop-blur-md border border-white/80 shadow-lg'
        : 'glass-surface-strong';

  const proseSizeClass =
    fontSize === 'sm'
      ? 'text-[15.5px] leading-[1.78]'
      : fontSize === 'lg'
        ? 'text-[19px] leading-[1.85]'
        : 'text-[17px] leading-[1.82]';

  let firstParagraphRendered = false;

  return (
    <div className="space-y-12">
      {/* Top smooth reading depth progress bar */}
      <div
        className="fixed top-0 right-0 left-0 z-40 h-[3px] origin-left bg-emerald transition-transform duration-150"
        style={{ transform: `scaleX(${scrollProgress / 100})` }}
        aria-hidden="true"
      />

      {/* Breadcrumb */}
      <div>
        <Link
          href="/koleksi"
          className="inline-flex items-center gap-2 text-sm font-medium text-emerald hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Katalog
        </Link>
      </div>

      {/* Main 2-column Asymmetric Reading Layout */}
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Left: Primary Reading Column */}
        <article className={`rounded-2xl p-6 sm:p-12 transition-colors ${paperClass}`}>
          {/* Unboxed Accession & Metadata Line */}
          <div className="flex flex-wrap items-center gap-2 border-b border-ink/10 pb-4 font-mono text-xs text-ink-subtle tabular-nums">
            <span className="font-medium text-bronze">{callNum}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans font-semibold text-emerald">{jenis.label}</span>
            {collection.categories?.nama && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans">{collection.categories.nama}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-sans">{tanggal(collection.created_at)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">{readMins} menit baca</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">{collection.dilihat} pembaca</span>
          </div>

          <h1 className="mt-6 text-balance font-serif text-3xl font-medium leading-[1.2] text-ink sm:text-5xl">
            {collection.judul}
          </h1>

          <p className="mt-3 text-sm font-medium text-ink-muted">
            Oleh Dr. H. Muhammad Fakih Khusni, S.Ag., M.S.I., M.M.
          </p>

          {collection.deskripsi && (
            <p className="mt-5 border-y border-ink/10 py-4 font-serif text-lg italic leading-relaxed text-ink-muted">
              {collection.deskripsi}
            </p>
          )}

          {/* Reading Comfort & Action Toolbar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="glass-chip flex items-center gap-1 rounded-xl p-0.5" role="group" aria-label="Ukuran huruf bacaan">
                {(['sm', 'md', 'lg'] as FontSizePreset[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={fontSize === sz}
                    onClick={() => setFontSize(sz)}
                    className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-medium transition-all sm:min-h-0 sm:px-2.5 ${
                      fontSize === sz
                        ? 'glass-btn-primary'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                  </button>
                ))}
              </div>

              <div className="glass-chip flex items-center gap-1 rounded-xl p-0.5" role="group" aria-label="Warna latar kertas">
                {(['ivory', 'warm', 'sepia'] as PaperPreset[]).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    aria-pressed={paperTone === tone}
                    onClick={() => setPaperTone(tone)}
                    className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-medium transition-all sm:min-h-0 sm:px-2.5 ${
                      paperTone === tone
                        ? 'glass-btn-primary'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tone === 'ivory' ? 'Gading' : tone === 'warm' ? 'Hangat' : 'Sepia'}
                  </button>
                ))}
              </div>

              <span className="font-mono text-xs text-ink-subtle tabular-nums">
                Terbaca {Math.round(scrollProgress)}%
              </span>
            </div>

            {downloadUrl && (
              <a
                href={downloadUrl}
                download={collection.file_name || true}
                className="glass-btn-primary inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all sm:min-h-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Unduh {collection.file_name || 'Berkas'}
              </a>
            )}
          </div>

          {/* Long-Form Editorial Body */}
          {blocks.length > 0 && (
            <div className={`mx-auto mt-8 max-w-prose space-y-6 font-serif text-ink ${proseSizeClass}`}>
              {blocks.map((block, idx) => {
                if (block.type === 'heading') {
                  return (
                    <h2
                      key={idx}
                      id={block.id}
                      className="scroll-mt-24 pt-5 font-serif text-2xl font-medium text-ink"
                    >
                      {block.text}
                    </h2>
                  );
                }
                if (block.type === 'quote') {
                  return (
                    <blockquote
                      key={idx}
                      className="my-8 border-y border-ink/15 py-5 text-center font-serif text-xl italic leading-relaxed text-ink"
                    >
                      “{block.text}”
                    </blockquote>
                  );
                }
                const isFirst = !firstParagraphRendered;
                firstParagraphRendered = true;
                return (
                  <p
                    key={idx}
                    className={`whitespace-pre-line ${
                      isFirst
                        ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-emerald'
                        : ''
                    }`}
                  >
                    {block.text}
                  </p>
                );
              })}
            </div>
          )}

          {/* Attached File Preview */}
          {fileUrl && fileKind === 'pdf' && (
            <div className="mt-10 border-t border-ink/10 pt-8">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-medium text-ink">Pratinjau Naskah PDF</h2>
                <div className="flex items-center gap-3">
                  <span className="hidden font-mono text-xs text-ink-subtle sm:inline">
                    {collection.file_name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPdfExpanded(true)}
                    className="glass-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Perbesar
                  </button>
                </div>
              </div>
              <iframe
                src={fileUrl}
                title={`Pratinjau ${collection.judul}`}
                className="h-[75vh] w-full rounded-xl border border-white/80 bg-white"
              />
            </div>
          )}

          {fileUrl && fileKind === 'image' && (
            <div className="mt-10 border-t border-ink/10 pt-8">
              <img
                src={fileUrl}
                alt={collection.judul}
                referrerPolicy="no-referrer"
                className="w-full rounded-xl border border-white/80"
              />
            </div>
          )}

          {fileUrl && fileKind !== 'pdf' && fileKind !== 'image' && (
            <div className="glass-surface mt-10 flex items-center justify-between gap-4 rounded-xl p-5">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-emerald" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-ink">{collection.file_name}</p>
                  <p className="text-xs text-ink-muted">
                    Silakan unduh berkas untuk membukanya di perangkat Anda.
                  </p>
                </div>
              </div>
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  download={collection.file_name || true}
                  className="glass-btn-primary rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
                >
                  Unduh Berkas
                </a>
              )}
            </div>
          )}
        </article>

        {/* Right: Sticky Editorial Margin Sidebar (Actions, TOC, Personal Notes) */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          {/* Action Card */}
          <div className="glass-surface space-y-3 rounded-2xl p-5">
            <button
              type="button"
              onClick={() => toggleSaved(collection.slug)}
              aria-pressed={saved}
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all sm:min-h-0 ${
                saved
                  ? 'border border-emerald/30 bg-emerald-tint text-emerald'
                  : 'glass-btn-primary'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
              {saved ? 'Tersimpan di Daftar Baca' : 'Simpan ke Daftar Baca'}
            </button>

            <button
              type="button"
              onClick={handleCopyCitation}
              className="glass-chip flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink transition-all hover:bg-white/85 sm:min-h-0"
            >
              {copiedCitation ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald" aria-hidden="true" />
                  Sitasi Disalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Salin Sitasi Akademik
                </>
              )}
            </button>
          </div>

          {/* Table of Contents */}
          {headings.length > 0 && (
            <nav className="glass-surface rounded-2xl p-5" aria-label="Daftar isi bacaan">
              <p className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">
                Daftar Bagian
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {headings.map((h, i) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="flex items-baseline gap-2 text-ink-muted hover:text-emerald transition-colors"
                    >
                      <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                      <span>{h.text}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {/* Personal Margin Notes */}
          <section className="glass-surface rounded-2xl p-5" aria-labelledby="margin-notes-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="margin-notes-heading" className="flex items-center gap-2 font-serif text-lg font-medium text-ink">
                <NotebookPen className="h-4 w-4 text-emerald" aria-hidden="true" />
                Catatan Pribadi
              </h2>
              <span className="font-mono text-xs text-ink-subtle tabular-nums">
                {slugNotes.length}
              </span>
            </div>

            <form onSubmit={handleAddNote} className="mt-4 space-y-2.5">
              <input
                type="text"
                value={noteQuote}
                onChange={(e) => setNoteQuote(e.target.value)}
                placeholder="Kutipan / halaman rujukan (opsional)"
                aria-label="Kutipan rujukan"
                className="glass-input w-full rounded-xl px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
              />
              <textarea
                rows={3}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Tulis catatan refleksi atau poin penting…"
                aria-label="Isi catatan pribadi"
                className="glass-input w-full rounded-xl px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
              />
              <button
                type="submit"
                disabled={!noteContent.trim()}
                className="glass-chip min-h-[40px] w-full rounded-xl border-emerald/30 px-3 py-2 text-xs font-semibold text-emerald transition-all hover:bg-emerald-tint disabled:opacity-45 sm:min-h-0"
              >
                Simpan Catatan
              </button>
            </form>

            {slugNotes.length > 0 && (
              <ul className="mt-5 divide-y divide-ink/10 border-t border-ink/10">
                {slugNotes.map((note) => (
                  <li key={note.id} className="py-3.5 text-sm">
                    {note.quote && (
                      <p className="mb-1.5 font-serif text-xs italic text-ink-subtle">
                        “{note.quote}”
                      </p>
                    )}
                    <p className="leading-relaxed text-ink whitespace-pre-line">{note.content}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-ink-subtle">
                      <span>{tanggal(note.createdAt)}</span>
                      <button
                        type="button"
                        onClick={() => deleteNote(note.id)}
                        className="inline-flex items-center gap-1 py-1 text-burgundy hover:underline"
                        aria-label="Hapus catatan"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {/* Related Works */}
      {related.length > 0 && (
        <section className="border-t border-ink/10 pt-10">
          <h2 className="mb-5 font-serif text-2xl font-medium text-ink">
            Karya Terkait Lainnya
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <CollectionCard key={item.id} collection={item} />
            ))}
          </div>
        </section>
      )}

      {pdfExpanded && fileUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjai ${collection.judul}`}
          className="fixed inset-0 z-50 flex flex-col bg-ink/80 p-3 backdrop-blur-sm sm:p-6"
        >
          <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-3 pb-3 text-kartu">
            <p className="truncate font-serif text-base font-medium">{collection.judul}</p>
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={downloadUrl || fileUrl}
                download={collection.file_name || true}
                className="rounded-lg border border-kartu/40 px-3 py-1.5 text-xs font-semibold hover:bg-kartu/10"
              >
                Unduh
              </a>
              <button
                type="button"
                autoFocus
                onClick={() => setPdfExpanded(false)}
                aria-label="Tutup pratinjau"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-kartu/40 px-3 py-1.5 text-xs font-semibold hover:bg-kartu/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Tutup
              </button>
            </div>
          </div>
          <iframe
            src={fileUrl}
            title={`Pratinjau penuh ${collection.judul}`}
            className="mx-auto h-[88vh] w-full max-w-[1400px] flex-1 rounded-xl border-0 bg-white"
          />
        </div>
      )}
    </div>
  );
}
