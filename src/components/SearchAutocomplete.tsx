import { ArrowRight, Search, X } from 'lucide-react';
import React, { useEffect, useId, useRef, useState } from 'react';
import { JENIS, nomorPanggil } from '../lib/catalog';
import { useRouter } from '../lib/router';
import type { Collection } from '../types';

interface SearchAutocompleteProps {
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit: (query: string) => void;
  collections: Collection[];
  placeholder?: string;
  ariaLabel?: string;
  submitLabel?: string;
  inputId?: string;
}

export default function SearchAutocomplete({
  value,
  onChange,
  onSubmit,
  collections,
  placeholder = 'Cari judul, tema, atau no. panggil…',
  ariaLabel = 'Cari koleksi perpustakaan',
  submitLabel,
  inputId,
}: SearchAutocompleteProps) {
  const { navigate } = useRouter();
  const generatedId = useId();
  const listboxId = `${generatedId}-listbox`;
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState(value);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(value);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const normalized = debouncedQuery.trim().toLowerCase();
  const predictions =
    normalized.length >= 2
      ? collections
          .filter((item) => {
            const hay = [
              item.judul,
              item.deskripsi || '',
              item.categories?.nama || item.category_nama || '',
              nomorPanggil(item),
            ]
              .join(' ')
              .toLowerCase();
            return hay.includes(normalized);
          })
          .slice(0, 5)
      : [];

  const showDropdown = open && normalized.length >= 2;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || predictions.length === 0) {
      if (e.key === 'Escape') setOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % predictions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? predictions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && predictions[activeIndex]) {
      e.preventDefault();
      setOpen(false);
      navigate(`/koleksi/${predictions[activeIndex].slug}`);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOpen(false);
    onSubmit(value);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleFormSubmit} className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-activedescendant={
              activeIndex >= 0 && predictions[activeIndex]
                ? `${listboxId}-opt-${activeIndex}`
                : undefined
            }
            value={value}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              onChange(e.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label={ariaLabel}
            className="glass-input h-11 w-full rounded-xl pr-9 pl-10 text-sm text-ink placeholder:text-ink-subtle focus-visible:border-emerald focus-visible:ring-2 focus-visible:ring-emerald/30 focus-visible:outline-none"
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              aria-label="Bersihkan kata kunci pencarian"
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-subtle hover:bg-white/75 hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        {submitLabel && (
          <button
            type="submit"
            className="glass-btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold whitespace-nowrap shrink-0 transition-all"
          >
            {submitLabel}
          </button>
        )}
      </form>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Saran koleksi yang cocok"
          className="glass-surface-strong absolute right-0 left-0 z-40 mt-2 overflow-hidden rounded-2xl"
        >
          {predictions.length > 0 ? (
            <>
              <ul className="divide-y divide-ink/8">
                {predictions.map((item, idx) => {
                  const isHighlighted = idx === activeIndex;
                  const jenisLabel = JENIS[item.jenis]?.label || 'Karya';
                  const catName = item.categories?.nama || item.category_nama;
                  return (
                    <li
                      key={item.id}
                      id={`${listboxId}-opt-${idx}`}
                      role="option"
                      aria-selected={isHighlighted}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          navigate(`/koleksi/${item.slug}`);
                        }}
                        className={`flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors ${
                          isHighlighted ? 'bg-emerald-tint' : 'hover:bg-white/70'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-serif text-base font-semibold text-ink">
                            {item.judul}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-subtle">
                            <span className="font-mono">{nomorPanggil(item)}</span> · {jenisLabel}
                            {catName ? ` · ${catName}` : ''}
                          </p>
                        </div>
                        <ArrowRight
                          className="mt-1 h-4 w-4 shrink-0 text-emerald"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSubmit(value);
                }}
                className="flex w-full items-center justify-between border-t border-white/70 bg-white/55 px-4 py-2.5 text-xs font-semibold text-emerald hover:bg-white/80"
              >
                <span>Lihat seluruh hasil pencarian untuk “{value.trim()}”</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          ) : (
            <div className="px-4 py-3 text-xs text-ink-muted">
              Tidak ada saran langsung untuk “{value.trim()}”. Tekan Enter untuk melihat semua opsi filter.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
