'use client';

import { useState } from 'react';
import Image from 'next/image';
import MangaAutocomplete from '@/components/MangaAutocomplete';
import { getThumbCover } from '@/lib/images';
import { useMangaSearch } from '@/utils/mangaSearch';
import type { MangaSuggestion } from '@/types/manga';

interface BlendPanelProps {
  positiveSeeds: MangaSuggestion[];
  negativeSeeds: MangaSuggestion[];
  vibeQuery: string;
  showAdult: boolean;
  loading: boolean;
  onAddPositive: (item: MangaSuggestion) => void;
  onRemovePositive: (id: number) => void;
  onAddNegative: (item: MangaSuggestion) => void;
  onRemoveNegative: (id: number) => void;
  onVibeChange: (val: string) => void;
  onLoadFavorites: () => void;
  onClearAll: () => void;
  onSubmit: () => void;
  canLoadFavorites: boolean;
}

function SeedChip({
  item,
  tone,
  onRemove,
}: {
  item: MangaSuggestion;
  tone: 'pos' | 'neg';
  onRemove: () => void;
}) {
  const [src, setSrc] = useState(getThumbCover(item.cover));
  return (
    <span
      className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full text-xs font-semibold border ${
        tone === 'pos'
          ? 'bg-accent-400/20 border-accent-600/40 text-neutral-900 dark:bg-accent-400/15 dark:border-accent-400/40 dark:text-accent-200'
          : 'bg-red-500/15 border-red-500/40 text-red-700 dark:text-red-300'
      }`}
    >
      <span className="relative w-5 h-5 rounded-full overflow-hidden flex-shrink-0 bg-neutral-200 dark:bg-neutral-800">
        <Image src={src} alt="" fill quality={85} className="object-cover" sizes="40px" onError={() => setSrc('/placeholder-comic.svg')} />
      </span>
      <span className="max-w-[140px] truncate">{item.title}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${item.title}`}
        className="hover:text-red-500 transition-colors font-bold"
      >
        ×
      </button>
    </span>
  );
}

export default function BlendPanel({
  positiveSeeds,
  negativeSeeds,
  vibeQuery,
  showAdult,
  loading,
  onAddPositive,
  onRemovePositive,
  onAddNegative,
  onRemoveNegative,
  onVibeChange,
  onLoadFavorites,
  onClearAll,
  onSubmit,
  canLoadFavorites,
}: BlendPanelProps) {
  const [posText, setPosText] = useState('');
  const [negText, setNegText] = useState('');
  const posSearch = useMangaSearch(showAdult);
  const negSearch = useMangaSearch(showAdult);

  return (
    <div className="rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-neutral-900 dark:text-white">
            Mix &amp; Match Blender
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Combine up to 5 titles you love, optionally steer the vibe, and avoid what you dislike.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canLoadFavorites && (
            <button
              type="button"
              onClick={onLoadFavorites}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent-400/20 hover:bg-accent-400/35 text-neutral-900 dark:text-accent-300 border border-accent-600/30 dark:border-accent-400/30 transition-colors"
            >
              Load My Favorites
            </button>
          )}
          {(positiveSeeds.length > 0 || negativeSeeds.length > 0 || vibeQuery) && (
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Positive seeds */}
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Like these ({positiveSeeds.length}/5)
        </label>
        <MangaAutocomplete
          value={posText}
          onChange={(val) => {
            setPosText(val);
            posSearch.search(val, 6, 160);
          }}
          onSelect={(item) => {
            onAddPositive(item);
            posSearch.clearSuggestions();
          }}
          placeholder="Add a manga to blend (e.g., Berserk, Vinland Saga)..."
          suggestions={posSearch.suggestions}
          loading={posSearch.isLoading}
          autoClearOnSelect
          inputClassName="w-full px-4 py-3 text-sm bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent-400 text-neutral-900 dark:text-white placeholder-neutral-500"
        />
        {positiveSeeds.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {positiveSeeds.map((item) => (
              <SeedChip
                key={item.id}
                item={item}
                tone="pos"
                onRemove={() => onRemovePositive(item.id)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Vibe steering */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Steer the vibe (optional)
          </label>
          <input
            type="text"
            value={vibeQuery}
            onChange={(e) => onVibeChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onSubmit();
              }
            }}
            placeholder="e.g., more comedy, slower pace, sci-fi setting..."
            className="w-full px-4 py-3 text-sm bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent-400 text-neutral-900 dark:text-white placeholder-neutral-500"
          />
        </div>

        {/* Negative seeds */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Avoid titles like (optional)
          </label>
          <MangaAutocomplete
            value={negText}
            onChange={(val) => {
              setNegText(val);
              negSearch.search(val, 6, 160);
            }}
            onSelect={(item) => {
              onAddNegative(item);
              negSearch.clearSuggestions();
            }}
            placeholder="Add a title to steer away from..."
            suggestions={negSearch.suggestions}
            loading={negSearch.isLoading}
            autoClearOnSelect
            inputClassName="w-full px-4 py-3 text-sm bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-400 text-neutral-900 dark:text-white placeholder-neutral-500"
          />
          {negativeSeeds.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {negativeSeeds.map((item) => (
                <SeedChip
                  key={item.id}
                  item={item}
                  tone="neg"
                  onRemove={() => onRemoveNegative(item.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={loading || (positiveSeeds.length === 0 && !vibeQuery.trim())}
        className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-sm bg-accent-400 hover:bg-accent-300 disabled:bg-neutral-300 dark:disabled:bg-neutral-800 disabled:text-neutral-500 text-neutral-950 transition-colors flex items-center justify-center gap-2 shadow-sm"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Blending...
          </>
        ) : (
          'Generate Blend'
        )}
      </button>
    </div>
  );
}
