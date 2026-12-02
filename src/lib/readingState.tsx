import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Collection, ReadingNote, ReadingProgressItem } from '../types';

const STORAGE_KEY_SAVED = 'fakih_library_saved_v1';
const STORAGE_KEY_PROGRESS = 'fakih_library_progress_v1';
const STORAGE_KEY_NOTES = 'fakih_library_notes_v1';

interface ReadingContextValue {
  savedSlugs: string[];
  continueReading: ReadingProgressItem[];
  notes: ReadingNote[];
  isSaved: (slug: string) => boolean;
  toggleSaved: (slug: string) => void;
  recordProgress: (collection: Collection, progressPercent: number) => void;
  removeProgress: (slug: string) => void;
  addNote: (collection: Pick<Collection, 'slug' | 'judul'>, content: string, quote?: string) => void;
  updateNote: (id: string, content: string) => void;
  deleteNote: (id: string) => void;
  getNotesForSlug: (slug: string) => ReadingNote[];
}

const ReadingContext = createContext<ReadingContextValue | null>(null);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function ReadingProvider({ children }: { children: React.ReactNode }) {
  const [savedSlugs, setSavedSlugs] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEY_SAVED, []),
  );
  const [continueReading, setContinueReading] = useState<ReadingProgressItem[]>(() =>
    readStorage<ReadingProgressItem[]>(STORAGE_KEY_PROGRESS, []),
  );
  const [notes, setNotes] = useState<ReadingNote[]>(() =>
    readStorage<ReadingNote[]>(STORAGE_KEY_NOTES, []),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(savedSlugs));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedSlugs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(continueReading));
    } catch {
      // Ignore storage quota errors
    }
  }, [continueReading]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_NOTES, JSON.stringify(notes));
    } catch {
      // Ignore storage quota errors
    }
  }, [notes]);

  const isSaved = useCallback((slug: string) => savedSlugs.includes(slug), [savedSlugs]);

  const toggleSaved = useCallback((slug: string) => {
    setSavedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [slug, ...prev],
    );
  }, []);

  const recordProgress = useCallback((collection: Collection, progressPercent: number) => {
    const clamped = Math.max(5, Math.min(100, Math.round(progressPercent)));
    const now = new Date().toISOString();
    setContinueReading((prev) => {
      const existing = prev.find((p) => p.slug === collection.slug);
      const nextPercent = existing ? Math.max(existing.progressPercent, clamped) : clamped;
      const entry: ReadingProgressItem = {
        slug: collection.slug,
        judul: collection.judul,
        jenis: collection.jenis,
        categoryNama: collection.categories?.nama || collection.category_nama || null,
        coverUrl: collection.cover_url || null,
        progressPercent: nextPercent,
        updatedAt: now,
      };
      const rest = prev.filter((p) => p.slug !== collection.slug);
      return [entry, ...rest].slice(0, 12);
    });
  }, []);

  const removeProgress = useCallback((slug: string) => {
    setContinueReading((prev) => prev.filter((p) => p.slug !== slug));
  }, []);

  const addNote = useCallback(
    (collection: Pick<Collection, 'slug' | 'judul'>, content: string, quote?: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      const note: ReadingNote = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        slug: collection.slug,
        judul: collection.judul,
        quote: quote?.trim() || undefined,
        content: trimmed,
        createdAt: now,
        updatedAt: now,
      };
      setNotes((prev) => [note, ...prev]);
    },
    [],
  );

  const updateNote = useCallback((id: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, content: trimmed, updatedAt: now } : n)),
    );
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const getNotesForSlug = useCallback(
    (slug: string) => notes.filter((n) => n.slug === slug),
    [notes],
  );

  return (
    <ReadingContext.Provider
      value={{
        savedSlugs,
        continueReading,
        notes,
        isSaved,
        toggleSaved,
        recordProgress,
        removeProgress,
        addNote,
        updateNote,
        deleteNote,
        getNotesForSlug,
      }}
    >
      {children}
    </ReadingContext.Provider>
  );
}

export function useReadingSpace() {
  const ctx = useContext(ReadingContext);
  if (!ctx) throw new Error('useReadingSpace must be used inside ReadingProvider');
  return ctx;
}
