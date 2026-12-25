'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import HorizontalRail from '@/components/HorizontalRail';
import { api } from '@/lib/api';
import { getHighResCover } from '@/lib/images';
import type { Comic, ComicDetail, LibraryEntry, ReadingStatus } from '@/types/manga';

interface MangaModalProps {
  comic: Comic | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectComic: (comic: Comic) => void;
  onFindSimilar: (comic: Comic) => void;
  onAddToBlend: (comic: Comic) => void;
  onGenreClick: (genre: string) => void;
  libraryEntry?: LibraryEntry;
  onSetStatus: (comic: Comic, status: ReadingStatus | undefined) => void;
  onToggleFavorite: (comic: Comic) => void;
  feedbackValue?: 'good' | 'bad';
  onFeedback: (comicId: number, value: 'good' | 'bad') => void;
  onHide: (comicId: number) => void;
  showAdult: boolean;
  isBase?: boolean;
}

const STATUS_BUTTONS: Array<{ value: ReadingStatus; label: string }> = [
  { value: 'plan_to_read', label: 'Plan to Read' },
  { value: 'reading', label: 'Reading' },
  { value: 'completed', label: 'Completed' },
];

function RelatedCoverCard({
  rel,
  onClick,
}: {
  rel: Comic;
  onClick: () => void;
}) {
  const [src, setSrc] = useState(getHighResCover(rel.coverLarge, rel.cover));
  const [loaded, setLoaded] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-28 sm:w-32 flex-shrink-0 text-left group"
    >
      <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 group-hover:border-neutral-300 dark:group-hover:border-white/20 group-hover:shadow-[0_8px_22px_-6px_rgba(0,0,0,0.65),0_0_20px_-5px_rgba(250,204,21,0.22)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
        {!loaded && <div className="absolute inset-0 skeleton" aria-hidden="true" />}
        <Image
          src={src}
          alt={rel.title}
          fill
          draggable={false}
          loading="lazy"
          decoding="async"
          quality={80}
          className={`object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          sizes="160px"
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (src !== '/placeholder-comic.svg') {
              setSrc('/placeholder-comic.svg');
            } else {
              setLoaded(true);
            }
          }}
        />
        {rel.matchScore != null && (
          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-accent-400 text-neutral-950">
            {rel.matchScore.toFixed(0)}%
          </span>
        )}
      </div>
      <p className="mt-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 line-clamp-2 group-hover:text-accent-700 dark:group-hover:text-accent-400">
        {rel.title}
      </p>
    </button>
  );
}

export default function MangaModal({
  comic,
  isOpen,
  onClose,
  onSelectComic,
  onFindSimilar,
  onAddToBlend,
  onGenreClick,
  libraryEntry,
  onSetStatus,
  onToggleFavorite,
  feedbackValue,
  onFeedback,
  onHide,
  showAdult,
  isBase = false,
}: MangaModalProps) {
  const [detail, setDetail] = useState<ComicDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(Boolean(isOpen && comic));
  const [coverSrc, setCoverSrc] = useState(
    comic ? getHighResCover(comic.coverLarge, comic.cover) : '/placeholder-comic.svg'
  );
  const [coverLoaded, setCoverLoaded] = useState(false);
  const [bannerLoaded, setBannerLoaded] = useState(false);

  useEffect(() => {
    if (!comic || !isOpen) {
      setDetail(null);
      setDetailLoading(false);
      return;
    }

    setDetail(null);
    setDetailLoading(true);
    setCoverLoaded(false);
    setBannerLoaded(false);
    setCoverSrc(getHighResCover(comic.coverLarge, comic.cover));

    const controller = new AbortController();
    api
      .mangaDetail(comic.id, showAdult, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setDetail(res);
          const nextCover = getHighResCover(res.coverLarge, res.cover);
          setCoverSrc((prev) => {
            if (prev !== nextCover) {
              setCoverLoaded(false);
            }
            return nextCover;
          });
        }
      })
      .catch(() => {
        // Keep base comic data if detail endpoint fails
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setDetailLoading(false);
        }
      });

    return () => controller.abort();
  }, [comic, isOpen, showAdult]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !comic) return null;

  // Strictly guard so a previous card's detail can NEVER flash
  const activeDetail = detail && detail.id === comic.id ? detail : null;
  const active = activeDetail ? { ...comic, ...activeDetail } : comic;
  const matchScore = comic.matchScore ?? null;
  const similarItems = activeDetail?.similar ?? [];
  const isFav = libraryEntry?.favorite ?? false;
  const hasDesc = Boolean(active.desc && active.desc !== 'No description available.');

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-3 sm:p-6">
        <div className="relative w-full max-w-4xl rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden my-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Optional banner header with shimmer */}
          {active.bannerImage ? (
            <div className="relative h-32 sm:h-44 w-full bg-neutral-900 overflow-hidden">
              {!bannerLoaded && <div className="absolute inset-0 skeleton" aria-hidden="true" />}
              <Image
                src={active.bannerImage}
                alt=""
                fill
                quality={85}
                className={`object-cover transition-opacity duration-300 ${
                  bannerLoaded ? 'opacity-55' : 'opacity-0'
                }`}
                sizes="100vw"
                onLoad={() => setBannerLoaded(true)}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-white dark:from-neutral-900 via-transparent to-black/30" />
            </div>
          ) : (
            <div className="h-6 sm:h-8 w-full bg-gradient-to-r from-accent-400/20 via-accent-400/10 to-transparent" />
          )}

          <div className={`px-5 sm:px-8 pb-8 ${active.bannerImage ? '-mt-16 relative z-10' : ''}`}>
            <div className="flex flex-col md:flex-row gap-6">
              {/* Cover Column */}
              <div className="flex-shrink-0 mx-auto md:mx-0 w-44 sm:w-52">
                <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl border-2 border-white dark:border-neutral-800 bg-neutral-200 dark:bg-neutral-800">
                  {!coverLoaded && <div className="absolute inset-0 skeleton" aria-hidden="true" />}
                  <Image
                    src={coverSrc}
                    alt={`Cover for ${active.title}`}
                    fill
                    quality={90}
                    className={`object-cover transition-opacity duration-300 ${
                      coverLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                    sizes="(max-width: 768px) 220px, 280px"
                    onLoad={() => setCoverLoaded(true)}
                    onError={() => {
                      if (coverSrc !== '/placeholder-comic.svg') {
                        setCoverSrc('/placeholder-comic.svg');
                      } else {
                        setCoverLoaded(true);
                      }
                    }}
                  />
                  {(isBase || matchScore != null) && (
                    <div
                      className={`absolute top-2.5 left-2.5 rounded-full px-3 py-1 text-xs font-extrabold shadow-md ${
                        isBase ? 'bg-emerald-500 text-white' : 'bg-accent-400 text-neutral-950'
                      }`}
                    >
                      {isBase ? 'Base Manga' : `${matchScore!.toFixed(1)}% Match`}
                    </div>
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(active)}
                    className={`w-full py-2.5 px-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors border ${
                      isFav
                        ? 'bg-accent-400 text-neutral-950 border-accent-400'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700 cs-hover-light-sm'
                    }`}
                  >
                    <svg className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                    </svg>
                    {isFav ? 'Favorited' : 'Favorite'}
                  </button>

                  <a
                    href={active.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-3 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 transition-colors"
                  >
                    View on AniList
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              </div>

              {/* Info Column */}
              <div className="flex-grow min-w-0 space-y-5">
                <div>
                  <h2 id="modal-title" className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white leading-tight">
                    {active.title}
                  </h2>
                  {active.altTitle && active.altTitle !== active.title && (
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                      {active.altTitle}
                    </p>
                  )}

                  {/* Stats row */}
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    {active.origin && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-neutral-900 text-accent-400 dark:bg-accent-400/20 dark:text-accent-300">
                        {active.origin}
                      </span>
                    )}
                    {active.averageScore != null && active.averageScore > 0 && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-accent-400/25 text-neutral-900 dark:bg-neutral-800 dark:text-accent-400">
                        ★ {Math.round(active.averageScore)}% Score
                      </span>
                    )}
                    {active.status && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        {active.status.replace(/_/g, ' ')}
                      </span>
                    )}
                    {active.year && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        {active.year}
                      </span>
                    )}
                    {active.chapters != null && active.chapters > 0 && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        {active.chapters} chapters
                      </span>
                    )}
                    {active.volumes != null && active.volumes > 0 && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        {active.volumes} vols
                      </span>
                    )}
                    {active.popularity != null && active.popularity > 0 && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        {active.popularity.toLocaleString()} readers
                      </span>
                    )}
                  </div>

                  {active.authors && active.authors.length > 0 ? (
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-2.5">
                      Creators:{' '}
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">
                        {active.authors.join(', ')}
                      </span>
                    </p>
                  ) : detailLoading && !activeDetail ? (
                    <div className="h-3.5 w-44 rounded skeleton mt-3" aria-hidden="true" />
                  ) : null}
                </div>

                {/* Match Score bar */}
                {matchScore != null && !isBase && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-neutral-600 dark:text-neutral-400">Semantic Match</span>
                      <span className="text-neutral-900 dark:text-accent-400 font-extrabold">
                        {matchScore.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-accent-600 to-accent-400 transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, matchScore))}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Synopsis (with skeleton fallback while hydrating) */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
                    Synopsis
                  </h3>
                  {detailLoading && !hasDesc ? (
                    <div className="space-y-2 py-1" aria-hidden="true">
                      <div className="h-3.5 w-full rounded skeleton" />
                      <div className="h-3.5 w-11/12 rounded skeleton" />
                      <div className="h-3.5 w-4/5 rounded skeleton" />
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line max-h-48 overflow-y-auto pr-1 cs-scrollbar">
                      {active.desc}
                    </p>
                  )}
                </div>

                {/* Genres & Tags */}
                {(active.genres?.length || active.tags?.length || (detailLoading && !activeDetail)) ? (
                  <div className="space-y-2">
                    {active.genres && active.genres.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {active.genres.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => {
                              onGenreClick(g);
                              onClose();
                            }}
                            className="px-2.5 py-1 rounded-full text-xs font-semibold bg-accent-400/20 hover:bg-accent-400/40 text-neutral-900 dark:bg-accent-400/15 dark:hover:bg-accent-400/30 dark:text-accent-300 border border-accent-600/25 dark:border-accent-400/30 transition-colors"
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    )}
                    {active.tags && active.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {active.tags.slice(0, 10).map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded-md text-[11px] bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    ) : detailLoading && !activeDetail ? (
                      <div className="flex flex-wrap gap-1.5" aria-hidden="true">
                        {Array.from({ length: 4 }).map((_, idx) => (
                          <div key={idx} className="h-5 w-16 rounded-md skeleton" />
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Reading List status selector */}
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Reading List
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_BUTTONS.map((btn) => {
                      const activeStatus = libraryEntry?.status === btn.value;
                      return (
                        <button
                          key={btn.value}
                          type="button"
                          onClick={() => onSetStatus(active, activeStatus ? undefined : btn.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            activeStatus
                              ? 'bg-neutral-900 text-accent-400 border-neutral-900 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                              : 'bg-neutral-50 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 cs-hover-light-sm'
                          }`}
                        >
                          {activeStatus ? '✓ ' : ''}
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => {
                      onFindSimilar(active);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-accent-400 hover:bg-accent-300 text-neutral-950 transition-colors"
                  >
                    Find Similar to This
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToBlend(active);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition-colors"
                  >
                    + Add to Mix & Match
                  </button>

                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onFeedback(active.id, 'good')}
                      title="Good recommendation"
                      aria-label="Thumbs up"
                      className={`p-2 rounded-lg border transition-colors ${
                        feedbackValue === 'good'
                          ? 'bg-emerald-500 text-white border-emerald-500'
                          : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-emerald-500/60'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => onFeedback(active.id, 'bad')}
                      title="Poor recommendation"
                      aria-label="Thumbs down"
                      className={`p-2 rounded-lg border transition-colors ${
                        feedbackValue === 'bad'
                          ? 'bg-red-500 text-white border-red-500'
                          : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-red-500/60'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3H10zM17 2h3a2 2 0 012 2v7a2 2 0 01-2 2h-3" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onHide(active.id);
                        onClose();
                      }}
                      title="Hide from results"
                      className="px-2.5 py-2 rounded-lg text-xs font-semibold border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:text-red-500 hover:border-red-500/50 transition-colors"
                    >
                      Hide
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Inline You Might Also Like strip */}
            {(detailLoading || similarItems.length > 0) && (
              <div className="mt-7 pt-6 border-t border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-3">
                  You Might Also Like
                </h3>
                {detailLoading && !activeDetail ? (
                  <div className="flex gap-3 overflow-hidden" aria-hidden="true">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="w-28 flex-shrink-0">
                        <div className="aspect-[3/4] rounded-xl skeleton" />
                        <div className="h-3 mt-2 rounded skeleton w-4/5" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <HorizontalRail className="gap-3" fadeBg="modal" ariaLabel="You Might Also Like" arrowTopClass="top-[86px] -translate-y-1/2">
                    {similarItems.map((rel) => (
                      <RelatedCoverCard
                        key={rel.id}
                        rel={rel}
                        onClick={() => onSelectComic(rel)}
                      />
                    ))}
                  </HorizontalRail>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
