'use client';

import { useRef, useState } from 'react';
import MangaCard from '@/components/MangaCard';
import type { Comic, LibraryEntry, ReadingStatus } from '@/types/manga';

type LibraryTab = 'all' | 'favorites' | ReadingStatus;

interface LibraryViewProps {
  entries: LibraryEntry[];
  hiddenCount: number;
  positiveTasteCount: number;
  onComicClick: (comic: Comic) => void;
  onToggleFavorite: (comic: Comic) => void;
  onFindSimilar: (comic: Comic) => void;
  onRecommendFromLibrary: () => void;
  onClearHidden: () => void;
  onExportJson: () => string;
  onImportJson: (raw: string) => { ok: boolean; count: number; error?: string };
}

const TABS: Array<{ id: LibraryTab; label: string }> = [
  { id: 'all', label: 'All Saved' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'reading', label: 'Reading' },
  { id: 'plan_to_read', label: 'Plan to Read' },
  { id: 'completed', label: 'Completed' },
];

export default function LibraryView({
  entries,
  hiddenCount,
  positiveTasteCount,
  onComicClick,
  onToggleFavorite,
  onFindSimilar,
  onRecommendFromLibrary,
  onClearHidden,
  onExportJson,
  onImportJson,
}: LibraryViewProps) {
  const [tab, setTab] = useState<LibraryTab>('all');
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = entries.filter((entry) => {
    if (tab === 'all') return true;
    if (tab === 'favorites') return entry.favorite;
    return entry.status === tab;
  });

  const handleExport = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `comicsurge-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportJson(String(reader.result || ''));
      setImportMsg(
        result.ok ? `Imported ${result.count} saved titles.` : result.error || 'Import failed.'
      );
      setTimeout(() => setImportMsg(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-neutral-900 dark:text-white">
            My Reading Library
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Stored locally in your browser. Export anytime to back up or move devices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={positiveTasteCount === 0}
            onClick={onRecommendFromLibrary}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-accent-400 hover:bg-accent-300 disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-500 text-neutral-950 transition-colors"
          >
            Recommend From My List
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:border-accent-400 transition-colors"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:border-accent-400 transition-colors"
          >
            Import JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={onClearHidden}
              className="px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              Unhide {hiddenCount}
            </button>
          )}
        </div>
      </div>

      {importMsg && (
        <div className="px-4 py-2.5 rounded-xl text-sm font-medium bg-accent-400/20 border border-accent-600/30 text-neutral-900 dark:text-accent-200">
          {importMsg}
        </div>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
        {TABS.map((t) => {
          const count =
            t.id === 'all'
              ? entries.length
              : t.id === 'favorites'
                ? entries.filter((e) => e.favorite).length
                : entries.filter((e) => e.status === t.id).length;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                active
                  ? 'bg-neutral-900 text-accent-400 border-neutral-900 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                  : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-accent-500/60'
              }`}
            >
              {t.label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-neutral-300 dark:border-neutral-700 p-12 text-center">
          <p className="text-neutral-600 dark:text-neutral-400 font-medium">
            No titles saved in this list yet.
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            Star a card or open any manga to add it to Reading, Plan to Read, or Completed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filtered.map((entry) => (
            <MangaCard
              key={entry.comic.id}
              comic={entry.comic}
              showMatchBadge={false}
              isFavorite={entry.favorite}
              onClick={onComicClick}
              onToggleFavorite={onToggleFavorite}
              onFindSimilar={onFindSimilar}
            />
          ))}
        </div>
      )}
    </div>
  );
}
