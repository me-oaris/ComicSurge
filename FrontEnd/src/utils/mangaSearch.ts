import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { MangaSuggestion } from '@/types/manga';

const CACHE_LIMIT = 40;
const autocompleteCache = new Map<string, MangaSuggestion[]>();

function getCached(key: string): MangaSuggestion[] | undefined {
  const val = autocompleteCache.get(key);
  if (val !== undefined) {
    autocompleteCache.delete(key);
    autocompleteCache.set(key, val);
  }
  return val;
}

function setCached(key: string, value: MangaSuggestion[]) {
  if (autocompleteCache.has(key)) {
    autocompleteCache.delete(key);
  }
  autocompleteCache.set(key, value);
  if (autocompleteCache.size > CACHE_LIMIT) {
    const firstKey = autocompleteCache.keys().next().value;
    if (firstKey !== undefined) {
      autocompleteCache.delete(firstKey);
    }
  }
}

export const useMangaSearch = (showAdult: boolean = false) => {
  const [suggestions, setSuggestions] = useState<MangaSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const search = useCallback(
    (query: string, limit: number = 8, debounceMs: number = 180) => {
      const trimmed = query.trim();

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }

      if (trimmed.length < 2) {
        setSuggestions([]);
        setIsLoading(false);
        setError(null);
        return;
      }

      const cacheKey = `${trimmed.toLowerCase()}|${limit}|${showAdult ? '1' : '0'}`;
      const cached = getCached(cacheKey);
      if (cached) {
        setSuggestions(cached);
        setIsLoading(false);
        setError(null);
        return;
      }

      setIsLoading(true);
      timeoutRef.current = setTimeout(async () => {
        const controller = new AbortController();
        abortRef.current = controller;
        try {
          setError(null);
          const data = await api.autocomplete(trimmed, limit, showAdult, controller.signal);
          const list = Array.isArray(data.suggestions) ? data.suggestions : [];
          setCached(cacheKey, list);
          setSuggestions(list);
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
          setError(err instanceof Error ? err : new Error(String(err)));
          setSuggestions([]);
        } finally {
          if (abortRef.current === controller) {
            setIsLoading(false);
            abortRef.current = null;
          }
        }
      }, debounceMs);
    },
    [showAdult]
  );

  const clearSuggestions = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setSuggestions([]);
    setIsLoading(false);
  }, []);

  return {
    search,
    suggestions,
    isLoading,
    error,
    clearSuggestions,
  };
};
