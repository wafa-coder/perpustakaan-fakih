import { LayoutGrid, List, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import CollectionCard from '../components/CollectionCard';
import SearchAutocomplete from '../components/SearchAutocomplete';
import { fetchCollections } from '../lib/api';
import {
  extractYears,
  filterAndSortCollections,
  JENIS,
  JENIS_LIST,
  paginateItems,
} from '../lib/catalog';
import { useRouter } from '../lib/router';
import type { AccessFilter, Category, Collection, JenisKey, SortOption } from '../types';

const PER_PAGE = 9;
const SEARCH_SUGGESTIONS = ['Moderasi Beragama', 'Pendidikan Islam', 'Tausiyah', 'Haji'];

export default function CatalogPage() {
  const { search, navigate } = useRouter();
  const initialParams = useMemo(() => new URLSearchParams(search), [search]);

  const [queryText, setQueryText] = useState(initialParams.get('q') || '');
  const [kategori, setKategori] = useState(initialParams.get('kategori') || '');
  const [jenis, setJenis] = useState<JenisKey | ''>(
    (initialParams.get('jenis') as JenisKey) || '',
  );
  const [tahun, setTahun] = useState<number | null>(() => {
    const raw = Number(initialParams.get('tahun'));
    return Number.isFinite(raw) && raw > 1900 ? raw : null;
  });
  const [akses, setAkses] = useState<AccessFilter>(
    (initialParams.get('akses') as AccessFilter) || 'semua',
  );
  const [sort, setSort] = useState<SortOption>(
    (initialParams.get('sort') as SortOption) || 'terbaru',
  );
  const [page, setPage] = useState(Math.max(1, Number(initialParams.get('halaman')) || 1));
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [allCollections, setAllCollections] = useState<Collection[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sync URL query changes when navigating via header/home links
  useEffect(() => {
    const sp = new URLSearchParams(search);
    setQueryText(sp.get('q') || '');
    setKategori(sp.get('kategori') || '');
    const j = sp.get('jenis') || '';
    setJenis(j && JENIS[j as JenisKey] ? (j as JenisKey) : '');
    const t = Number(sp.get('tahun'));
    setTahun(Number.isFinite(t) && t > 1900 ? t : null);
    const a = sp.get('akses');
    setAkses(a === 'baca-penuh' || a === 'unduhan' ? a : 'semua');
    const s = sp.get('sort');
    setSort(s === 'terpopuler' || s === 'judul' ? s : 'terbaru');
    setPage(Math.max(1, Number(sp.get('halaman')) || 1));
  }, [search]);

  useEffect(() => {
    let active = true;
    fetchCollections()
      .then((res) => {
        if (!active) return;
        setAllCollections(res.collections);
        setCategories(res.categories);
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

  const syncUrl = (next: {
    q?: string;
    kategori?: string;
    jenis?: JenisKey | '';
    tahun?: number | null;
    akses?: AccessFilter;
    sort?: SortOption;
    halaman?: number;
  }) => {
    const sp = new URLSearchParams();
    const nq = next.q !== undefined ? next.q : queryText;
    const nk = next.kategori !== undefined ? next.kategori : kategori;
    const nj = next.jenis !== undefined ? next.jenis : jenis;
    const nt = next.tahun !== undefined ? next.tahun : tahun;
    const na = next.akses !== undefined ? next.akses : akses;
    const ns = next.sort !== undefined ? next.sort : sort;
    const np = next.halaman !== undefined ? next.halaman : 1;

    if (nq.trim()) sp.set('q', nq.trim());
    if (nk) sp.set('kategori', nk);
    if (nj) sp.set('jenis', nj);
    if (nt) sp.set('tahun', String(nt));
    if (na && na !== 'semua') sp.set('akses', na);
    if (ns && ns !== 'terbaru') sp.set('sort', ns);
    if (np > 1) sp.set('halaman', String(np));

    const qs = sp.toString();
    navigate(`/koleksi${qs ? `?${qs}` : ''}`, { replace: true });
  };

  const availableYears = useMemo(() => extractYears(allCollections), [allCollections]);

  const filtered = useMemo(
    () =>
      filterAndSortCollections(allCollections, {
        search: queryText,
        categorySlug: kategori,
        jenis,
        tahun,
        akses,
        sort,
      }),
    [allCollections, queryText, kategori, jenis, tahun, akses, sort],
  );

  const paged = useMemo(() => paginateItems(filtered, page, PER_PAGE), [filtered, page]);

  const hasActiveFilter = Boolean(
    queryText.trim() || kategori || jenis || tahun || akses !== 'semua',
  );

  const resetFilters = () => {
    setQueryText('');
    setKategori('');
    setJenis('');
    setTahun(null);
    setAkses('semua');
    setSort('terbaru');
    setPage(1);
    navigate('/koleksi', { replace: true });
  };

  const applySuggestion = (term: string) => {
    setQueryText(term);
    setKategori('');
    setJenis('');
    setTahun(null);
    setAkses('semua');
    setPage(1);
    syncUrl({
      q: term,
      kategori: '',
      jenis: '',
      tahun: null,
      akses: 'semua',
      halaman: 1,
    });
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-ink/10 pb-6">
        <p className="text-xs font-medium tracking-[0.12em] text-ink-subtle uppercase">
          Indeks & Pencarian Koleksi
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl">
          Katalog Perpustakaan
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Temukan artikel, naskah PDF, materi presentasi, dan dokumen kajian berdasarkan kategori, format, tahun terbit, serta ketersediaan akses.
        </p>
      </header>

      {/* Search & Multi-Facet Filter Bar */}
      <section className="glass-surface space-y-4 rounded-2xl p-5" aria-label="Filter katalog">
        <div className="grid gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <SearchAutocomplete
            inputId="catalog-search-input"
            value={queryText}
            onChange={(nextVal) => {
              setQueryText(nextVal);
              setPage(1);
            }}
            onSubmit={(submittedQuery) => {
              setPage(1);
              syncUrl({ q: submittedQuery, halaman: 1 });
            }}
            collections={allCollections}
            placeholder="Cari judul, deskripsi, atau nomor panggil…"
            ariaLabel="Kata kunci katalog"
          />

          <select
            value={kategori}
            onChange={(e) => {
              const val = e.target.value;
              setKategori(val);
              setPage(1);
              syncUrl({ kategori: val, halaman: 1 });
            }}
            aria-label="Filter kategori"
            className="glass-input h-11 rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.nama}
              </option>
            ))}
          </select>

          <select
            value={tahun ?? ''}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : null;
              setTahun(val);
              setPage(1);
              syncUrl({ tahun: val, halaman: 1 });
            }}
            aria-label="Filter tahun"
            className="glass-input h-11 rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          >
            <option value="">Semua Tahun</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>
                Tahun {y}
              </option>
            ))}
          </select>

          <select
            value={akses}
            onChange={(e) => {
              const val = e.target.value as AccessFilter;
              setAkses(val);
              setPage(1);
              syncUrl({ akses: val, halaman: 1 });
            }}
            aria-label="Filter status akses"
            className="glass-input h-11 rounded-xl px-3 text-sm text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          >
            <option value="semua">Semua Akses</option>
            <option value="baca-penuh">Bacaan Penuh Daring</option>
            <option value="unduhan">Memuat Berkas Unduhan</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setPage(1);
              syncUrl({ q: queryText, halaman: 1 });
            }}
            className="glass-btn-primary h-11 rounded-xl px-5 text-sm font-semibold whitespace-nowrap transition-all"
          >
            Terapkan
          </button>
        </div>

        {/* Format Quick Tabs & Sort/View Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/8 pt-4">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter format koleksi">
            <button
              type="button"
              aria-pressed={jenis === ''}
              onClick={() => {
                setJenis('');
                setPage(1);
                syncUrl({ jenis: '', halaman: 1 });
              }}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all sm:min-h-0 ${
                jenis === ''
                  ? 'glass-btn-primary'
                  : 'glass-chip text-ink-muted hover:bg-white/80 hover:text-ink'
              }`}
            >
              Semua Format
            </button>
            {JENIS_LIST.map(([key, meta]) => (
              <button
                key={key}
                type="button"
                aria-pressed={jenis === key}
                onClick={() => {
                  const nextJenis = jenis === key ? '' : key;
                  setJenis(nextJenis);
                  setPage(1);
                  syncUrl({ jenis: nextJenis, halaman: 1 });
                }}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all sm:min-h-0 ${
                  jenis === key
                    ? 'glass-btn-primary'
                    : 'glass-chip text-ink-muted hover:bg-white/80 hover:text-ink'
                }`}
              >
                {meta.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <select
              value={sort}
              onChange={(e) => {
                const val = e.target.value as SortOption;
                setSort(val);
                syncUrl({ sort: val, halaman: 1 });
              }}
              aria-label="Urutkan koleksi"
              className="glass-input h-10 rounded-xl px-3 text-xs font-medium text-ink focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none sm:h-9"
            >
              <option value="terbaru">Urutkan: Terbaru</option>
              <option value="terpopuler">Urutkan: Paling Banyak Dibaca</option>
              <option value="judul">Urutkan: Judul A–Z</option>
            </select>

            <div className="glass-chip flex items-center rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-lg transition-all sm:h-8 sm:w-8 ${
                  viewMode === 'grid' ? 'glass-btn-primary' : 'text-ink-muted hover:text-ink'
                }`}
                aria-label="Tampilan grid"
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-lg transition-all sm:h-8 sm:w-8 ${
                  viewMode === 'list' ? 'glass-btn-primary' : 'text-ink-muted hover:text-ink'
                }`}
                aria-label="Tampilan daftar"
                aria-pressed={viewMode === 'list'}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Results Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted">
        <p className="tabular-nums">
          Menampilkan <span className="font-semibold text-ink">{paged.total}</span> koleksi
          {hasActiveFilter ? ' sesuai filter' : ' dalam katalog'}
        </p>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Atur Ulang Filter
          </button>
        )}
      </div>

      {/* Results Grid / List */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="glass-surface h-52 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <div className="glass-surface rounded-2xl border-burgundy/30 p-8 text-center">
          <p className="text-sm text-burgundy">{error}</p>
        </div>
      ) : paged.items.length === 0 ? (
        <div className="glass-surface rounded-2xl px-6 py-12 text-center">
          <p className="font-serif text-xl font-medium text-ink">
            Tidak ditemukan koleksi yang cocok
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Coba telusuri salah satu topik berikut atau hapus filter yang aktif untuk melihat seluruh pustaka.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {SEARCH_SUGGESTIONS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => applySuggestion(term)}
                className="glass-chip min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-medium text-emerald transition-all hover:bg-white/85"
              >
                {term}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="glass-btn-primary mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold sm:min-h-0"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Tampilkan Semua Koleksi
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {paged.items.map((col) => (
            <CollectionCard key={col.id} collection={col} showCover />
          ))}
        </div>
      ) : (
        <div className="glass-surface rounded-2xl px-5">
          {paged.items.map((col) => (
            <CollectionCard key={col.id} collection={col} variant="list" />
          ))}
        </div>
      )}

      {/* Pagination */}
      {paged.totalPages > 1 && (
        <nav className="flex items-center justify-center gap-4 pt-4 text-sm" aria-label="Navigasi halaman katalog">
          <button
            type="button"
            disabled={paged.currentPage <= 1}
            onClick={() => {
              const p = paged.currentPage - 1;
              setPage(p);
              syncUrl({ halaman: p });
            }}
            className="glass-chip min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-ink transition-all hover:bg-white/85 disabled:opacity-40 sm:min-h-0"
          >
            Sebelumnya
          </button>
          <span className="text-xs text-ink-muted tabular-nums">
            Halaman {paged.currentPage} dari {paged.totalPages}
          </span>
          <button
            type="button"
            disabled={paged.currentPage >= paged.totalPages}
            onClick={() => {
              const p = paged.currentPage + 1;
              setPage(p);
              syncUrl({ halaman: p });
            }}
            className="glass-chip min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-ink transition-all hover:bg-white/85 disabled:opacity-40 sm:min-h-0"
          >
            Berikutnya
          </button>
        </nav>
      )}
    </div>
  );
}
