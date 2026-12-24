'use client';

import { useState } from 'react';
import { FORMAT_TOOLTIPS, GENRE_TOOLTIPS } from '@/lib/comicGuide';
import type { SearchFilters, SortOption } from '@/types/manga';

const ORIGIN_OPTIONS = ['All', 'Manga', 'Manhwa', 'Manhua', 'One-Shot', 'Novel'];

const STATUS_OPTIONS = [
  { value: 'FINISHED', label: 'Finished' },
  { value: 'RELEASING', label: 'Releasing' },
  { value: 'HIATUS', label: 'Hiatus' },
];

const SCORE_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: 'Any', value: null },
  { label: '65%+', value: 65 },
  { label: '75%+', value: 75 },
  { label: '85%+', value: 85 },
];

const LENGTH_OPTIONS: Array<{ label: string; min: number | null; max: number | null }> = [
  { label: 'Any', min: null, max: null },
  { label: 'Short (≤50)', min: null, max: 50 },
  { label: 'Medium (≤150)', min: null, max: 150 },
  { label: 'Long (150+)', min: 150, max: null },
];

const DEFAULT_GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Fantasy',
  'Horror',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
];

interface FilterBarProps {
  filters: SearchFilters;
  availableGenres?: string[];
  onChange: (next: SearchFilters) => void;
  onReset: () => void;
  onOpenGuide?: (tab?: 'formats' | 'genres') => void;
  showSort?: boolean;
}

export default function FilterBar({
  filters,
  availableGenres,
  onChange,
  onReset,
  onOpenGuide,
  showSort = true,
}: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);

  const genresList =
    availableGenres && availableGenres.length > 0
      ? availableGenres.filter((g) => g.toLowerCase() !== 'hentai' || filters.showAdult)
      : DEFAULT_GENRES;

  const activeFilterCount =
    filters.genres.length +
    filters.excludeGenres.length +
    filters.statuses.length +
    (filters.minAnilistScore ? 1 : 0) +
    (filters.minChapters || filters.maxChapters ? 1 : 0);

  const toggleGenreTriState = (genre: string) => {
    const isIncluded = filters.genres.includes(genre);
    const isExcluded = filters.excludeGenres.includes(genre);
    if (!isIncluded && !isExcluded) {
      onChange({ ...filters, genres: [...filters.genres, genre] });
    } else if (isIncluded) {
      onChange({
        ...filters,
        genres: filters.genres.filter((g) => g !== genre),
        excludeGenres: [...filters.excludeGenres, genre],
      });
    } else {
      onChange({
        ...filters,
        excludeGenres: filters.excludeGenres.filter((g) => g !== genre),
      });
    }
  };

  const toggleStatus = (statusVal: string) => {
    const exists = filters.statuses.includes(statusVal);
    onChange({
      ...filters,
      statuses: exists
        ? filters.statuses.filter((s) => s !== statusVal)
        : [...filters.statuses, statusVal],
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar py-0.5">
          {ORIGIN_OPTIONS.map((orig) => {
            const active = filters.origin === orig;
            return (
              <button
                key={orig}
                type="button"
                title={FORMAT_TOOLTIPS[orig]}
                onClick={() => onChange({ ...filters, origin: orig })}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border ${
                  active
                    ? 'bg-neutral-900 text-accent-400 border-neutral-900 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                    : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-accent-500/60'
                }`}
              >
                {orig}
              </button>
            );
          })}
          {onOpenGuide && (
            <button
              type="button"
              onClick={() => onOpenGuide('formats')}
              title="What's the difference between Manga, Manhwa, and Manhua?"
              aria-label="Explain formats"
              className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-neutral-500 dark:text-neutral-400 hover:border-accent-400 hover:text-accent-600 dark:hover:text-accent-400 transition-colors"
            >
              ?
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showSort && (
            <select
              value={filters.sort}
              onChange={(e) => onChange({ ...filters, sort: e.target.value as SortOption })}
              aria-label="Sort results"
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-800 focus:outline-none focus:ring-2 focus:ring-accent-400"
            >
              <option value="relevance">Sort: Best Match</option>
              <option value="score">Sort: Highest Rated</option>
              <option value="popularity">Sort: Most Popular</option>
              <option value="newest">Sort: Newest</option>
            </select>
          )}

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              expanded || activeFilterCount > 0
                ? 'bg-accent-400/20 border-accent-600/40 text-neutral-900 dark:bg-accent-400/15 dark:border-accent-400/40 dark:text-accent-300'
                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-accent-500/60'
            }`}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18l-7 8v6l-4 2v-8L3 4z" />
            </svg>
            Filters
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[1.1rem] h-4 px-1 rounded-full bg-neutral-900 text-accent-400 dark:bg-accent-400 dark:text-neutral-950 text-[10px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...filters, showAdult: !filters.showAdult })}
            aria-pressed={filters.showAdult}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-accent-500/60 transition-colors"
          >
            <span
              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                filters.showAdult ? 'bg-accent-400' : 'bg-neutral-300 dark:bg-neutral-700'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-neutral-950 transition-transform ${
                  filters.showAdult ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
            18+
          </button>
        </div>
      </div>

      {expanded && (
        <div className="rounded-2xl bg-white dark:bg-neutral-900/95 border border-neutral-200 dark:border-neutral-800 p-4 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                Status
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((st) => {
                  const active = filters.statuses.includes(st.value);
                  return (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() => toggleStatus(st.value)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-neutral-900 text-accent-400 border-neutral-900 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                          : 'bg-neutral-50 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-accent-500/60'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                Min AniList Rating
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SCORE_OPTIONS.map((opt) => {
                  const active = filters.minAnilistScore === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onChange({ ...filters, minAnilistScore: opt.value })}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-neutral-900 text-accent-400 border-neutral-900 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                          : 'bg-neutral-50 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-accent-500/60'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                Chapter Length
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LENGTH_OPTIONS.map((opt) => {
                  const active =
                    filters.minChapters === opt.min && filters.maxChapters === opt.max;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...filters,
                          minChapters: opt.min,
                          maxChapters: opt.max,
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-neutral-900 text-accent-400 border-neutral-900 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                          : 'bg-neutral-50 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-accent-500/60'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Genres{' '}
                <span className="font-normal normal-case text-neutral-400 dark:text-neutral-500">
                  (click once to include, twice to exclude)
                </span>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                {onOpenGuide && (
                  <button
                    type="button"
                    onClick={() => onOpenGuide('genres')}
                    className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 hover:text-accent-700 dark:hover:text-accent-400 transition-colors"
                  >
                    Genre guide?
                  </button>
                )}
                {(activeFilterCount > 0 || filters.origin !== 'All') && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="text-xs font-semibold text-accent-700 dark:text-accent-400 hover:underline"
                  >
                    Reset all
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {genresList.map((genre) => {
                const included = filters.genres.includes(genre);
                const excluded = filters.excludeGenres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    title={GENRE_TOOLTIPS[genre]}
                    onClick={() => toggleGenreTriState(genre)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      included
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/50'
                        : excluded
                          ? 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/50 line-through'
                          : 'bg-neutral-50 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-accent-500/60'
                    }`}
                  >
                    {included ? '+ ' : excluded ? '− ' : ''}
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
