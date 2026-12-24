'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { getThumbCover } from '@/lib/images';
import type { MangaSuggestion } from '@/types/manga';

interface SuggestionRowProps {
  suggestion: MangaSuggestion;
  isActive: boolean;
  onMouseEnter: () => void;
  onClick: () => void;
}

function SuggestionRow({ suggestion, isActive, onMouseEnter, onClick }: SuggestionRowProps) {
  const [imgSrc, setImgSrc] = useState(getThumbCover(suggestion.cover));

  useEffect(() => {
    setImgSrc(getThumbCover(suggestion.cover));
  }, [suggestion.cover]);

  return (
    <li
      role="option"
      aria-selected={isActive}
      onMouseEnter={onMouseEnter}
      onMouseDown={(e) => {
        // Prevent input blur before click registers
        e.preventDefault();
        onClick();
      }}
      className={`px-3.5 py-2.5 cursor-pointer transition-colors flex items-center gap-3 ${
        isActive
          ? 'bg-accent-400/20 dark:bg-accent-400/15'
          : 'hover:bg-neutral-100 dark:hover:bg-neutral-800/80'
      }`}
    >
      <div className="flex-shrink-0 relative w-10 h-14 rounded-md overflow-hidden bg-neutral-200 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
        <Image
          src={imgSrc}
          alt={suggestion.title}
          fill
          quality={85}
          className="object-cover"
          sizes="64px"
          onError={() => setImgSrc('/placeholder-comic.svg')}
        />
      </div>
      <div className="flex-grow min-w-0">
        <div className="font-semibold text-sm text-neutral-900 dark:text-white truncate">
          {suggestion.title}
        </div>
        {suggestion.matchedOn && suggestion.matchedOn !== suggestion.title && (
          <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
            aka {suggestion.matchedOn}
          </div>
        )}
        <div className="flex items-center gap-2 mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
          {suggestion.origin && (
            <span className="px-1.5 py-0.5 rounded bg-neutral-200/80 dark:bg-neutral-800 font-medium text-neutral-700 dark:text-neutral-300">
              {suggestion.origin}
            </span>
          )}
          {suggestion.year && <span>{suggestion.year}</span>}
          {suggestion.score != null && suggestion.score > 0 && (
            <span className="text-accent-700 dark:text-accent-400 font-semibold">
              ★ {Math.round(suggestion.score)}%
            </span>
          )}
        </div>
      </div>
    </li>
  );
}

interface MangaAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: MangaSuggestion) => void;
  onFocus?: () => void;
  placeholder?: string;
  suggestions: MangaSuggestion[];
  loading: boolean;
  className?: string;
  inputClassName?: string;
  autoClearOnSelect?: boolean;
}

export default function MangaAutocomplete({
  value,
  onChange,
  onSelect,
  onFocus,
  placeholder = 'Search for manga...',
  suggestions,
  loading,
  className = '',
  inputClassName = '',
  autoClearOnSelect = false,
}: MangaAutocompleteProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();

  useEffect(() => {
    setActiveIndex(-1);
  }, [suggestions]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (activeIndex < 0 || !listRef.current) return;
    const item = listRef.current.children[activeIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const commitSelect = (suggestion: MangaSuggestion) => {
    onSelect(suggestion);
    onChange(autoClearOnSelect ? '' : suggestion.title);
    setShowSuggestions(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === 'ArrowDown' && suggestions.length > 0) {
        setShowSuggestions(true);
        setActiveIndex(0);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      commitSelect(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <input
        type="text"
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          onChange(next);
          setShowSuggestions(next.trim().length > 0);
        }}
        onFocus={() => {
          onFocus?.();
          if (value.trim().length > 0 && suggestions.length > 0) {
            setShowSuggestions(true);
          }
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={
          inputClassName ||
          'w-full px-5 py-4 pr-16 text-base sm:text-lg bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent shadow-sm transition-all text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-400'
        }
        aria-autocomplete="list"
        aria-controls={listboxId}
        aria-expanded={showSuggestions && suggestions.length > 0}
        role="combobox"
      />

      {loading && (
        <div className="absolute right-16 top-1/2 -translate-y-1/2 pointer-events-none">
          <div className="animate-spin h-4 w-4 border-2 border-accent-500 border-t-transparent rounded-full" />
        </div>
      )}

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-2xl shadow-2xl max-h-80 overflow-y-auto cs-scrollbar">
          <ul id={listboxId} ref={listRef} role="listbox" className="py-1.5 divide-y divide-neutral-100 dark:divide-neutral-800/70">
            {suggestions.map((suggestion, index) => (
              <SuggestionRow
                key={suggestion.id}
                suggestion={suggestion}
                isActive={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => commitSelect(suggestion)}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
