import { useEffect, useState, useCallback, useRef } from 'react';

interface MangaTitle {
  id: number;
  titles: {
    preferred: string;
    romaji: string;
    english: string;
    native: string;
    synonyms: string[];
  };
  image: string;
}

interface MangaSuggestion {
  id: number;
  title: string;
  cover: string;
  matchedOn?: string;
}

const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[\s\-_]+/g, '')
    .replace(/[^\w\s]/g, '');
};

class MangaSearchWorker {
  private mangaData: Record<string, MangaTitle> | null = null;
  private isLoading = false;
  private loadPromise: Promise<void> | null = null;

  constructor(private dataUrl: string = '/anilist_manga.json') {
    // Ensure we're using the correct path to the manga data file
    console.log('Using manga data URL:', this.dataUrl);
  }

  async loadData(): Promise<void> {
    if (this.mangaData !== null) return;
    if (this.loadPromise) return this.loadPromise;

    this.isLoading = true;
    this.loadPromise = fetch(this.dataUrl)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Failed to load manga data: ${response.status}`);
        }
        return response.json();
      })
      .then(data => {
        this.mangaData = data;
        this.isLoading = false;
      })
      .catch(error => {
        console.error('Error loading manga data:', error);
        this.isLoading = false;
        throw error;
      });

    return this.loadPromise;
  }

  private normalizedTitlesCache: Map<string, string> = new Map();
  private searchResultsCache: Map<string, MangaSuggestion[]> = new Map();
  private cacheSize = 20;
  
  private getNormalizedTitle(text: string): string {
    if (!text) return '';
    if (this.normalizedTitlesCache.has(text)) {
      return this.normalizedTitlesCache.get(text)!;
    }
    
    const normalized = normalizeText(text);
    this.normalizedTitlesCache.set(text, normalized);
    return normalized;
  }
  
  async search(query: string, limit: number = 5): Promise<MangaSuggestion[]> {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return [];
    
    const cacheKey = `${trimmedQuery}:${limit}`;
    if (this.searchResultsCache.has(cacheKey)) {
      return this.searchResultsCache.get(cacheKey)!;
    }
    
    try {
      await this.loadData();
      if (!this.mangaData) {
        throw new Error('Failed to load manga data');
      }

      const normalizedQuery = normalizeText(trimmedQuery);
      if (normalizedQuery.length < 2) return [];
      
      const results: Array<{ suggestion: MangaSuggestion; score: number }> = [];
      const processedIds = new Set<number>();

      const entries = Object.entries(this.mangaData);
      const chunkSize = 2000;
      
      const earlyExitThreshold = limit * 5;

      for (let i = 0; i < entries.length; i += chunkSize) {
        const chunk = entries.slice(i, i + chunkSize);
        
        for (const [, manga] of chunk) {
          if (processedIds.has(manga.id)) continue;
          
          const mangaTitle = manga.titles.preferred || manga.titles.english || manga.titles.romaji;
          
          const titleMatches = [
            { text: manga.titles.preferred, field: 'preferred', normalized: this.getNormalizedTitle(manga.titles.preferred) },
            { text: manga.titles.english, field: 'english', normalized: this.getNormalizedTitle(manga.titles.english) },
            { text: manga.titles.romaji, field: 'romaji', normalized: this.getNormalizedTitle(manga.titles.romaji) },
            { text: manga.titles.native, field: 'native', normalized: this.getNormalizedTitle(manga.titles.native) }
          ];
          
          if (results.length < earlyExitThreshold && manga.titles.synonyms.length > 0) {
            for (const syn of manga.titles.synonyms) {
              if (!syn) continue;
              titleMatches.push({ 
                text: syn, 
                field: 'synonym', 
                normalized: this.getNormalizedTitle(syn) 
              });
            }
          }

          for (const { text, field, normalized } of titleMatches) {
            if (!text || !normalized) continue;
            
            if (normalized.includes(normalizedQuery)) {
              let score = 0;
              
              if (normalized === normalizedQuery) {
                score = 100;
              } else if (normalized.startsWith(normalizedQuery)) {
                score = 90 - Math.min(10, (normalized.length - normalizedQuery.length) / 10);
              } else {
                const matchIndex = normalized.indexOf(normalizedQuery);
                score = 80 - Math.min(20, matchIndex / 5) - Math.min(10, (normalized.length - normalizedQuery.length) / 20);
              }
              
              if (field === 'preferred') score += 5;
              if (field === 'english') score += 3;
              
              results.push({
                suggestion: {
                  id: manga.id,
                  title: mangaTitle,
                  cover: manga.image,
                  matchedOn: text !== mangaTitle ? text : undefined
                },
                score
              });
              
              processedIds.add(manga.id);
              break;
            }
          }
        }

        if (results.length >= earlyExitThreshold) break;
      }

      const finalResults = results
        .sort((a, b) => b.score - a.score)
        .map(result => result.suggestion)
        .slice(0, limit);

      this.searchResultsCache.set(cacheKey, finalResults);
      
      if (this.searchResultsCache.size > this.cacheSize) {
        const firstKey = this.searchResultsCache.keys().next().value;
        if (firstKey !== undefined) {
          this.searchResultsCache.delete(firstKey);
        }
      }

      return finalResults;
    } catch (error) {
      console.error('Error searching manga:', error);
      return [];
    }
  }

  isDataLoaded(): boolean {
    return this.mangaData !== null;
  }

  isDataLoading(): boolean {
    return this.isLoading;
  }
}

// Singleton instance
let searchWorkerInstance: MangaSearchWorker | null = null;

export const getSearchWorker = (): MangaSearchWorker => {
  if (!searchWorkerInstance) {
    searchWorkerInstance = new MangaSearchWorker();
  }
  return searchWorkerInstance;
};

export const useMangaSearch = () => {
  const [suggestions, setSuggestions] = useState<MangaSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastQuery, setLastQuery] = useState<string>('');
  
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSearchRef = useRef<boolean>(false);

  const searchWorker = getSearchWorker();

  useEffect(() => {
    searchWorker.loadData().catch(err => {
      console.error('Failed to preload manga data:', err);
      setError(err);
    });
    
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const search = useCallback(
    (query: string, limit: number = 5, debounceMs: number = 300) => {
      const trimmedQuery = query.trim();
      
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = null;
      }
      
      if (!trimmedQuery) {
        setSuggestions([]);
        setIsLoading(false);
        setLastQuery('');
        return;
      }
      
      // Skip if the query is too short (less than 2 chars)
      if (trimmedQuery.length < 2) {
        return;
      }
      
      if (trimmedQuery === lastQuery) {
        return;
      }
      
      if (!pendingSearchRef.current) {
        setIsLoading(true);
      }
      
      pendingSearchRef.current = true;
      
      searchTimeoutRef.current = setTimeout(async () => {
        try {
          setLastQuery(trimmedQuery);
          setError(null);
          
          const results = await searchWorker.search(trimmedQuery, limit);
          setSuggestions(results);
        } catch (err) {
          console.error('Error searching manga:', err);
          setError(err instanceof Error ? err : new Error(String(err)));
          setSuggestions([]);
        } finally {
          setIsLoading(false);
          pendingSearchRef.current = false;
        }
      }, debounceMs);
    },
    [lastQuery]
  );

  return {
    search,
    suggestions,
    isLoading,
    error,
    isDataLoaded: searchWorker.isDataLoaded(),
    clearSuggestions: useCallback(() => {
      setSuggestions([]);
      setLastQuery('');
    }, [])
  };
};