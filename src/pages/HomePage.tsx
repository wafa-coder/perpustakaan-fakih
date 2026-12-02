import { ArrowRight, BookMarked, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import CollectionCard from '../components/CollectionCard';
import SearchAutocomplete from '../components/SearchAutocomplete';
import { fetchCollections, fetchHomeData } from '../lib/api';
import { JENIS, JENIS_LIST, tanggal } from '../lib/catalog';
import { useReadingSpace } from '../lib/readingState';
import { Link, useRouter } from '../lib/router';
import type { AuthorProfile, Category, Collection } from '../types';

export default function HomePage() {
  const { navigate } = useRouter();
  const { continueReading, removeProgress } = useReadingSpace();
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFormat, setQuickFormat] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allCollections, setAllCollections] = useState<Collection[]>([]);
  const [data, setData] = useState<{
    profile: AuthorProfile | null;
    categories: Category[];
    featured: Collection[];
    latest: Collection[];
    totalCount: number;
  }>({
    profile: null,
    categories: [],
    featured: [],
    latest: [],
    totalCount: 0,
  });

  useEffect(() => {
    let active = true;
    Promise.all([fetchHomeData(), fetchCollections()])
      .then(([homeRes, colRes]) => {
        if (!active) return;
        setData(homeRes);
        setAllCollections(colRes.collections);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Gagal memuat katalog.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (query: string) => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (quickFormat) params.set('jenis', quickFormat);
    const qs = params.toString();
    navigate(`/koleksi${qs ? `?${qs}` : ''}`);
  };

  if (loading) {
    return (
      <div className="space-y-12 py-4">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="glass-surface h-72 animate-pulse rounded-2xl lg:col-span-7" />
          <div className="glass-surface h-72 animate-pulse rounded-2xl lg:col-span-5" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-surface h-80 animate-pulse rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-surface rounded-2xl border-burgundy/30 p-8 text-center">
        <p className="font-serif text-xl text-ink">Katalog belum dapat dimuat</p>
        <p className="mt-2 text-sm text-ink-muted">{error}</p>
      </div>
    );
  }

  const { profile, categories, featured, latest, totalCount } = data;

  return (
    <div className="space-y-16">
      {/* 1. Editorial Hero & Prominent Discovery */}
      <section className="grid items-stretch gap-10 border-b border-ink/10 pb-12 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-ink-subtle uppercase">
              Perpustakaan Digital · {totalCount} Karya Terindeks
            </p>
            <h1 className="mt-4 text-balance font-serif text-3xl font-medium leading-[1.15] text-ink sm:text-4xl lg:text-[2.85rem]">
              Khazanah Pemikiran, Tausiyah & Manajemen Pendidikan Islam
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
              {profile?.tagline ||
                'Himpunan artikel ilmiah, monograf PDF, dan materi presentasi karya Dr. H. Muhammad Fakih Khusni untuk eksplorasi dan bacaan mendalam.'}
            </p>
          </div>

          {/* Prominent Hero Search Bar with Live Autocomplete + Quick Filters */}
          <div className="glass-surface mt-8 rounded-2xl p-4 sm:p-5">
            <SearchAutocomplete
              inputId="hero-search-input"
              value={searchQuery}
              onChange={setSearchQuery}
              onSubmit={handleSearch}
              collections={allCollections}
              submitLabel="Telusuri Katalog"
            />

            {/* Quick Format & Category Filters */}
            <div className="mt-4 space-y-2 border-t border-ink/8 pt-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1.5 text-xs font-medium text-ink-subtle">Format:</span>
                {JENIS_LIST.slice(0, 4).map(([key, meta]) => {
                  const active = quickFormat === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setQuickFormat(active ? '' : key)}
                      className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all sm:min-h-0 sm:px-2.5 sm:py-1 ${
                        active
                          ? 'glass-btn-primary'
                          : 'glass-chip text-ink-muted hover:bg-white/80 hover:text-ink'
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
              {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1.5 text-xs font-medium text-ink-subtle">Topik:</span>
                  {categories.slice(0, 4).map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/koleksi?kategori=${cat.slug}`}
                      className="inline-flex min-h-[36px] items-center rounded-xl px-2.5 py-1 text-xs font-medium text-emerald whitespace-nowrap transition-colors hover:bg-emerald-tint sm:min-h-0"
                    >
                      {cat.nama}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Editorial Study Frame */}
        <figure className="flex flex-col lg:col-span-5">
          <div className="glass-surface relative flex-1 rounded-2xl p-2 min-h-[260px]">
            <div className="h-full w-full overflow-hidden rounded-xl">
              <img
                src="/src/assets/images/editorial_reading_study_1796054681229.jpg"
                alt="Meja studi dan koleksi pustaka dalam cahaya pagi"
                referrerPolicy="no-referrer"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
          <figcaption className="mt-2.5 font-serif text-xs italic text-ink-subtle">
            Fig. 1 — Ruang baca & arsip literasi Dr. H. Muhammad Fakih Khusni, Wonosobo.
          </figcaption>
        </figure>
      </section>

      {/* 2. Lanjutkan Membaca (Continue Reading Shelf) */}
      {continueReading.length > 0 && (
        <section aria-labelledby="continue-reading-heading">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <div>
              <h2 id="continue-reading-heading" className="font-serif text-2xl font-medium text-ink">
                Lanjutkan Membaca
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Rekam jejak bacaan terakhir Anda tersimpan otomatis di peramban ini.
              </p>
            </div>
            <Link
              href="/daftar-baca?tab=riwayat"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald whitespace-nowrap hover:underline"
            >
              Kelola riwayat
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {continueReading.slice(0, 3).map((item) => (
              <div
                key={item.slug}
                className="glass-card flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
                    <span>
                      {JENIS[item.jenis]?.label || 'Karya'}
                      {item.categoryNama ? ` · ${item.categoryNama}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeProgress(item.slug)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-subtle transition-colors hover:bg-white/75 hover:text-ink sm:h-8 sm:w-8"
                      aria-label={`Hapus '${item.judul}' dari riwayat baca`}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-medium leading-snug text-ink line-clamp-2">
                    <Link href={`/koleksi/${item.slug}`} className="hover:text-emerald transition-colors">
                      {item.judul}
                    </Link>
                  </h3>
                </div>

                <div className="mt-5">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-ink-muted tabular-nums">
                    <span>Progres bacaan</span>
                    <span className="font-medium text-emerald">{item.progressPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                    <div
                      className="h-full bg-emerald transition-all"
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-ink-subtle">
                    <span>Dibuka {tanggal(item.updatedAt)}</span>
                    <Link
                      href={`/koleksi/${item.slug}`}
                      className="font-semibold text-emerald hover:underline"
                    >
                      Lanjutkan
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Rak Pilihan Kurator (Curated Shelf) */}
      {featured.length > 0 && (
        <section aria-labelledby="curated-shelf-heading">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-4">
            <div>
              <p className="text-xs font-medium tracking-[0.12em] text-ink-subtle uppercase">
                Rekomendasi Terkurasi
              </p>
              <h2 id="curated-shelf-heading" className="mt-1 font-serif text-2xl font-medium text-ink sm:text-3xl">
                Rak Pilihan Kurator
              </h2>
            </div>
            <Link
              href="/koleksi"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald whitespace-nowrap hover:underline"
            >
              Jelajahi seluruh katalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((col) => (
              <CollectionCard key={col.id} collection={col} showCover />
            ))}
          </div>
        </section>
      )}

      {/* 4. Kategori Indeks & Koleksi Terbaru */}
      <section aria-labelledby="latest-collections-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="latest-collections-heading" className="font-serif text-2xl font-medium text-ink sm:text-3xl">
              Karya Terbaru di Katalog
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Telusuri menurut topik kajian atau buka langsung naskah terbaru.
            </p>
          </div>
          <Link
            href="/daftar-baca"
            className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-emerald transition-colors"
          >
            <BookMarked className="h-4 w-4" aria-hidden="true" />
            Buka Daftar Baca & Catatan
          </Link>
        </div>

        {/* Clean editorial glass category bar (interactive filter links) */}
        {categories.length > 0 && (
          <div className="glass-surface mb-7 flex flex-wrap items-center gap-2 rounded-2xl px-4 py-3">
            <Link
              href="/koleksi"
              className="glass-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all"
            >
              Semua Topik
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/koleksi?kategori=${cat.slug}`}
                className="glass-chip rounded-xl px-3.5 py-1.5 text-xs font-medium text-ink-muted whitespace-nowrap transition-all hover:bg-white/85 hover:text-emerald"
              >
                {cat.nama}
              </Link>
            ))}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {latest.map((col) => (
            <CollectionCard key={col.id} collection={col} />
          ))}
        </div>
      </section>

      {/* 5. Profil Penulis Spotlight */}
      {profile && (
        <section className="glass-surface grid items-center gap-8 rounded-2xl p-6 sm:p-8 lg:grid-cols-[13rem_1fr] lg:p-10">
          <div className="mx-auto w-44 overflow-hidden rounded-xl border border-white/80 bg-white/50 shadow-sm sm:w-52 lg:mx-0">
            <img
              src={profile.foto_url || '/assets/aistudio/WhatsApp_Image_2026-12-01_at_09.34.03_e9a7eba0.jpeg'}
              alt={profile.nama}
              referrerPolicy="no-referrer"
              className="aspect-[3/4] w-full object-cover object-top"
            />
          </div>
          <div>
            <p className="text-xs font-medium tracking-[0.12em] text-ink-subtle uppercase">
              Profil Penulis & Pengasuh Pustaka
            </p>
            <h2 className="mt-2 font-serif text-2xl font-medium text-ink sm:text-3xl">
              {profile.nama}
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">
              {profile.ringkasan}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                href="/tentang"
                className="glass-chip inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-ink transition-all hover:bg-white/85 hover:text-emerald"
              >
                Baca Biografi Lengkap
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/koleksi"
                className="text-sm font-medium text-emerald hover:underline"
              >
                Lihat seluruh {totalCount} karya
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
