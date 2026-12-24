'use client';

import HorizontalRail from '@/components/HorizontalRail';
import MangaCard from '@/components/MangaCard';
import type { Comic, DiscoverResponse, MoodPreset } from '@/types/manga';

interface DiscoverSectionProps {
  data: DiscoverResponse | null;
  loading: boolean;
  offlineError: string | null;
  hiddenSet: Set<number>;
  favoriteIds: Set<number>;
  onPresetClick: (preset: MoodPreset) => void;
  onComicClick: (comic: Comic) => void;
  onToggleFavorite: (comic: Comic) => void;
  onFindSimilar: (comic: Comic) => void;
  onHide: (comicId: number) => void;
  onRetry: () => void;
}

const FALLBACK_PRESETS: MoodPreset[] = [
  {
    id: 'dark-revenge',
    label: 'Dark Fantasy & Revenge',
    description: 'Gritty worlds, betrayal, and relentless protagonists',
    query: 'dark fantasy revenge gritty survival demons tragedy',
    filters: { genres: ['Action', 'Fantasy'], min_anilist_score: 70 },
  },
  {
    id: 'cozy-sol',
    label: 'Cozy Slice of Life',
    description: 'Warm, comforting everyday stories to unwind with',
    query: 'wholesome cozy slice of life relaxing friendship heartwarming',
    filters: { genres: ['Slice of Life'], exclude_genres: ['Horror'] },
  },
  {
    id: 'mind-games',
    label: 'Psychological Mind Games',
    description: 'High-stakes strategy, twists, and moral ambiguity',
    query: 'psychological thriller mind games mystery strategy suspense',
    filters: { genres: ['Psychological'] },
  },
  {
    id: 'short-completed',
    label: 'Completed Under 100 Ch',
    description: 'Tight, finished stories you can binge in a weekend',
    query: 'compelling story great characters emotional journey',
    filters: { statuses: ['FINISHED'], max_chapters: 100, min_anilist_score: 75 },
  },
  {
    id: 'progression-action',
    label: 'Progression & Action',
    description: 'Dungeons, leveling, towers, and zero-to-hero growth',
    query: 'leveling system dungeon hunter tower overpowered martial arts',
    filters: { genres: ['Action'] },
  },
  {
    id: 'scifi-dystopia',
    label: 'Sci-Fi & Dystopia',
    description: 'Cyberpunk futures, space frontiers, and existential tech',
    query: 'science fiction dystopia cyberpunk future space artificial intelligence',
    filters: { genres: ['Sci-Fi'] },
  },
];

function Shelf({
  title,
  subtitle,
  items,
  hiddenSet,
  favoriteIds,
  onComicClick,
  onToggleFavorite,
  onFindSimilar,
  onHide,
}: {
  title: string;
  subtitle: string;
  items: Comic[];
  hiddenSet: Set<number>;
  favoriteIds: Set<number>;
  onComicClick: (comic: Comic) => void;
  onToggleFavorite: (comic: Comic) => void;
  onFindSimilar: (comic: Comic) => void;
  onHide: (comicId: number) => void;
}) {
  const visible = items.filter((m) => !hiddenSet.has(m.id));
  if (visible.length === 0) return null;

  return (
    <section className="space-y-5 cv-auto">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white flex items-center gap-2.5">
          <span className="inline-block w-1.5 h-5 rounded-full bg-accent-400" />
          {title}
        </h2>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 pl-4">
          {subtitle}
        </p>
      </div>
      <HorizontalRail className="gap-5 py-1" fadeBg="page" ariaLabel={title}>
        {visible.map((comic) => (
          <MangaCard
            key={comic.id}
            comic={comic}
            compact
            showMatchBadge={false}
            isFavorite={favoriteIds.has(comic.id)}
            onClick={onComicClick}
            onToggleFavorite={onToggleFavorite}
            onFindSimilar={onFindSimilar}
            onHide={onHide}
          />
        ))}
      </HorizontalRail>
    </section>
  );
}

