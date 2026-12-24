'use client';

import Image from 'next/image';
import type { SearchMode } from '@/types/manga';

interface HeaderProps {
  mode: SearchMode;
  onModeChange: (mode: SearchMode) => void;
  onLogoClick: () => void;
  onOpenOnboarding: () => void;
  onOpenGuide: () => void;
  onSurpriseMe: () => void;
  surpriseLoading: boolean;
  isDark: boolean;
  themeMounted?: boolean;
  onToggleTheme: () => void;
  libraryCount: number;
}

const NAV_ITEMS: Array<{ id: SearchMode; label: string }> = [
  { id: 'search', label: 'Search' },
  { id: 'similar', label: 'Find Similar' },
  { id: 'blend', label: 'Mix & Match' },
  { id: 'library', label: 'Library' },
];

export default function Header({
  mode,
  onModeChange,
  onLogoClick,
  onOpenOnboarding,
  onOpenGuide,
  onSurpriseMe,
  surpriseLoading,
  isDark,
  themeMounted = false,
  onToggleTheme,
  libraryCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/70 dark:border-neutral-800/70 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-lg">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 rounded-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-900 border border-neutral-800 p-1 shadow-sm group-hover:scale-105 transition-transform overflow-hidden">
            <Image
              src="/logo.png"
              alt="ComicSurge logo"
              width={36}
              height={36}
              priority
              className="h-full w-full object-contain"
            />
          </span>
          <div className="text-left">
            <span className="text-xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
              Comic<span className="text-accent-700 dark:text-accent-400">Surge</span>
            </span>
          </div>
        </button>

        <nav
          aria-label="Primary navigation"
          className="order-3 w-full md:order-2 md:w-auto flex items-center justify-center"
        >
          <div className="inline-flex items-center gap-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 p-1 border border-neutral-200 dark:border-neutral-800 overflow-x-auto max-w-full hide-scrollbar">
            {NAV_ITEMS.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onModeChange(item.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    active
                      ? 'bg-neutral-900 text-accent-400 dark:bg-accent-400 dark:text-neutral-950 shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-neutral-800'
                  }`}
                >
                  {item.label}
                  {item.id === 'library' && libraryCount > 0 && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full text-xs font-bold ${
                        active
                          ? 'bg-accent-400 text-neutral-950 dark:bg-neutral-950 dark:text-accent-400'
                          : 'bg-accent-400/30 text-neutral-800 dark:bg-accent-400/20 dark:text-accent-300'
                      }`}
                    >
                      {libraryCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="order-2 md:order-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-sm font-semibold border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-accent-500/60 hover:text-neutral-900 dark:hover:text-accent-400 transition-colors"
            title="Beginner's Guide: Manga vs. Manhwa vs. Manhua & Genres"
            aria-label="Open Beginner's Guide"
          >
            <svg className="h-4 w-4 text-accent-600 dark:text-accent-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <span className="hidden sm:inline">Guide</span>
          </button>

          <button
            type="button"
            onClick={onOpenOnboarding}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-accent-500/60 hover:text-neutral-900 dark:hover:text-accent-400 transition-colors"
            title="Take the Taste Quiz"
          >
            <svg className="h-4 w-4 text-accent-600 dark:text-accent-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l1.9 5.8H20l-4.9 3.6 1.9 5.8L12 14.6 7 18.2l1.9-5.8L4 8.8h6.1L12 3z" />
            </svg>
            <span>Taste Quiz</span>
          </button>

          <button
            type="button"
            onClick={onSurpriseMe}
            disabled={surpriseLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold bg-accent-400/20 hover:bg-accent-400/35 text-neutral-900 dark:bg-accent-400/15 dark:hover:bg-accent-400/25 dark:text-accent-300 border border-accent-600/30 dark:border-accent-400/30 transition-colors disabled:opacity-50"
            title="Pick a random manga"
          >
            {surpriseLoading ? (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            )}
            <span className="hidden sm:inline">Surprise Me</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-accent-500/60 hover:text-neutral-900 dark:hover:text-accent-400 transition-colors"
            aria-label={themeMounted ? (isDark ? 'Switch to light mode' : 'Switch to dark mode') : 'Toggle theme'}
            title={themeMounted ? (isDark ? 'Light mode' : 'Dark mode') : 'Toggle theme'}
          >
            {!themeMounted || isDark ? (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.364-6.364-1.414 1.414M7.05 16.95l-1.414 1.414m12.728 0-1.414-1.414M7.05 7.05 5.636 5.636M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
