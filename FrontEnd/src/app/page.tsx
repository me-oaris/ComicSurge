'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import BlendPanel from '@/components/BlendPanel';
import DiscoverSection from '@/components/DiscoverSection';
import ErrorBoundary from '@/components/ErrorBoundary';
import FilterBar from '@/components/FilterBar';
import GuideModal, { type GuideTab } from '@/components/GuideModal';
import Header from '@/components/Header';
import LibraryView from '@/components/LibraryView';
import MangaAutocomplete from '@/components/MangaAutocomplete';
import MangaCard from '@/components/MangaCard';
import MangaModal from '@/components/MangaModal';
import OnboardingModal, { type OnboardingResult } from '@/components/OnboardingModal';
import SkeletonGrid from '@/components/SkeletonGrid';
import { useLibrary } from '@/hooks/useLibrary';
import { useTheme } from '@/hooks/useTheme';
import { api } from '@/lib/api';
import { useMangaSearch } from '@/utils/mangaSearch';
import {
  DEFAULT_FILTERS,
  type Comic,
  type DiscoverResponse,
  type FilterOptions,
  type MangaSuggestion,
  type MoodPreset,
  type SearchFilters,
  type SearchMode,
  type SortOption,
} from '@/types/manga';

const PAGE_SIZE = 24;

function parseFiltersFromParams(params: URLSearchParams): SearchFilters {
  const genres = params.get('genres')?.split(',').filter(Boolean) ?? [];
  const excludeGenres = params.get('exclude')?.split(',').filter(Boolean) ?? [];
  const statuses = params.get('status')?.split(',').filter(Boolean) ?? [];
  const origin = params.get('origin') || 'All';
  const minScoreRaw = params.get('minScore');
  const maxChRaw = params.get('maxCh');
  const minChRaw = params.get('minCh');
  const sortRaw = params.get('sort') as SortOption | null;
  const sort: SortOption =
    sortRaw && ['relevance', 'score', 'popularity', 'newest'].includes(sortRaw)
      ? sortRaw
      : 'relevance';
  const showAdult = params.get('adult') === '1';

  return {
    genres,
    excludeGenres,
    statuses,
    origin,
    minAnilistScore: minScoreRaw ? Number(minScoreRaw) : null,
    maxChapters: maxChRaw ? Number(maxChRaw) : null,
    minChapters: minChRaw ? Number(minChRaw) : null,
    sort,
    showAdult,
  };
}