export default function DiscoverSection({
  data,
  loading,
  offlineError,
  hiddenSet,
  favoriteIds,
  onPresetClick,
  onComicClick,
  onToggleFavorite,
  onFindSimilar,
  onHide,
  onRetry,
}: DiscoverSectionProps) {
  const presets = data?.presets && data.presets.length > 0 ? data.presets : FALLBACK_PRESETS;

  return (
    <div className="space-y-16">
      {/* Mood / Vibe Presets */}
      <section className="space-y-5">
        <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white flex items-center gap-2.5">
          <span className="inline-block w-1.5 h-5 rounded-full bg-accent-400" />
          Quick Moods
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onPresetClick(preset)}
              className="text-left p-5 rounded-2xl bg-white dark:bg-neutral-900/90 border border-neutral-200/80 dark:border-neutral-800/90 hover:border-accent-500 dark:hover:border-accent-400 transition-all hover:-translate-y-0.5 hover:shadow-md group"
            >
              <div className="font-bold text-sm sm:text-base text-neutral-900 dark:text-white group-hover:text-accent-700 dark:group-hover:text-accent-400 transition-colors flex items-center justify-between gap-2">
                <span>{preset.label}</span>
                <svg className="w-4 h-4 flex-shrink-0 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1.5 leading-relaxed">
                {preset.description}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Shelves */}
      {loading && !data && (
        <div className="space-y-6">
          {[0, 1].map((row) => (
            <div key={row} className="space-y-3">
              <div className="h-6 w-48 rounded skeleton" />
              <div className="flex gap-3.5 overflow-hidden">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="w-[172px] flex-shrink-0 rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800">
                    <div className="aspect-[3/4] skeleton" />
                    <div className="p-3 space-y-2">
                      <div className="h-4 rounded skeleton w-4/5" />
                      <div className="h-3 rounded skeleton w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {offlineError && !data && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/20 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-bold text-sm text-amber-900 dark:text-amber-200">
              Backend API not reachable
            </h3>
            <p className="text-xs text-amber-800/90 dark:text-amber-300/80">
              Start the FastAPI server with{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-200/60 dark:bg-amber-900/40 font-mono">
                uvicorn server:app --reload --port 8000
              </code>{' '}
              to load discovery shelves and instant search.
            </p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors flex-shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {data && (
        <>
          <Shelf
            title="Trending & Popular"
            subtitle="What readers are obsessing over right now"
            items={data.trending}
            hiddenSet={hiddenSet}
            favoriteIds={favoriteIds}
            onComicClick={onComicClick}
            onToggleFavorite={onToggleFavorite}
            onFindSimilar={onFindSimilar}
            onHide={onHide}
          />
          <Shelf
            title="Top Rated Classics"
            subtitle="Highest-scored manga, manhwa, and manhua in the catalog"
            items={data.top_rated}
            hiddenSet={hiddenSet}
            favoriteIds={favoriteIds}
            onComicClick={onComicClick}
            onToggleFavorite={onToggleFavorite}
            onFindSimilar={onFindSimilar}
            onHide={onHide}
          />
          <Shelf
            title="Hidden Gems"
            subtitle="Critically loved titles flying under the mainstream radar"
            items={data.hidden_gems}
            hiddenSet={hiddenSet}
            favoriteIds={favoriteIds}
            onComicClick={onComicClick}
            onToggleFavorite={onToggleFavorite}
            onFindSimilar={onFindSimilar}
            onHide={onHide}
          />
          <Shelf
            title="Short Completed Reads"
            subtitle="Finished stories between 5 and 100 chapters"
            items={data.short_completed}
            hiddenSet={hiddenSet}
            favoriteIds={favoriteIds}
            onComicClick={onComicClick}
            onToggleFavorite={onToggleFavorite}
            onFindSimilar={onFindSimilar}
            onHide={onHide}
          />
        </>
      )}
    </div>
  );
}
