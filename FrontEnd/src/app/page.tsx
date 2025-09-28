'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Image from 'next/image';
import ErrorBoundary from '@/components/ErrorBoundary';
import LoadingSpinner from '@/components/LoadingSpinner';
import MangaAutocomplete from '@/components/MangaAutocomplete';
import { useMangaSearch } from '@/utils/mangaSearch';
import config from '@/config/env';

interface Comic {
  id: number;
  title: string;
  score: number;
  url: string;
  cover: string;
  desc: string;
}

interface BaseComic {
  id: number;
  title: string;
  cover: string;
}

interface ApiResponse {
  results: Comic[];
}

interface SimilarApiResponse {
  base: BaseComic;
  results: Comic[];
}

function normalizeCoverUrl(url: string): string {
  try {
    if (!url) return url;
    if (url.includes('anilistcdn') && url.includes('/cover/large/')) {
      return url.replace('/cover/large/', '/cover/medium/');
    }
  } catch {}
  return url;
}

export default function Home() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAdult, setShowAdult] = useState(false);
  const [selectedComic, setSelectedComic] = useState<Comic | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [searchMode, setSearchMode] = useState<'search' | 'similar'>('search');
  const [similarTitle, setSimilarTitle] = useState('');
  const { search, suggestions, isLoading: suggestionsLoading, clearSuggestions } = useMangaSearch();
  const [feedbackStatus, setFeedbackStatus] = useState<{[key: number]: 'good' | 'bad' | null}>({});
  
  const [searchResults, setSearchResults] = useState<Comic[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [similarResults, setSimilarResults] = useState<Comic[]>([]);
  const [similarError, setSimilarError] = useState<string | null>(null);
  const [baseComic, setBaseComic] = useState<BaseComic | null>(null);
  
  const results = searchMode === 'search' ? searchResults : similarResults;
  const error = searchMode === 'search' ? searchError : similarError;

  const createUniqueKey = (comic: Comic, index: number) => {
    return `${comic.id}-${comic.title}-${index}`;
  };

  const handleComicClick = (comic: Comic) => {
    setSelectedComic(comic);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedComic(null);
  };

  const handleModeChange = (mode: 'search' | 'similar') => {
    if (mode !== searchMode) {
      setSearchMode(mode);
      setSelectedComic(null);
      setShowModal(false);
      clearSuggestions();
    }
  };

  const handleSuggestionSelect = useCallback((suggestion: {id: number; title: string; cover: string}) => {
    setSimilarTitle(suggestion.title);
    clearSuggestions();
  }, [clearSuggestions]);

  const handleSimilarTitleChange = useCallback((value: string) => {
    setSimilarTitle(value);
    search(value, 5, 250);
  }, [search]);

  const handleSimilarSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!similarTitle.trim()) {
      setSimilarError('Please enter a manga title');
      return;
    }

    setLoading(true);
    setSimilarError(null);
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), config.api.timeout);

      const response = await fetch(`${config.api.url}/similar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: similarTitle.trim(),
          show_adult: showAdult,
          min_score: 40,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: SimilarApiResponse = await response.json();
      
      if (!data.base || !data.results || !Array.isArray(data.results)) {
        throw new Error('Invalid response format');
      }
      
      const normalizedBase = {
        ...data.base,
        cover: normalizeCoverUrl(data.base.cover),
      };
      setBaseComic(normalizedBase);
      
      const normalizedResults = data.results.map((c: Comic) => ({
        ...c,
        cover: normalizeCoverUrl(c.cover),
      }));
      
      const baseAsComic: Comic = {
        id: normalizedBase.id,
        title: normalizedBase.title,
        cover: normalizedBase.cover,
        score: 100,
        url: `https://anilist.co/manga/${normalizedBase.id}`,
        desc: 'This is the base manga you searched for similar recommendations.',
      };
      
      setSimilarResults([baseAsComic, ...normalizedResults]);
    } catch (error) {
      console.error('Error fetching similar manga:', error);
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          setSimilarError('Request timed out. Please try again.');
        } else {
          setSimilarError(error.message);
        }
      } else {
        setSimilarError('An unexpected error occurred');
      }
      
      setSimilarResults([]);
      setBaseComic(null);
    } finally {
      setLoading(false);
    }
  }, [similarTitle, showAdult]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!query.trim()) {
      setSearchError('Please enter a search query');
      return;
    }

    setLoading(true);
    setSearchError(null);
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), config.api.timeout);

      const response = await fetch(`${config.api.url}/recommend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query.trim(),
          show_adult: showAdult,
          top_k: 10,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: ApiResponse = await response.json();
      
      if (!data.results || !Array.isArray(data.results)) {
        throw new Error('Invalid response format');
      }
      
      const normalized = data.results.map((c: Comic) => ({
        ...c,
        cover: normalizeCoverUrl(c.cover),
      }));
      setSearchResults(normalized);
      setBaseComic(null);
    } catch (error) {
      console.error('Error fetching data:', error);
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          setSearchError('Request timed out. Please try again.');
        } else {
          setSearchError(error.message);
        }
      } else {
        setSearchError('An unexpected error occurred');
      }
      
      setSearchResults([]);
      setBaseComic(null);
    } finally {
      setLoading(false);
    }
  }, [query, showAdult]);

  const handleFeedback = async (comicId: number, feedback: 'good' | 'bad') => {
    try {
      const response = await fetch(`${config.api.url}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          manga_id: comicId,
          feedback: feedback,
        }),
      });

      if (response.ok) {
        setFeedbackStatus(prev => ({ ...prev, [comicId]: feedback }));
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showModal) {
        closeModal();
      }
    };

    if (showModal) {
      document.addEventListener('keydown', handleEscKey);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('keydown', handleEscKey);
      document.body.style.overflow = 'unset';
    };
  }, [showModal]);

  return (
    <ErrorBoundary>
      <div className="min-h-screen animated-bg dark:bg-gradient-to-br dark:from-neutral-900 dark:to-neutral-800 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-32 h-32 bg-accent-200/30 rounded-full blur-xl float"></div>
          <div className="absolute top-40 right-20 w-24 h-24 bg-accent-200/30 rounded-full blur-lg float" style={{animationDelay: '2s'}}></div>
          <div className="absolute bottom-20 left-1/4 w-40 h-40 bg-accent-300/20 rounded-full blur-2xl float" style={{animationDelay: '4s'}}></div>
        </div>

        <header className="relative border-b border-accent-200/50 dark:border-accent-800 bg-white/60 dark:bg-neutral-900/60 backdrop-blur-md">
          <div className="container mx-auto px-4 py-6">
            <div className="text-center">
              <h1 className="text-4xl font-bold text-neutral-900 dark:text-white mb-2">
                Comic<span className="text-accent-600 dark:text-accent-400">Surge</span>
              </h1>
              <p className="text-neutral-600 dark:text-neutral-400">
                Find your next favorite manga or comic
              </p>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8 relative z-10">
          <div className="max-w-4xl mx-auto mb-8">
            <div className="flex justify-center mb-6">
              <div className="bg-white dark:bg-neutral-800 rounded-lg p-1 shadow-lg border border-accent-200 dark:border-accent-800">
                <button
                  onClick={() => handleModeChange('search')}
                  className={`px-6 py-2 rounded-md font-semibold transition-all duration-200 ${
                    searchMode === 'search'
                      ? 'bg-black text-white shadow-md'
                      : 'text-accent-700 dark:text-accent-300 hover:bg-accent-50 dark:hover:bg-accent-900'
                  }`}
                >
                  Search Comics
                </button>
                <button
                  onClick={() => handleModeChange('similar')}
                  className={`px-6 py-2 rounded-md font-semibold transition-all duration-200 ${
                    searchMode === 'similar'
                      ? 'bg-black text-white shadow-md'
                      : 'text-accent-700 dark:text-accent-300 hover:bg-accent-50 dark:hover:bg-accent-900'
                  }`}
                >
                  Find Similar
                </button>
              </div>
            </div>

                        <form onSubmit={searchMode === 'search' ? handleSubmit : handleSimilarSearch} className="space-y-4">
                <div className="relative">
                  {searchMode === 'search' ? (
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Describe what you're looking for (e.g., 'dark fantasy with magic', 'slice of life romance')"
                      className="w-full px-6 py-4 pr-16 text-lg bg-white dark:bg-neutral-800 border border-accent-300 dark:border-accent-700 rounded-xl focus:ring-2 focus:ring-accent-500 focus:border-transparent shadow-lg transition-all duration-200 text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-400"
                      aria-describedby="search-help"
                    />
                  ) : (
                    <MangaAutocomplete
                      value={similarTitle}
                      onChange={handleSimilarTitleChange}
                      onSelect={handleSuggestionSelect}
                      placeholder="Enter a manga title you like (e.g., 'One Piece', 'Attack on Titan')"
                      suggestions={suggestions}
                      loading={suggestionsLoading}
                      className=""
                    />
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="absolute right-2 top-2 bottom-2 px-6 bg-gradient-to-r from-accent-600 to-accent-700 hover:from-accent-700 hover:to-accent-800 disabled:from-neutral-400 disabled:to-neutral-400 text-white rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2 shadow-lg flex items-center"
                    aria-label={searchMode === 'search' ? 'Search comics' : 'Find similar manga'}
                  >
                    {loading ? (
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    ) : (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 5.65 5.65a7.5 7.5 0 0 0 11 11Z" />
                      </svg>
                    )}
                  </button>
                </div>
                
                <div className="flex items-center justify-between">
                  
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setShowAdult(!showAdult)}
                      className={`relative inline-flex h-6 w-11 sm:h-6 sm:w-11 items-center rounded-full transition-colors duration-300 ease-in-out focus:outline-none cursor-pointer flex-shrink-0 ${
                        showAdult 
                          ? 'bg-gradient-to-r from-accent-500 to-accent-600' 
                          : 'bg-neutral-300 dark:bg-neutral-600'
                      }`}
                      style={{ minWidth: '2.75rem', minHeight: '1.5rem' }}
                      aria-pressed={showAdult}
                      aria-describedby="adult-content-help"
                    >
                      <span 
                        className={`inline-block h-4 w-4 sm:h-4 sm:w-4 transform rounded-full bg-black shadow-lg transition-transform duration-300 ease-in-out flex-shrink-0 ${
                          showAdult ? 'translate-x-6 sm:translate-x-6' : 'translate-x-1 sm:translate-x-1'
                        }`} 
                        style={{ minWidth: '1rem', minHeight: '1rem' }}
                      />
                    </button>
                    <label 
                      onClick={() => setShowAdult(!showAdult)} 
                      className="ml-3 text-sm text-neutral-600 dark:text-neutral-400 cursor-pointer select-none"
                    >
                      Include adult content (18+)
                    </label>
                  </div>
                  
                  <div id="search-help" className="text-xs text-neutral-500 dark:text-neutral-400">
                    {searchMode === 'search'
                      ? 'Be specific about themes, genres, or story elements you want in your recommendations'
                      : 'Enter the exact title of a manga you like to find similar recommendations'}
                  </div>
                </div>
              </form>
          </div>

          {error && (
            <div className="mb-8">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-center shadow-sm">
                <svg className="w-5 h-5 text-red-500 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <p className="text-red-700 dark:text-red-300">{error}</p>
              </div>
            </div>
          )}

          {results.length > 0 && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">
                  {searchMode === 'search' 
                    ? `Found ${results.length} comic${results.length !== 1 ? 's' : ''}`
                    : `Found ${Math.max(0, results.length - 1)} similar manga${results.length - 1 !== 1 ? 's' : ''}`
                  }
                </h2>
                <p className="text-neutral-600 dark:text-neutral-400">
                  {searchMode === 'search' 
                    ? 'Click on any comic to see more details'
                    : 'Similar manga based on your selection. Click to view details or give feedback!'
                  }
                </p>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 justify-items-center">
                {results.map((comic, index) => (
                  <article 
                    key={createUniqueKey(comic, index)} 
                    className="w-full max-w-[180px] sm:max-w-[200px] md:max-w-[220px] lg:max-w-[240px] bg-white dark:bg-neutral-800 rounded-xl shadow-lg hover:shadow-2xl transform-gpu hover:-translate-y-1 transition-all duration-300 border border-accent-200 dark:border-accent-800 cursor-pointer group overflow-hidden hover:border-accent-400 dark:hover:border-accent-600"
                    onClick={() => handleComicClick(comic)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleComicClick(comic);
                      }
                    }}
                    aria-label={`View details for ${comic.title}`}
                  >
                    <div className="relative w-full aspect-[3/4] overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900">
                      <Image
                        src={comic.cover}
                        alt={`Cover image for ${comic.title}`}
                        fill
                        className="object-cover object-center transition-transform duration-300"
                        sizes="(max-width: 640px) 180px, (max-width: 768px) 200px, (max-width: 1024px) 220px, 240px"
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          const triedFallback = img.dataset.fallbackTried === '1';
                          const triedPlaceholder = img.dataset.placeholderTried === '1';
                          if (!triedFallback) {
                            img.dataset.fallbackTried = '1';
                            const medium = img.src.includes('/cover/large/')
                              ? img.src.replace('/cover/large/', '/cover/medium/')
                              : img.src.replace('/large/', '/medium/');
                            img.src = medium;
                          } else if (!triedPlaceholder) {
                            img.dataset.placeholderTried = '1';
                            img.src = '/placeholder-comic.jpg';
                          }
                        }}
                      />
                      <div className={`absolute bottom-3 right-3 rounded-full px-3 py-1 shadow-lg ${
                        searchMode === 'similar' && index === 0 && comic.score === 100 
                          ? 'bg-gradient-to-r from-green-500 to-green-400'
                          : 'bg-gradient-to-r from-accent-500 to-accent-400'
                      }`}>
                        <span className={`font-bold text-sm ${
                          searchMode === 'similar' && index === 0 && comic.score === 100 
                            ? 'text-white' 
                            : 'text-black'
                        }`}>
                          {searchMode === 'similar' && index === 0 && comic.score === 100 
                            ? 'Base' 
                            : `${comic.score.toFixed(1)}%`
                          }
                        </span>
                      </div>
                    </div>
                    
                    <div className="p-3">
                      <h3 className="font-bold text-base mb-2 text-neutral-900 dark:text-white line-clamp-2 group-hover:text-accent-600 dark:group-hover:text-accent-400 transition-colors">
                        {comic.title}
                      </h3>
                      
                      <div className="mt-2 flex items-center space-x-2">
                        <div className="w-2 h-2 bg-accent-600 rounded-full"></div>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400">Available</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="flex justify-center items-center py-16">
              <LoadingSpinner />
            </div>
          )}
        </main>

        {showModal && selectedComic && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 transition-opacity animate-in fade-in duration-300"
              onClick={closeModal}
            ></div>
            <div className="flex min-h-full items-center justify-center p-4">
              <div className="relative w-full max-w-4xl bg-white dark:bg-neutral-800 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 border border-accent-200 dark:border-accent-800">
                <button
                  onClick={closeModal}
                  className="absolute top-4 right-4 z-10 p-2 bg-white dark:bg-neutral-800 rounded-full shadow-lg hover:bg-accent-50 dark:hover:bg-accent-900 transition-colors border border-accent-200 dark:border-accent-700"
                  aria-label="Close modal"
                >
                  <svg className="w-6 h-6 text-neutral-600 dark:text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
                  <div className="relative h-96 lg:h-full min-h-[400px]">
                    <Image
                      src={selectedComic.cover}
                      alt={`Cover image for ${selectedComic.title}`}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        const triedFallback = img.dataset.fallbackTried === '1';
                        const triedPlaceholder = img.dataset.placeholderTried === '1';
                        if (!triedFallback) {
                          img.dataset.fallbackTried = '1';
                          const medium = img.src.includes('/cover/large/')
                            ? img.src.replace('/cover/large/', '/cover/medium/')
                            : img.src.replace('/large/', '/medium/');
                          img.src = medium;
                        } else if (!triedPlaceholder) {
                          img.dataset.placeholderTried = '1';
                          img.src = '/placeholder-comic.jpg';
                        }
                      }}
                    />
                    <div className={`absolute top-4 left-4 rounded-full px-4 py-2 shadow-lg ${
                      searchMode === 'similar' && selectedComic.id === baseComic?.id
                        ? 'bg-gradient-to-r from-green-500 to-green-400'
                        : 'bg-gradient-to-r from-accent-500 to-accent-400'
                    }`}>
                      <span className={`font-bold text-lg ${
                        searchMode === 'similar' && selectedComic.id === baseComic?.id
                          ? 'text-white'
                          : 'text-black'
                      }`}>
                        {searchMode === 'similar' && selectedComic.id === baseComic?.id
                          ? 'Base Manga'
                          : `${selectedComic.score.toFixed(1)}% Match`
                        }
                      </span>
                    </div>
                  </div>
                  <div className="p-8 flex flex-col justify-center">
                    <h1 className="text-3xl font-bold text-neutral-900 dark:text-white mb-4">
                      {selectedComic.title}
                    </h1>
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Description</h3>
                      <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {selectedComic.desc}
                      </p>
                    </div>
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Match Score</h3>
                      <div className="flex items-center space-x-4">
                        <div className="flex-1 bg-neutral-200 dark:bg-neutral-700 rounded-full h-3">
                          <div 
                            className={`h-3 rounded-full transition-all duration-1000 ${
                              searchMode === 'similar' && selectedComic.id === baseComic?.id
                                ? 'bg-gradient-to-r from-green-400 to-green-500'
                                : 'bg-gradient-to-r from-accent-400 to-accent-500'
                            }`}
                            style={{ width: `${selectedComic.score}%` }}
                          ></div>
                        </div>
                        <span className="text-2xl font-bold text-white">
                          {searchMode === 'similar' && selectedComic.id === baseComic?.id
                            ? 'Base'
                            : `${selectedComic.score.toFixed(1)}%`
                          }
                        </span>
                      </div>
                    </div>

                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Was this helpful?</h3>
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => handleFeedback(selectedComic.id, 'good')}
                          className={`px-3 py-2 rounded-full transition-all duration-200 ${feedbackStatus[selectedComic.id] === 'good' ? 'bg-green-500 text-white' : 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50'}`}
                          aria-label="Good recommendation"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                            <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleFeedback(selectedComic.id, 'bad')}
                          className={`px-3 py-2 rounded-full transition-all duration-200 ${feedbackStatus[selectedComic.id] === 'bad' ? 'bg-red-500 text-white' : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50'}`}
                          aria-label="Poor recommendation"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="flex space-x-4">
                      <a
                        href={selectedComic.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 bg-gradient-to-r from-accent-600 to-accent-700 hover:from-accent-700 hover:to-accent-800 text-white font-semibold py-3 px-6 rounded-lg text-center transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2 shadow-lg"
                      >
                        View on Source
                      </a>
                      <button
                        onClick={closeModal}
                        className="px-6 py-3 border border-accent-300 dark:border-accent-700 text-accent-700 dark:text-accent-300 font-semibold rounded-lg hover:bg-accent-50 dark:hover:bg-accent-900 transition-colors focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}