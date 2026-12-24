'use client';

import { useEffect, useRef, useState } from 'react';
import { FORMAT_GUIDE, GENRE_GUIDE } from '@/lib/comicGuide';

export type GuideTab = 'formats' | 'genres';

interface GuideModalProps {
  isOpen: boolean;
  initialTab?: GuideTab;
  onClose: () => void;
  onBrowseFormat: (origin: string, starterQuery: string) => void;
  onBrowseGenre: (genre: string, searchQuery: string) => void;
}

export default function GuideModal({
  isOpen,
  initialTab = 'formats',
  onClose,
  onBrowseFormat,
  onBrowseGenre,
}: GuideModalProps) {
  const [tab, setTab] = useState<GuideTab>(initialTab);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in relative w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-[#fafafa] dark:bg-[#09090b] shadow-2xl overflow-hidden text-left">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-neutral-200 dark:border-neutral-800 flex-shrink-0">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400 dark:text-neutral-500">
              Beginner&apos;s Guide
            </p>
            <h2
              id="guide-modal-title"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-neutral-950 dark:text-white"
            >
              Formats &amp; <span className="text-accent-600 dark:text-accent-400">Genres</span> Explained
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Plain-English breakdown of Manga, Manhwa, Manhua, and popular story genres.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-900 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4 pb-2 flex items-center gap-2 border-b border-neutral-200/70 dark:border-neutral-800/70 flex-shrink-0">
          <button
            type="button"
            onClick={() => setTab('formats')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === 'formats'
                ? 'bg-neutral-900 text-accent-400 dark:bg-accent-400 dark:text-neutral-950'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-900'
            }`}
          >
            Manga · Manhwa · Manhua
          </button>
          <button
            type="button"
            onClick={() => setTab('genres')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === 'genres'
                ? 'bg-neutral-900 text-accent-400 dark:bg-accent-400 dark:text-neutral-950'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-900'
            }`}
          >
            Genres Explained
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 cs-scrollbar">
          {tab === 'formats' ? (
            <div className="space-y-3.5">
              {FORMAT_GUIDE.map((item) => (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/70 space-y-3 text-left"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold tracking-[-0.01em] text-neutral-950 dark:text-white">
                        {item.name}
                      </h3>
                      <p className="text-xs font-medium text-accent-700 dark:text-accent-400">
                        {item.tagline}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onBrowseFormat(item.originValue, item.starterQuery)}
                      className="self-start px-3.5 py-1.5 rounded-full text-xs font-semibold border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:border-accent-400 hover:text-accent-700 dark:hover:text-accent-400 transition-colors whitespace-nowrap"
                    >
                      Browse {item.name} →
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                    <span className="px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                      {item.country}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                      {item.artStyle}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                      {item.readDirection}
                    </span>
                  </div>

                  <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {item.description}
                  </p>

                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">Best for:</span>{' '}
                    {item.bestFor}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GENRE_GUIDE.map((genre) => (
                <div
                  key={genre.name}
                  className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/70 flex flex-col justify-between gap-3 text-left"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-bold text-neutral-950 dark:text-white">
                        {genre.name}
                      </h3>
                      <span className="text-[11px] font-medium text-accent-700 dark:text-accent-400 whitespace-nowrap">
                        {genre.feel}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {genre.shortDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBrowseGenre(genre.name, genre.searchQuery)}
                    className="self-start text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-accent-700 dark:hover:text-accent-400 transition-colors"
                  >
                    Explore {genre.name} →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
