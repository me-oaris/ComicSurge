'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useInView } from '@/hooks/useInView';
import { getHighResCover } from '@/lib/images';
import type { Comic } from '@/types/manga';

interface MangaCardProps {
  comic: Comic;
  onClick: (comic: Comic) => void;
  isBase?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (comic: Comic) => void;
  onFindSimilar?: (comic: Comic) => void;
  onHide?: (comicId: number) => void;
  showMatchBadge?: boolean;
  compact?: boolean;
}

const STATUS_DOT: Record<string, string> = {
  FINISHED: 'bg-emerald-500',
  RELEASING: 'bg-sky-500',
  HIATUS: 'bg-amber-500',
  CANCELLED: 'bg-red-500',
};

const STATUS_LABEL: Record<string, string> = {
  FINISHED: 'Finished',
  RELEASING: 'Ongoing',
  HIATUS: 'Hiatus',
  CANCELLED: 'Cancelled',
  NOT_YET_RELEASED: 'Upcoming',
};

export default function MangaCard({
  comic,
  onClick,
  isBase = false,
  isFavorite = false,
  onToggleFavorite,
  onFindSimilar,
  onHide,
  showMatchBadge = true,
  compact = false,
}: MangaCardProps) {
  const { ref: cardRef, inView } = useInView<HTMLElement>('200px 120px');
  const preferredCover = getHighResCover(comic.coverLarge, comic.cover);
  const [imgSrc, setImgSrc] = useState(preferredCover);
  const [triedFallback, setTriedFallback] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setImgSrc(getHighResCover(comic.coverLarge, comic.cover));
    setTriedFallback(false);
    setLoaded(false);
  }, [comic.coverLarge, comic.cover]);

  const matchVal = comic.matchScore ?? (showMatchBadge ? comic.score : null);
  const statusKey = (comic.status || '').toUpperCase();
  const statusLabel = STATUS_LABEL[statusKey] || null;
  const statusDot = STATUS_DOT[statusKey] || 'bg-accent-400';

  return (
    <article
      ref={cardRef}
      className={`group flex flex-col bg-white dark:bg-neutral-900 rounded-2xl border overflow-hidden cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${
        isBase
          ? 'border-emerald-500/70 ring-1 ring-emerald-500/30'
          : 'border-neutral-200 dark:border-neutral-800 hover:border-accent-500/70 dark:hover:border-accent-400/60'
      } ${compact ? 'w-[172px] sm:w-[205px] flex-shrink-0' : 'w-full'}`}
      onClick={() => onClick(comic)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(comic);
        }
      }}
      aria-label={`View details for ${comic.title}`}
    >
      <div className="relative w-full aspect-[3/4] overflow-hidden bg-neutral-200 dark:bg-neutral-800">
        {!loaded && <div className="absolute inset-0 skeleton" aria-hidden="true" />}
        {inView && (
          <Image
            src={imgSrc}
            alt={`Cover for ${comic.title}`}
            fill
            loading="lazy"
            decoding="async"
            quality={80}
            className={`object-cover object-center transition-all duration-300 group-hover:scale-[1.03] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
            sizes={compact ? '205px' : '(max-width: 640px) 46vw, (max-width: 1024px) 25vw, 240px'}
            onLoad={() => setLoaded(true)}
            onError={() => {
              if (!triedFallback && comic.cover && comic.cover !== imgSrc) {
                setTriedFallback(true);
                setImgSrc(comic.cover);
              } else if (imgSrc !== '/placeholder-comic.svg') {
                setImgSrc('/placeholder-comic.svg');
              } else {
                setLoaded(true);
              }
            }}
          />
        )}

        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/65 via-black/25 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 via-black/20 to-transparent pointer-events-none" />

        {/* Top-left origin & AniList score */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
          {comic.origin && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-black/70 text-white backdrop-blur-sm">
              {comic.origin}
            </span>
          )}
          {comic.averageScore != null && comic.averageScore > 0 && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/70 text-accent-400 backdrop-blur-sm">
              ★ {Math.round(comic.averageScore)}
            </span>
          )}
        </div>

        {/* Top-right hover quick actions */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(comic);
              }}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              title={isFavorite ? 'Unfavorite' : 'Favorite'}
              className={`p-1.5 rounded-lg backdrop-blur-sm transition-colors ${
                isFavorite
                  ? 'bg-accent-400 text-neutral-950'
                  : 'bg-black/65 text-white hover:bg-accent-400 hover:text-neutral-950'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
              </svg>
            </button>
          )}
          {onFindSimilar && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFindSimilar(comic);
              }}
              aria-label={`Find manga similar to ${comic.title}`}
              title="Find similar"
              className="p-1.5 rounded-lg bg-black/65 text-white hover:bg-accent-400 hover:text-neutral-950 backdrop-blur-sm transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
              </svg>
            </button>
          )}
          {onHide && !isBase && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onHide(comic.id);
              }}
              aria-label={`Hide ${comic.title}`}
              title="Not interested"
              className="p-1.5 rounded-lg bg-black/65 text-white hover:bg-red-500 backdrop-blur-sm transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Bottom-right match score / base pill */}
        {(isBase || (showMatchBadge && matchVal != null && matchVal > 0)) && (
          <div
            className={`absolute bottom-2 right-2 rounded-full px-2.5 py-0.5 shadow-md text-xs font-extrabold ${
              isBase
                ? 'bg-emerald-500 text-white'
                : 'bg-accent-400 text-neutral-950'
            }`}
          >
            {isBase ? 'Base' : `${matchVal!.toFixed(1)}%`}
          </div>
        )}
      </div>

      <div className="p-3.5 flex flex-col flex-grow gap-1.5">
        <h3 className="font-bold text-sm leading-snug text-neutral-900 dark:text-white line-clamp-2 group-hover:text-accent-700 dark:group-hover:text-accent-400 transition-colors">
          {comic.title}
        </h3>

        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-neutral-500 dark:text-neutral-400 mt-auto">
          {statusLabel && (
            <span className="inline-flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
              {statusLabel}
            </span>
          )}
          {comic.year && <span>{comic.year}</span>}
          {comic.chapters != null && comic.chapters > 0 && <span>{comic.chapters} ch</span>}
        </div>

        {comic.genres && comic.genres.length > 0 && !compact && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {comic.genres.slice(0, 2).map((genre) => (
              <span
                key={genre}
                className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400"
              >
                {genre}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
