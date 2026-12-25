'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface HorizontalRailProps {
  children: React.ReactNode;
  className?: string;
  fadeBg?: 'page' | 'modal';
  ariaLabel?: string;
  arrowTopClass?: string;
}

export default function HorizontalRail({
  children,
  className = '',
  fadeBg = 'page',
  ariaLabel,
  arrowTopClass = 'top-[148px] -translate-y-1/2',
}: HorizontalRailProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const wheelTargetRef = useRef<number | null>(null);
  const resetDragTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const hasDraggedRef = useRef(false);
  const shiftDownRef = useRef(false);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const cancelAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    wheelTargetRef.current = null;
  }, []);

  const updateEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(maxScroll - el.scrollLeft > 6);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    const track = trackRef.current;
    if (!el) return;

    updateEdges();
    const rafId = requestAnimationFrame(updateEdges);

    const onScroll = () => updateEdges();
    const onResize = () => updateEdges();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') shiftDownRef.current = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') shiftDownRef.current = false;
    };
    const onBlur = () => {
      shiftDownRef.current = false;
    };

    // Native non-passive wheel listener so Shift + Wheel can cleanly call preventDefault()
    // in Chromium/Brave. Normal vertical wheel (!shiftKey) NEVER calls preventDefault(),
    // so scrolling down the page is never trapped.
    const onWheel = (e: WheelEvent) => {
      if (!e.shiftKey && !shiftDownRef.current) {
        cancelAnimation();
        return;
      }

      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(rawDelta) < 0.5) return;

      e.preventDefault();
      e.stopPropagation();

      const scale =
        e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? Math.round(el.clientWidth * 0.8) : 1;
      const deltaPx = rawDelta * scale;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const base = wheelTargetRef.current !== null ? wheelTargetRef.current : el.scrollLeft;
      wheelTargetRef.current = Math.max(0, Math.min(maxScroll, base + deltaPx));

      if (animFrameRef.current !== null) return;

      const stepGlide = () => {
        const target = wheelTargetRef.current;
        if (target === null) {
          animFrameRef.current = null;
          return;
        }
        const diff = target - el.scrollLeft;
        if (Math.abs(diff) <= 0.8) {
          el.scrollLeft = target;
          wheelTargetRef.current = null;
          animFrameRef.current = null;
          updateEdges();
          return;
        }
        el.scrollLeft += diff * 0.22;
        animFrameRef.current = requestAnimationFrame(stepGlide);
      };

      animFrameRef.current = requestAnimationFrame(stepGlide);
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    window.addEventListener('keyup', onKeyUp, { passive: true });
    window.addEventListener('blur', onBlur);

    const ro = new ResizeObserver(() => updateEdges());
    ro.observe(el);
    if (track) ro.observe(track);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimation();
      if (resetDragTimerRef.current) {
        clearTimeout(resetDragTimerRef.current);
        resetDragTimerRef.current = null;
      }
      if (dragCleanupRef.current) {
        dragCleanupRef.current();
        dragCleanupRef.current = null;
      }
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      ro.disconnect();
    };
  }, [updateEdges, cancelAnimation, children]);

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
          updateEdges();
        }
      };

      animFrameRef.current = requestAnimationFrame(tick);
    },
    [cancelAnimation, updateEdges]
  );

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest('button')) return;
    const el = scrollerRef.current;
    if (!el) return;

    if (dragCleanupRef.current) {
      dragCleanupRef.current();
      dragCleanupRef.current = null;
    }
    if (resetDragTimerRef.current) {
      clearTimeout(resetDragTimerRef.current);
      resetDragTimerRef.current = null;
    }

    cancelAnimation();
    const startX = e.clientX;
    const startScrollLeft = el.scrollLeft;
    let dragging = false;
    hasDraggedRef.current = false;

    const onWindowMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startX;
      if (!dragging && Math.abs(dx) > 6) {
        dragging = true;
        hasDraggedRef.current = true;
        setIsDragging(true);
      }
      if (dragging) {
        el.scrollLeft = startScrollLeft - dx;
      }
    };

    const cleanup = () => {
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
      dragCleanupRef.current = null;
    };

    const onWindowMouseUp = () => {
      cleanup();
      if (dragging) {
        setIsDragging(false);
        // Clear flag on next tick so only the synthetic click from this drag is suppressed
        resetDragTimerRef.current = setTimeout(() => {
          hasDraggedRef.current = false;
          resetDragTimerRef.current = null;
        }, 0);
      } else {
        hasDraggedRef.current = false;
      }
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('mousemove', onWindowMouseMove, { passive: true });
    window.addEventListener('mouseup', onWindowMouseUp);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (hasDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      hasDraggedRef.current = false;
      if (resetDragTimerRef.current) {
        clearTimeout(resetDragTimerRef.current);
        resetDragTimerRef.current = null;
      }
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
    <div
      className="relative group/rail -my-3"
      onMouseEnter={updateEdges}
      role="region"
      aria-label={ariaLabel}
    >
      {/* Scroller — scrollbar completely hidden; vertical wheel & touch always scroll page naturally */}
      <div
        ref={scrollerRef}
        onTouchStart={cancelAnimation}
        onMouseDown={handleMouseDown}
        onClickCapture={handleClickCapture}
        onDragStart={(e) => e.preventDefault()}
        className={`overflow-x-auto overflow-y-hidden hide-scrollbar select-none py-3 ${
          isDragging ? 'cursor-grabbing [&_*]:!cursor-grabbing' : ''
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
            className={`hidden md:block pointer-events-none absolute inset-y-3 left-0 w-16 z-10 transition-opacity duration-300 ${leftFadeClass}`}
          />
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            aria-label={ariaLabel ? `Scroll ${ariaLabel} left` : 'Scroll left'}
            className={`hidden md:flex items-center justify-center absolute left-2 ${arrowTopClass} z-20 h-11 w-11 rounded-full bg-white/95 dark:bg-neutral-900/95 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white shadow-lg cs-hover-light-sm hover:text-neutral-950 dark:hover:text-white hover:scale-105 opacity-0 group-hover/rail:opacity-100 focus-visible:opacity-100`}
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
            className={`hidden md:block pointer-events-none absolute inset-y-3 right-0 w-16 z-10 transition-opacity duration-300 ${rightFadeClass}`}
          />
          <button
            type="button"
            onClick={() => scrollByPage(1)}
            aria-label={ariaLabel ? `Scroll ${ariaLabel} right` : 'Scroll right'}
            className={`hidden md:flex items-center justify-center absolute right-2 ${arrowTopClass} z-20 h-11 w-11 rounded-full bg-white/95 dark:bg-neutral-900/95 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white shadow-lg cs-hover-light-sm hover:text-neutral-950 dark:hover:text-white hover:scale-105 opacity-0 group-hover/rail:opacity-100 focus-visible:opacity-100`}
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