function ComicSurgeApp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isDark, mounted: themeMounted, toggleTheme } = useTheme();
  const {
    library,
    libraryEntries,
    libraryCount,
    hiddenIds,
    hiddenSet,
    feedbackMap,
    recentSearches,
    positiveTasteIds,
    negativeTasteIds,
    setStatus,
    toggleFavorite,
    hideManga,
    clearHidden,
    setFeedback,
    addRecentSearch,
    clearRecentSearches,
    exportLibraryJson,
    importLibraryJson,
  } = useLibrary();

  const [mode, setMode] = useState<SearchMode>('search');
  const [query, setQuery] = useState('');
  const [similarTitle, setSimilarTitle] = useState('');
  const [similarId, setSimilarId] = useState<number | null>(null);
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);

  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [discoverData, setDiscoverData] = useState<DiscoverResponse | null>(null);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);

  const [results, setResults] = useState<Comic[]>([]);
  const [baseComic, setBaseComic] = useState<Comic | null>(null);
  const [totalResults, setTotalResults] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [surpriseLoading, setSurpriseLoading] = useState(false);

  // Blend state
  const [positiveSeeds, setPositiveSeeds] = useState<MangaSuggestion[]>([]);
  const [negativeSeeds, setNegativeSeeds] = useState<MangaSuggestion[]>([]);
  const [blendVibe, setBlendVibe] = useState('');

  // Modal state
  const [selectedComic, setSelectedComic] = useState<Comic | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Onboarding, guide & search focus state
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [guideTab, setGuideTab] = useState<GuideTab>('formats');
  const [searchActive, setSearchActive] = useState(false);
  const [tailoredLabel, setTailoredLabel] = useState<string | null>(null);
  const hasAutoOpenedRef = useRef(false);
  const searchAreaRef = useRef<HTMLElement>(null);
  const searchTextareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    search: searchSuggestions,
    suggestions,
    isLoading: suggestionsLoading,
    clearSuggestions,
  } = useMangaSearch(filters.showAdult);

  const initializedRef = useRef(false);
  const lastActionRef = useRef<{ type: 'search' | 'similar' | 'blend'; query?: string; mangaId?: number | null; title?: string } | null>(null);

  const favoriteIds = useMemo(
    () => new Set(libraryEntries.filter((e) => e.favorite).map((e) => e.comic.id)),
    [libraryEntries]
  );

  const syncUrl = useCallback(
    (nextMode: SearchMode, nextQuery: string, nextSimilarTitle: string, nextSimilarId: number | null, nextFilters: SearchFilters) => {
      const p = new URLSearchParams();
      if (nextMode !== 'search') p.set('mode', nextMode);
      if (nextMode === 'search' && nextQuery.trim()) p.set('q', nextQuery.trim());
      if (nextMode === 'similar' && nextSimilarTitle.trim()) p.set('title', nextSimilarTitle.trim());
      if (nextMode === 'similar' && nextSimilarId) p.set('id', String(nextSimilarId));
      if (nextFilters.genres.length > 0) p.set('genres', nextFilters.genres.join(','));
      if (nextFilters.excludeGenres.length > 0) p.set('exclude', nextFilters.excludeGenres.join(','));
      if (nextFilters.statuses.length > 0) p.set('status', nextFilters.statuses.join(','));
      if (nextFilters.origin !== 'All') p.set('origin', nextFilters.origin);
      if (nextFilters.minAnilistScore) p.set('minScore', String(nextFilters.minAnilistScore));
      if (nextFilters.maxChapters) p.set('maxCh', String(nextFilters.maxChapters));
      if (nextFilters.minChapters) p.set('minCh', String(nextFilters.minChapters));
      if (nextFilters.sort !== 'relevance') p.set('sort', nextFilters.sort);
      if (nextFilters.showAdult) p.set('adult', '1');
      const qs = p.toString();
      router.replace(qs ? `/?${qs}` : '/', { scroll: false });
    },
    [router]
  );

  const loadDiscover = useCallback(async (showAdult: boolean) => {
    setDiscoverLoading(true);
    setDiscoverError(null);
    try {
      const data = await api.discover(showAdult, 12);
      setDiscoverData(data);
    } catch (err) {
      setDiscoverError(err instanceof Error ? err.message : 'Unable to reach backend API');
    } finally {
      setDiscoverLoading(false);
    }
  }, []);

  // Load filter metadata & discovery shelves
  useEffect(() => {
    api.filters().then(setFilterOptions).catch(() => {});
  }, []);

  useEffect(() => {
    loadDiscover(filters.showAdult);
  }, [filters.showAdult, loadDiscover]);

  const executeSearch = useCallback(
    async (
      searchQuery: string,
      activeFilters: SearchFilters,
      offset = 0,
      append = false,
      options?: { saveRecent?: boolean; autoRelax?: boolean }
    ) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
        setBaseComic(null);
        setHasSearched(true);
      }

      lastActionRef.current = { type: 'search', query: searchQuery };
      if (!append && options?.saveRecent !== false && searchQuery.trim()) {
        addRecentSearch(searchQuery.trim());
      }

      try {
        let finalFilters = activeFilters;
        let res = await api.recommend({
          query: searchQuery,
          filters: activeFilters,
          excludeIds: hiddenIds,
          offset,
          limit: PAGE_SIZE,
        });

        if (!append && options?.autoRelax && res.results.length === 0) {
          const tiers: SearchFilters[] = [
            { ...activeFilters, minAnilistScore: null },
            {
              ...activeFilters,
              minAnilistScore: null,
              maxChapters: null,
              minChapters: null,
              statuses: [],
            },
            {
              ...activeFilters,
              minAnilistScore: null,
              maxChapters: null,
              minChapters: null,
              statuses: [],
              genres: [],
            },
            {
              ...activeFilters,
              minAnilistScore: null,
              maxChapters: null,
              minChapters: null,
              statuses: [],
              genres: [],
              origin: 'All',
            },
          ];

          for (const candidate of tiers) {
            const retryRes = await api.recommend({
              query: searchQuery,
              filters: candidate,
              excludeIds: hiddenIds,
              offset: 0,
              limit: PAGE_SIZE,
            });
            if (retryRes.results.length > 0) {
              res = retryRes;
              finalFilters = candidate;
              break;
            }
          }

          if (finalFilters !== activeFilters) {
            setFilters(finalFilters);
            syncUrl('search', searchQuery, similarTitle, similarId, finalFilters);
          }
        }

        setResults((prev) => (append ? [...prev, ...res.results] : res.results));
        setTotalResults(res.total);
        setHasMore(res.has_more);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch recommendations');
        if (!append) {
          setResults([]);
          setTotalResults(0);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [addRecentSearch, hiddenIds, similarId, similarTitle, syncUrl]
  );

  const executeSimilar = useCallback(
    async (
      targetId: number | null,
      targetTitle: string,
      activeFilters: SearchFilters,
      offset = 0,
      append = false
    ) => {
      if (!targetId && !targetTitle.trim()) {
        setError('Please enter or pick a manga title first.');
        return;
      }

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
        setHasSearched(true);
      }

      lastActionRef.current = { type: 'similar', mangaId: targetId, title: targetTitle };

      try {
        const res = await api.similar({
          mangaId: targetId,
          title: targetTitle,
          filters: activeFilters,
          excludeIds: hiddenIds,
          offset,
          limit: PAGE_SIZE,
        });
        setBaseComic(res.base);
        setResults((prev) => (append ? [...prev, ...res.results] : res.results));
        setTotalResults(res.total);
        setHasMore(res.has_more);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Title not found');
        if (!append) {
          setBaseComic(null);
          setResults([]);
          setTotalResults(0);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [hiddenIds]
  );

  const executeBlend = useCallback(
    async (
      posIds: number[],
      negIds: number[],
      vibe: string,
      activeFilters: SearchFilters,
      offset = 0,
      append = false
    ) => {
      if (posIds.length === 0 && !vibe.trim()) {
        setError('Add at least one manga seed or describe a vibe.');
        return;
      }

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
        setBaseComic(null);
        setHasSearched(true);
      }

      lastActionRef.current = { type: 'blend' };

      try {
        const mergedNeg = Array.from(new Set([...negIds, ...hiddenIds]));
        const res = await api.blend({
          positiveIds: posIds,
          negativeIds: mergedNeg,
          query: vibe,
          filters: activeFilters,
          excludeIds: hiddenIds,
          offset,
          limit: PAGE_SIZE,
        });
        setResults((prev) => (append ? [...prev, ...res.results] : res.results));
        setTotalResults(res.total);
        setHasMore(res.has_more);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Blend failed');
        if (!append) {
          setResults([]);
          setTotalResults(0);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [hiddenIds]
  );

  // Hydrate initial state from URL params once
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const urlMode = (searchParams.get('mode') as SearchMode | null) || 'search';
    const validMode: SearchMode = ['search', 'similar', 'blend', 'library'].includes(urlMode)
      ? urlMode
      : 'search';
    const urlQuery = searchParams.get('q') || '';
    const urlTitle = searchParams.get('title') || '';
    const urlId = searchParams.get('id');
    const parsedId = urlId ? Number(urlId) : null;
    const parsedFilters = parseFiltersFromParams(searchParams);

    setMode(validMode);
    setQuery(urlQuery);
    setSimilarTitle(urlTitle);
    setSimilarId(parsedId);
    setFilters(parsedFilters);

    const hasActiveFilter =
      parsedFilters.genres.length > 0 ||
      parsedFilters.excludeGenres.length > 0 ||
      parsedFilters.statuses.length > 0 ||
      parsedFilters.origin !== 'All' ||
      parsedFilters.minAnilistScore !== null ||
      parsedFilters.maxChapters !== null ||
      parsedFilters.minChapters !== null;

    if (validMode === 'search' && (urlQuery || hasActiveFilter)) {
      executeSearch(urlQuery, parsedFilters, 0, false);
    } else if (validMode === 'similar' && (parsedId || urlTitle)) {
      executeSimilar(parsedId, urlTitle, parsedFilters, 0, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleModeChange = (nextMode: SearchMode) => {
    setMode(nextMode);
    setError(null);
    clearSuggestions();
    if (nextMode === 'library') {
      syncUrl(nextMode, query, similarTitle, similarId, filters);
    } else {
      syncUrl(nextMode, query, similarTitle, similarId, filters);
    }
  };

  const handleLogoClick = () => {
    setMode('search');
    setQuery('');
    setSimilarTitle('');
    setSimilarId(null);
    setFilters(DEFAULT_FILTERS);
    setResults([]);
    setBaseComic(null);
    setTotalResults(0);
    setHasMore(false);
    setHasSearched(false);
    setError(null);
    lastActionRef.current = null;
    router.replace('/', { scroll: false });
  };

  const handleFiltersChange = (nextFilters: SearchFilters) => {
    setFilters(nextFilters);
    syncUrl(mode, query, similarTitle, similarId, nextFilters);
    if (mode === 'search' && (hasSearched || query.trim() || nextFilters.genres.length > 0 || nextFilters.origin !== 'All' || nextFilters.statuses.length > 0 || nextFilters.minAnilistScore !== null || nextFilters.maxChapters !== null)) {
      executeSearch(query, nextFilters, 0, false);
    } else if (mode === 'similar' && hasSearched && (similarId || similarTitle.trim())) {
      executeSimilar(similarId, similarTitle, nextFilters, 0, false);
    } else if (mode === 'blend' && hasSearched && (positiveSeeds.length > 0 || blendVibe.trim())) {
      executeBlend(
        positiveSeeds.map((s) => s.id),
        negativeSeeds.map((s) => s.id),
        blendVibe,
        nextFilters,
        0,
        false
      );
    }
  };

  const handleResetFilters = () => {
    const reset = { ...DEFAULT_FILTERS, showAdult: filters.showAdult };
    handleFiltersChange(reset);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'search') {
      syncUrl('search', query, similarTitle, similarId, filters);
      executeSearch(query, filters, 0, false);
    } else if (mode === 'similar') {
      syncUrl('similar', query, similarTitle, similarId, filters);
      executeSimilar(similarId, similarTitle, filters, 0, false);
    }
  };

  const handleFindSimilarFromComic = useCallback(
    (comic: Comic) => {
      setMode('similar');
      setSimilarId(comic.id);
      setSimilarTitle(comic.title);
      clearSuggestions();
      syncUrl('similar', query, comic.title, comic.id, filters);
      executeSimilar(comic.id, comic.title, filters, 0, false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [clearSuggestions, executeSimilar, filters, query, syncUrl]
  );

  const handleAddToBlend = useCallback((comic: Comic) => {
    const suggestion: MangaSuggestion = {
      id: comic.id,
      title: comic.title,
      cover: comic.cover,
      year: comic.year,
      score: comic.averageScore,
      format: comic.format,
      origin: comic.origin,
    };
    setPositiveSeeds((prev) => {
      if (prev.some((s) => s.id === suggestion.id) || prev.length >= 5) return prev;
      return [...prev, suggestion];
    });
    setMode('blend');
  }, []);

  const handlePresetClick = (preset: MoodPreset) => {
    const nextFilters: SearchFilters = {
      ...DEFAULT_FILTERS,
      showAdult: filters.showAdult,
      genres: preset.filters?.genres ?? [],
      excludeGenres: preset.filters?.exclude_genres ?? [],
      statuses: preset.filters?.statuses ?? [],
      maxChapters: preset.filters?.max_chapters ?? null,
      minAnilistScore: preset.filters?.min_anilist_score ?? null,
      origin: preset.filters?.origin ?? 'All',
    };
    setMode('search');
    setQuery(preset.query);
    setFilters(nextFilters);
    syncUrl('search', preset.query, similarTitle, similarId, nextFilters);
    executeSearch(preset.query, nextFilters, 0, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenreClick = (genre: string) => {
    const nextFilters: SearchFilters = {
      ...filters,
      genres: filters.genres.includes(genre) ? filters.genres : [...filters.genres, genre],
    };
    setMode('search');
    setFilters(nextFilters);
    syncUrl('search', query, similarTitle, similarId, nextFilters);
    executeSearch(query, nextFilters, 0, false);
  };

  const handleSurpriseMe = async () => {
    setSurpriseLoading(true);
    try {
      const res = await api.randomManga({
        showAdult: filters.showAdult,
        origin: filters.origin,
        minScore: 72,
      });
      setSelectedComic(res.manga);
      setShowModal(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch a random manga.');
    } finally {
      setSurpriseLoading(false);
    }
  };

  const handleFeedback = async (comicId: number, value: 'good' | 'bad') => {
    setFeedback(comicId, value);
    try {
      await api.feedback(comicId, value);
    } catch {
      // Local feedback state is already saved
    }
  };

  const handleRecommendFromLibrary = () => {
    const favs = libraryEntries
      .filter((e) => e.favorite || e.status === 'completed' || e.status === 'reading')
      .slice(0, 5)
      .map((e) => ({
        id: e.comic.id,
        title: e.comic.title,
        cover: e.comic.cover,
        year: e.comic.year,
        score: e.comic.averageScore,
        format: e.comic.format,
        origin: e.comic.origin,
      }));
    setPositiveSeeds(favs);
    setMode('blend');
    executeBlend(positiveTasteIds, negativeTasteIds, '', filters, 0, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoadMore = () => {
    const nextOffset = results.length;
    if (mode === 'search') {
      executeSearch(query, filters, nextOffset, true);
    } else if (mode === 'similar') {
      executeSimilar(similarId, similarTitle, filters, nextOffset, true);
    } else if (mode === 'blend') {
      executeBlend(
        positiveSeeds.map((s) => s.id),
        negativeSeeds.map((s) => s.id),
        blendVibe,
        filters,
        nextOffset,
        true
      );
    }
  };

  const visibleResults = useMemo(
    () => results.filter((comic) => !hiddenSet.has(comic.id)),
    [results, hiddenSet]
  );

  const showDiscover = mode === 'search' && !hasSearched && !loading;

  const hasActiveFilters =
    filters.genres.length > 0 ||
    filters.excludeGenres.length > 0 ||
    filters.statuses.length > 0 ||
    filters.origin !== 'All' ||
    filters.minAnilistScore !== null ||
    filters.maxChapters !== null ||
    filters.minChapters !== null ||
    filters.sort !== 'relevance' ||
    filters.showAdult;

  const showControls = searchActive || hasSearched || mode !== 'search' || hasActiveFilters;

  // Collapse controls when clicking outside search area on clean landing
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchAreaRef.current && !searchAreaRef.current.contains(e.target as Node)) {
        if (!query.trim() && !hasSearched) {
          setSearchActive(false);
        }
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [query, hasSearched]);

  // Auto-resize search textarea so text is always completely visible
  useEffect(() => {
    const el = searchTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [query, mode]);

  // Auto-open onboarding once for first-time visitors (unless they landed on a shared search/mode URL)
  useEffect(() => {
    if (hasAutoOpenedRef.current) return;
    hasAutoOpenedRef.current = true;

    const hasUrlIntent =
      Boolean(searchParams.get('q')) ||
      Boolean(searchParams.get('mode')) ||
      Boolean(searchParams.get('title')) ||
      Boolean(searchParams.get('id'));
    if (hasUrlIntent) {
      document.documentElement.classList.remove('cs-onboarding-pending');
      return;
    }
    try {
      const done = localStorage.getItem('comicsurge-onboarded-v5');
      if (!done) {
        setShowOnboarding(true);
      } else {
        document.documentElement.classList.remove('cs-onboarding-pending');
      }
    } catch {
      document.documentElement.classList.remove('cs-onboarding-pending');
    }
  }, [searchParams]);

  const markOnboarded = useCallback(() => {
    document.documentElement.classList.remove('cs-onboarding-pending');
    try {
      localStorage.setItem('comicsurge-onboarded-v5', '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleOpenGuide = useCallback((tab: GuideTab = 'formats') => {
    setGuideTab(tab);
    setShowGuide(true);
  }, []);

  const handleBrowseFormatFromGuide = useCallback(
    (origin: string, starterQuery: string) => {
      setShowGuide(false);
      const nextFilters: SearchFilters = {
        ...DEFAULT_FILTERS,
        showAdult: filters.showAdult,
        origin,
        minAnilistScore: 75,
      };
      setTailoredLabel(`${origin} Starter Picks`);
      setMode('search');
      setQuery(starterQuery);
      setFilters(nextFilters);
      syncUrl('search', starterQuery, similarTitle, similarId, nextFilters);
      executeSearch(starterQuery, nextFilters, 0, false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [executeSearch, filters.showAdult, similarId, similarTitle, syncUrl]
  );

  const handleBrowseGenreFromGuide = useCallback(
    (genre: string, searchQuery: string) => {
      setShowGuide(false);
      const nextFilters: SearchFilters = {
        ...DEFAULT_FILTERS,
        showAdult: filters.showAdult,
        genres: [genre],
        minAnilistScore: 75,
      };
      setTailoredLabel(`${genre} Picks`);
      setMode('search');
      setQuery(searchQuery);
      setFilters(nextFilters);
      syncUrl('search', searchQuery, similarTitle, similarId, nextFilters);
      executeSearch(searchQuery, nextFilters, 0, false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [executeSearch, filters.showAdult, similarId, similarTitle, syncUrl]
  );

  const handleOnboardingClose = useCallback(() => {
    markOnboarded();
    setShowOnboarding(false);
  }, [markOnboarded]);

  const handleOnboardingComplete = useCallback(
    (result: OnboardingResult) => {
      markOnboarded();
      setShowOnboarding(false);
      setTailoredLabel(result.label);
      setMode('search');
      setQuery(result.query);
      setFilters(result.filters);
      syncUrl('search', result.query, similarTitle, similarId, result.filters);
      executeSearch(result.query, result.filters, 0, false, {
        saveRecent: false,
        autoRelax: true,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [executeSearch, markOnboarded, similarId, similarTitle, syncUrl]
  );

  const handleOnboardingChooseSimilar = useCallback(() => {
    markOnboarded();
    setShowOnboarding(false);
    setTailoredLabel(null);
    setMode('similar');
    syncUrl('similar', query, similarTitle, similarId, filters);
  }, [filters, markOnboarded, query, similarId, similarTitle, syncUrl]);

  return (
    <ErrorBoundary>
      <>
      <div className="cs-main-shell min-h-screen bg-neutral-50 dark:bg-neutral-950">
        <Header
          mode={mode}
          onModeChange={(nextMode) => {
            setTailoredLabel(null);
            handleModeChange(nextMode);
          }}
          onLogoClick={() => {
            setTailoredLabel(null);
            setSearchActive(false);
            handleLogoClick();
          }}
          onOpenOnboarding={() => setShowOnboarding(true)}
          onOpenGuide={() => handleOpenGuide('formats')}
          onSurpriseMe={handleSurpriseMe}
          surpriseLoading={surpriseLoading}
          isDark={isDark}
          themeMounted={themeMounted}
          onToggleTheme={toggleTheme}
          libraryCount={libraryCount}
        />

        <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-14">
          {/* Hero + Controls */}
          {mode !== 'library' && (
            <section
              ref={searchAreaRef}
              className={showDiscover ? 'max-w-3xl mx-auto space-y-5 py-4 sm:py-8' : 'max-w-4xl mx-auto space-y-5'}
            >
              {showDiscover && (
                <div className="text-center space-y-3">
                  <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-neutral-900 dark:text-white leading-[1.1]">
                    Find your next{' '}
                    <span className="text-accent-600 dark:text-accent-400">obsession</span>
                  </h1>
                  <p className="text-sm sm:text-base text-neutral-500 dark:text-neutral-400 max-w-lg mx-auto leading-relaxed">
                    Search 115,000+ manga, manhwa &amp; manhua by vibe, favorite title, or mood.
                  </p>
                  <p className="text-xs sm:text-[13px] text-neutral-500 dark:text-neutral-400 pt-0.5">
                    New to comics?{' '}
                    <button
                      type="button"
                      onClick={() => handleOpenGuide('formats')}
                      className="font-semibold text-accent-700 dark:text-accent-400 hover:underline"
                    >
                      Learn Manga vs. Manhwa vs. Manhua &amp; Genres →
                    </button>
                  </p>
                </div>
              )}

              {(mode === 'search' || mode === 'similar') && (
                <form
                  onSubmit={(e) => {
                    setTailoredLabel(null);
                    handleSearchSubmit(e);
                  }}
                  className="space-y-4"
                >
                  <div className="relative flex items-center">
                    {mode === 'search' ? (
                      <textarea
                        ref={searchTextareaRef}
                        rows={1}
                        value={query}
                        onFocus={() => setSearchActive(true)}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            setTailoredLabel(null);
                            syncUrl('search', query, similarTitle, similarId, filters);
                            executeSearch(query, filters, 0, false);
                          }
                        }}
                        placeholder="Describe a vibe, genre, or story..."
                        className="w-full px-5 py-4 pr-16 text-base bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent transition-all text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-400 resize-none overflow-hidden leading-snug"
                      />
                    ) : (
                      <MangaAutocomplete
                        value={similarTitle}
                        onFocus={() => setSearchActive(true)}
                        onChange={(val) => {
                          setSimilarTitle(val);
                          setSimilarId(null);
                          searchSuggestions(val, 8, 180);
                        }}
                        onSelect={(suggestion) => {
                          setTailoredLabel(null);
                          setSimilarId(suggestion.id);
                          setSimilarTitle(suggestion.title);
                          clearSuggestions();
                          syncUrl('similar', query, suggestion.title, suggestion.id, filters);
                          executeSimilar(suggestion.id, suggestion.title, filters, 0, false);
                        }}
                        placeholder="Enter a manga title (e.g., Berserk)..."
                        suggestions={suggestions}
                        loading={suggestionsLoading}
                      />
                    )}
                    <button
                      type="submit"
                      disabled={loading}
                      aria-label={mode === 'search' ? 'Search manga' : 'Find similar manga'}
                      className="absolute right-2 top-2 h-[42px] px-4 sm:px-5 rounded-xl bg-accent-400 hover:bg-accent-300 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 text-neutral-950 font-bold transition-colors flex items-center justify-center"
                    >
                      {loading ? (
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                      ) : (
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.3" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 5.65 5.65a7.5 7.5 0 0 0 11 11Z" />
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* Recent searches — only visible when search bar is active */}
                  {mode === 'search' && showControls && recentSearches.length > 0 && (
                    <div className={`animate-fade-up flex items-center gap-2 overflow-x-auto hide-scrollbar text-xs ${showDiscover ? 'justify-center' : ''}`}>
                      <span className="text-neutral-400 dark:text-neutral-500 flex-shrink-0">Recent:</span>
                      {recentSearches.slice(0, 5).map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            setTailoredLabel(null);
                            setQuery(item);
                            syncUrl('search', item, similarTitle, similarId, filters);
                            executeSearch(item, filters, 0, false);
                          }}
                          className="max-w-[200px] truncate px-2.5 py-1 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 cs-hover-light-sm whitespace-nowrap"
                        >
                          {item}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="px-2 py-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 flex-shrink-0"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </form>
              )}

              {mode === 'blend' && (
                <BlendPanel
                  positiveSeeds={positiveSeeds}
                  negativeSeeds={negativeSeeds}
                  vibeQuery={blendVibe}
                  showAdult={filters.showAdult}
                  loading={loading}
                  canLoadFavorites={positiveTasteIds.length > 0}
                  onAddPositive={(item) =>
                    setPositiveSeeds((prev) =>
                      prev.some((s) => s.id === item.id) || prev.length >= 5 ? prev : [...prev, item]
                    )
                  }
                  onRemovePositive={(id) =>
                    setPositiveSeeds((prev) => prev.filter((s) => s.id !== id))
                  }
                  onAddNegative={(item) =>
                    setNegativeSeeds((prev) =>
                      prev.some((s) => s.id === item.id) || prev.length >= 5 ? prev : [...prev, item]
                    )
                  }
                  onRemoveNegative={(id) =>
                    setNegativeSeeds((prev) => prev.filter((s) => s.id !== id))
                  }
                  onVibeChange={setBlendVibe}
                  onLoadFavorites={() => {
                    const favs = libraryEntries
                      .filter((e) => e.favorite || e.status === 'completed' || e.status === 'reading')
                      .slice(0, 5)
                      .map((e) => ({
                        id: e.comic.id,
                        title: e.comic.title,
                        cover: e.comic.cover,
                        year: e.comic.year,
                        score: e.comic.averageScore,
                        format: e.comic.format,
                        origin: e.comic.origin,
                      }));
                    setPositiveSeeds(favs);
                  }}
                  onClearAll={() => {
                    setPositiveSeeds([]);
                    setNegativeSeeds([]);
                    setBlendVibe('');
                    setResults([]);
                    setHasSearched(false);
                  }}
                  onSubmit={() =>
                    executeBlend(
                      positiveSeeds.map((s) => s.id),
                      negativeSeeds.map((s) => s.id),
                      blendVibe,
                      filters,
                      0,
                      false
                    )
                  }
                />
              )}

              {showControls && (
                <div className="animate-fade-up">
                  <FilterBar
                    filters={filters}
                    availableGenres={filterOptions?.genres}
                    onChange={handleFiltersChange}
                    onReset={handleResetFilters}
                    onOpenGuide={handleOpenGuide}
                  />
                </div>
              )}
            </section>
          )}

          {/* Error Banner */}
          {error && mode !== 'library' && (
            <div className="max-w-4xl mx-auto rounded-2xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 flex items-center gap-3">
              <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {/* Library View */}
          {mode === 'library' && (
            <LibraryView
              entries={libraryEntries}
              hiddenCount={hiddenIds.length}
              positiveTasteCount={positiveTasteIds.length}
              onComicClick={(c) => {
                setSelectedComic(c);
                setShowModal(true);
              }}
              onToggleFavorite={toggleFavorite}
              onFindSimilar={handleFindSimilarFromComic}
              onRecommendFromLibrary={handleRecommendFromLibrary}
              onClearHidden={clearHidden}
              onExportJson={exportLibraryJson}
              onImportJson={importLibraryJson}
            />
          )}

          {/* Discovery Homepage */}
          {showDiscover && (
            <DiscoverSection
              data={discoverData}
              loading={discoverLoading}
              offlineError={discoverError}
              hiddenSet={hiddenSet}
              favoriteIds={favoriteIds}
              onPresetClick={handlePresetClick}
              onComicClick={(c) => {
                setSelectedComic(c);
                setShowModal(true);
              }}
              onToggleFavorite={toggleFavorite}
              onFindSimilar={handleFindSimilarFromComic}
              onHide={hideManga}
              onRetry={() => loadDiscover(filters.showAdult)}
            />
          )}

          {/* Loading Skeletons */}
          {mode !== 'library' && loading && <SkeletonGrid count={12} />}

          {/* Results Grid */}
          {mode !== 'library' && !loading && hasSearched && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white">
                    {mode === 'similar' && baseComic
                      ? `Similar to ${baseComic.title}`
                      : mode === 'blend'
                        ? 'Your Blended Recommendations'
                        : tailoredLabel
                          ? `Tailored for you · ${tailoredLabel}`
                          : query.trim()
                            ? `Results for "${query.trim()}"`
                            : 'Browsing Catalog'}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Showing {visibleResults.length} of {totalResults} matching titles
                  </p>
                </div>
                {mode === 'search' && (
                  <div className="flex items-center gap-4">
                    {tailoredLabel && (
                      <button
                        type="button"
                        onClick={() => setShowOnboarding(true)}
                        className="text-xs font-semibold text-accent-700 dark:text-accent-400 hover:underline"
                      >
                        Retake Quiz
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleLogoClick}
                      className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-accent-400"
                    >
                      ← Back to Discover
                    </button>
                  </div>
                )}
              </div>

              {visibleResults.length === 0 && !baseComic ? (
                <div className="rounded-3xl border border-dashed border-neutral-300 dark:border-neutral-700 p-12 text-center space-y-2">
                  <p className="font-bold text-neutral-700 dark:text-neutral-300">
                    No matching titles found
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Try broadening your keywords or resetting active filters.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-2 px-4 py-2 rounded-xl text-xs font-bold bg-accent-400 text-neutral-950 hover:bg-accent-300 transition-colors"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5 sm:gap-6">
                  {mode === 'similar' && baseComic && (
                    <MangaCard
                      key={`base-${baseComic.id}`}
                      comic={baseComic}
                      isBase
                      isFavorite={favoriteIds.has(baseComic.id)}
                      onClick={(c) => {
                        setSelectedComic(c);
                        setShowModal(true);
                      }}
                      onToggleFavorite={toggleFavorite}
                    />
                  )}
                  {visibleResults.map((comic) => (
                    <MangaCard
                      key={comic.id}
                      comic={comic}
                      isFavorite={favoriteIds.has(comic.id)}
                      showMatchBadge={comic.matchScore != null}
                      onClick={(c) => {
                        setSelectedComic(c);
                        setShowModal(true);
                      }}
                      onToggleFavorite={toggleFavorite}
                      onFindSimilar={handleFindSimilarFromComic}
                      onHide={hideManga}
                    />
                  ))}
                </div>
              )}

              {hasMore && (
                <div className="flex justify-center pt-4">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={handleLoadMore}
                    className="px-7 py-3 rounded-xl font-bold text-sm bg-neutral-900 text-accent-400 hover:bg-neutral-800 dark:bg-accent-400 dark:text-neutral-950 dark:hover:bg-accent-300 disabled:opacity-50 transition-colors shadow-sm"
                  >
                    {loadingMore ? 'Loading more...' : 'Load More'}
                  </button>
                </div>
              )}
            </section>
          )}
        </main>

        <MangaModal
          key={showModal && selectedComic ? selectedComic.id : 'closed'}
          comic={selectedComic}
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
            setSelectedComic(null);
          }}
          onSelectComic={(next) => setSelectedComic(next)}
          onFindSimilar={handleFindSimilarFromComic}
          onAddToBlend={handleAddToBlend}
          onGenreClick={handleGenreClick}
          libraryEntry={selectedComic ? library[selectedComic.id] : undefined}
          onSetStatus={setStatus}
          onToggleFavorite={toggleFavorite}
          feedbackValue={selectedComic ? feedbackMap[selectedComic.id] : undefined}
          onFeedback={handleFeedback}
          onHide={hideManga}
          showAdult={filters.showAdult}
          isBase={Boolean(mode === 'similar' && selectedComic && baseComic && selectedComic.id === baseComic.id)}
        />
      </div>

      <OnboardingModal
        isOpen={showOnboarding}
        showAdult={filters.showAdult}
        onClose={handleOnboardingClose}
        onComplete={handleOnboardingComplete}
        onChooseSimilar={handleOnboardingChooseSimilar}
      />

      <GuideModal
        isOpen={showGuide}
        initialTab={guideTab}
        onClose={() => setShowGuide(false)}
        onBrowseFormat={handleBrowseFormatFromGuide}
        onBrowseGenre={handleBrowseGenreFromGuide}
      />
      </>
    </ErrorBoundary>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="cs-main-shell min-h-screen bg-neutral-50 dark:bg-neutral-950 max-w-6xl mx-auto px-5 sm:px-8 py-16">
          <section className="max-w-3xl mx-auto text-center space-y-3 py-8">
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-neutral-900 dark:text-white leading-[1.1]">
              ComicSurge — Find your next{' '}
              <span className="text-accent-600 dark:text-accent-400">
                manga, manhwa &amp; manhua
              </span>
            </h1>
            <p className="text-sm sm:text-base text-neutral-500 dark:text-neutral-400 max-w-lg mx-auto leading-relaxed">
              Search 115,000+ manga, manhwa, manhua, one-shots &amp; light novels by vibe, favorite title, or mood.
            </p>
          </section>
        </main>
      }
    >
      <ComicSurgeApp />
    </Suspense>
  );
}
