'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import styles from './MangaAutocomplete.module.css';

interface MangaSuggestion {
  id: number;
  title: string;
  cover: string;
  matchedOn?: string; // The text that matched (could be from synonyms or other titles)
}

interface MangaAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: MangaSuggestion) => void;
  placeholder?: string;
  suggestions: MangaSuggestion[];
  loading: boolean;
  className?: string;
}

const MangaAutocomplete = ({
  value,
  onChange,
  onSelect,
  placeholder = 'Search for manga...',
  suggestions,
  loading,
  className = '',
}: MangaAutocompleteProps) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        inputRef.current &&
        !inputRef.current.contains(event.target as Node) &&
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    
    // Show suggestions if there's input text
    if (newValue.trim().length > 0) {
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion: MangaSuggestion) => {
    onSelect(suggestion);
    onChange(suggestion.title); // Update input with the selected title
    setShowSuggestions(false);
  };

  const handleInputFocus = () => {
    if (value.trim().length > 0 && suggestions.length > 0) {
      setShowSuggestions(true);
    }
  };

  return (
    <div className={`relative w-full ${className}`}>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
        placeholder={placeholder}
        className="w-full px-6 py-4 pr-16 text-lg bg-white dark:bg-neutral-800 border border-accent-300 dark:border-accent-700 rounded-xl focus:ring-2 focus:ring-accent-500 focus:border-transparent shadow-lg transition-all duration-200 text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-400"
        aria-autocomplete="list"
      />
      
      {/* Suggestions dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div 
          ref={suggestionsRef}
          className={`absolute z-50 w-full mt-1 bg-white dark:bg-neutral-800 border border-accent-200 dark:border-accent-700 rounded-lg shadow-xl max-h-80 overflow-y-auto ${styles.scrollbarHide}`}
        >
          <ul className="py-2">
            {suggestions.map((suggestion) => (
              <li 
                key={suggestion.id} 
                onClick={() => handleSuggestionClick(suggestion)}
                className="px-4 py-2 hover:bg-accent-50 dark:hover:bg-accent-900/30 cursor-pointer transition-colors duration-150 flex items-center"
              >
                <div className="flex-grow">
                  <div className="font-medium text-neutral-900 dark:text-white">
                    {suggestion.title}
                  </div>
                  {suggestion.matchedOn && suggestion.matchedOn !== suggestion.title && (
                    <div className="text-sm text-neutral-500 dark:text-neutral-400">
                      Matched: {suggestion.matchedOn}
                    </div>
                  )}
                </div>
                {suggestion.cover && (
                  <div className="ml-4 flex-shrink-0 relative w-12 h-16 rounded overflow-hidden bg-neutral-100 dark:bg-neutral-700">
                    <Image
                      src={suggestion.cover}
                      alt={suggestion.title}
                      fill
                      className="object-cover"
                      sizes="48px"
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        img.src = '/placeholder-comic.jpg';
                      }}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      
      {/* Loading indicator */}
      {loading && (
        <div className="absolute right-14 top-1/2 transform -translate-y-1/2">
          <div className="animate-spin h-5 w-5 border-2 border-accent-500 border-t-transparent rounded-full"></div>
        </div>
      )}
    </div>
  );
};

export default MangaAutocomplete;