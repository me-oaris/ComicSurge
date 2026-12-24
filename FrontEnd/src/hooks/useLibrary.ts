'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Comic, LibraryEntry, ReadingStatus } from '@/types/manga';

const LIBRARY_KEY = 'comicsurge-library-v1';
const HIDDEN_KEY = 'comicsurge-hidden-v1';
const FEEDBACK_KEY = 'comicsurge-feedback-v1';
const RECENT_KEY = 'comicsurge-recent-searches-v1';
const MAX_RECENT = 8;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or private mode errors
  }
}

export function useLibrary() {
  const [library, setLibrary] = useState<Record<number, LibraryEntry>>({});
  const [hiddenIds, setHiddenIds] = useState<number[]>([]);
  const [feedbackMap, setFeedbackMap] = useState<Record<number, 'good' | 'bad'>>({});
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setLibrary(safeRead<Record<number, LibraryEntry>>(LIBRARY_KEY, {}));
    setHiddenIds(safeRead<number[]>(HIDDEN_KEY, []));
    setFeedbackMap(safeRead<Record<number, 'good' | 'bad'>>(FEEDBACK_KEY, {}));
    setRecentSearches(safeRead<string[]>(RECENT_KEY, []));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) safeWrite(LIBRARY_KEY, library);
  }, [library, hydrated]);

  useEffect(() => {
    if (hydrated) safeWrite(HIDDEN_KEY, hiddenIds);
  }, [hiddenIds, hydrated]);

  useEffect(() => {
    if (hydrated) safeWrite(FEEDBACK_KEY, feedbackMap);
  }, [feedbackMap, hydrated]);

  useEffect(() => {
    if (hydrated) safeWrite(RECENT_KEY, recentSearches);
  }, [recentSearches, hydrated]);

  const setStatus = useCallback((comic: Comic, status: ReadingStatus | undefined) => {
    setLibrary((prev) => {
      const existing = prev[comic.id];
      const favorite = existing?.favorite ?? false;
      if (!status && !favorite) {
        const next = { ...prev };
        delete next[comic.id];
        return next;
      }
      return {
        ...prev,
        [comic.id]: {
          comic: { ...comic },
          status,
          favorite,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const toggleFavorite = useCallback((comic: Comic) => {
    setLibrary((prev) => {
      const existing = prev[comic.id];
      const nextFav = !(existing?.favorite ?? false);
      const status = existing?.status;
      if (!nextFav && !status) {
        const next = { ...prev };
        delete next[comic.id];
        return next;
      }
      return {
        ...prev,
        [comic.id]: {
          comic: { ...comic },
          status,
          favorite: nextFav,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const removeFromLibrary = useCallback((mangaId: number) => {
    setLibrary((prev) => {
      if (!(mangaId in prev)) return prev;
      const next = { ...prev };
      delete next[mangaId];
      return next;
    });
  }, []);

  const hideManga = useCallback((mangaId: number) => {
    setHiddenIds((prev) => (prev.includes(mangaId) ? prev : [...prev, mangaId]));
  }, []);

  const unhideManga = useCallback((mangaId: number) => {
    setHiddenIds((prev) => prev.filter((id) => id !== mangaId));
  }, []);

  const clearHidden = useCallback(() => {
    setHiddenIds([]);
  }, []);

  const setFeedback = useCallback((mangaId: number, value: 'good' | 'bad') => {
    setFeedbackMap((prev) => ({ ...prev, [mangaId]: value }));
  }, []);

  const addRecentSearch = useCallback((query: string) => {
    const cleaned = query.trim();
    if (!cleaned) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase());
      return [cleaned, ...filtered].slice(0, MAX_RECENT);
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const exportLibraryJson = useCallback(() => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      library,
      hiddenIds,
      feedbackMap,
    };
    return JSON.stringify(payload, null, 2);
  }, [library, hiddenIds, feedbackMap]);

  const importLibraryJson = useCallback((rawJson: string): { ok: boolean; count: number; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object' || !parsed.library || typeof parsed.library !== 'object') {
        return { ok: false, count: 0, error: 'Invalid library file format.' };
      }
      const nextLibrary = parsed.library as Record<number, LibraryEntry>;
      setLibrary(nextLibrary);
      if (Array.isArray(parsed.hiddenIds)) {
        setHiddenIds(parsed.hiddenIds.filter((n: unknown) => typeof n === 'number'));
      }
      if (parsed.feedbackMap && typeof parsed.feedbackMap === 'object') {
        setFeedbackMap(parsed.feedbackMap as Record<number, 'good' | 'bad'>);
      }
      return { ok: true, count: Object.keys(nextLibrary).length };
    } catch {
      return { ok: false, count: 0, error: 'Could not parse JSON file.' };
    }
  }, []);

  const libraryEntries = useMemo(
    () =>
      Object.values(library).sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    [library]
  );

  const positiveTasteIds = useMemo(() => {
    const ids = new Set<number>();
    for (const entry of Object.values(library)) {
      if (entry.favorite || entry.status === 'completed' || entry.status === 'reading') {
        ids.add(entry.comic.id);
      }
    }
    for (const [idStr, val] of Object.entries(feedbackMap)) {
      if (val === 'good') ids.add(Number(idStr));
    }
    return Array.from(ids);
  }, [library, feedbackMap]);

  const negativeTasteIds = useMemo(() => {
    const ids = new Set<number>(hiddenIds);
    for (const [idStr, val] of Object.entries(feedbackMap)) {
      if (val === 'bad') ids.add(Number(idStr));
    }
    return Array.from(ids);
  }, [hiddenIds, feedbackMap]);

  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  return {
    library,
    libraryEntries,
    libraryCount: libraryEntries.length,
    hiddenIds,
    hiddenSet,
    feedbackMap,
    recentSearches,
    positiveTasteIds,
    negativeTasteIds,
    setStatus,
    toggleFavorite,
    removeFromLibrary,
    hideManga,
    unhideManga,
    clearHidden,
    setFeedback,
    addRecentSearch,
    clearRecentSearches,
    exportLibraryJson,
    importLibraryJson,
  };
}
