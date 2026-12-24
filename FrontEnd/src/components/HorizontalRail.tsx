'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface HorizontalRailProps {
  children: React.ReactNode;
  className?: string;
  fadeBg?: 'page' | 'modal';
  ariaLabel?: string;
}

export default function HorizontalRail({
  children,
  className = '',
  fadeBg = 'page',
  ariaLabel,
}: HorizontalRailProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const isPointerDownRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const cancelAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  const updateEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    const track = trackRef.current;
    if (!el) return;

    updateEdges();
    const onScroll = () => updateEdges();
    el.addEventListener('scroll', onScroll, { passive: true });

    const ro = new ResizeObserver(() => updateEdges());
    ro.observe(el);
    if (track) ro.observe(track);

    return () => {
      cancelAnimation();
      el.removeEventListener('scroll', onScroll);
      ro.disconnect();
    };
  }, [updateEdges, cancelAnimation]);

  const scrollByPage = useCallback(
    (direction: -1 | 1) => {
      const el = scrollerRef.current;
      if (!el) return;
      cancelAnimation();

      const distance = Math.round(el.clientWidth * 0.82) * direction;
      const from = el.scrollLeft;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const target = Math.max(0, Math.min(maxScroll, from + distance));
      const delta = target - from;
      if (Math.abs(delta) < 1) return;

      const duration = 520;
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        // Smooth quintic ease-out curve (Netflix-style silky glide)
        const eased = 1 - Math.pow(1 - t, 5);
        el.scrollLeft = from + delta * eased;
        if (t < 1) {
          animFrameRef.current = requestAnimationFrame(tick);
        } else {
          animFrameRef.current = null;
        }
      };

      animFrameRef.current = requestAnimationFrame(tick);
    },
    [cancelAnimation]
  );

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    cancelAnimation();
    isPointerDownRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.clientX;
    startScrollLeftRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current) return;
    const el = scrollerRef.current;
    if (!el) return;
    const dx = e.clientX - startXRef.current;
    if (!hasDraggedRef.current && Math.abs(dx) > 6) {
      hasDraggedRef.current = true;
      setIsDragging(true);
    }
    if (hasDraggedRef.current) {
      el.scrollLeft = startScrollLeftRef.current - dx;
    }
  };

  const endDrag = () => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;
    if (isDragging) setIsDragging(false);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (hasDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      hasDraggedRef.current = false;
    }
  };

  const leftFadeClass =
    fadeBg === 'modal'
      ? 'bg-gradient-to-r from-white dark:from-neutral-900 to-transparent'
      : 'bg-gradient-to-r from-neutral-50 dark:from-neutral-950 to-transparent';

  const rightFadeClass =
    fadeBg === 'modal'
      ? 'bg-gradient-to-l from-white dark:from-neutral-900 to-transparent'
      : 'bg-gradient-to-l from-neutral-50 dark:from-neutral-950 to-transparent';

  return (
    <div className="relative group/rail" role="region" aria-label={ariaLabel}>
      {/* Scroller — scrollbar completely hidden; vertical wheel always scrolls page naturally */}
      <div
        ref={scrollerRef}
        onWheel={cancelAnimation}
        onTouchStart={cancelAnimation}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={endDrag}
        onMouseLeave={endDrag}
        onClickCapture={handleClickCapture}
        onDragStart={(e) => e.preventDefault()}
        className={`overflow-x-auto hide-scrollbar select-none ${
          isDragging ? 'cursor-grabbing' : ''
        }`}
      >
        <div ref={trackRef} className={`flex w-max min-w-full ${className}`}>
          {children}
        </div>
      </div>

      {/* Left edge fade + hover-revealed arrow */}
      {canScrollLeft && (
        <>
          <div
            aria-hidden="true"
            className={`hidden md:block pointer-events-none absolute inset-y-0 left-0 w-16 z-10 transition-opacity duration-300 ${leftFadeClass}`}
          />
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            aria-label={ariaLabel ? `Scroll ${ariaLabel} left` : 'Scroll left'}
            className="hidden md:flex items-center justify-center absolute left-2 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rounded-full bg-white/95 dark:bg-neutral-900/95 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white shadow-lg hover:border-accent-400 hover:text-accent-600 dark:hover:text-accent-400 hover:scale-105 opacity-0 group-hover/rail:opacity-100 focus-visible:opacity-100 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </>
      )}

      {/* Right edge fade + hover-revealed arrow */}
      {canScrollRight && (
        <>
          <div
            aria-hidden="true"
            className={`hidden md:block pointer-events-none absolute inset-y-0 right-0 w-16 z-10 transition-opacity duration-300 ${rightFadeClass}`}
          />
          <button
            type="button"
            onClick={() => scrollByPage(1)}
            aria-label={ariaLabel ? `Scroll ${ariaLabel} right` : 'Scroll right'}
            className="hidden md:flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rounded-full bg-white/95 dark:bg-neutral-900/95 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white shadow-lg hover:border-accent-400 hover:text-accent-600 dark:hover:text-accent-400 hover:scale-105 opacity-0 group-hover/rail:opacity-100 focus-visible:opacity-100 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
