'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import type { SearchFilters } from '@/types/manga';
import { DEFAULT_FILTERS } from '@/types/manga';

export type ExperienceLevel = 'new' | 'casual' | 'veteran';

export interface OnboardingResult {
  experience: ExperienceLevel;
  query: string;
  filters: SearchFilters;
  label: string;
}

interface OnboardingModalProps {
  isOpen: boolean;
  showAdult: boolean;
  onClose: () => void;
  onComplete: (result: OnboardingResult) => void;
  onChooseSimilar: () => void;
}

interface VibeOption {
  id: string;
  title: string;
  subtitle: string;
  genres: string[];
  terms: string;
}

const VIBE_OPTIONS: VibeOption[] = [
  {
    id: 'epic-fantasy',
    title: 'Action & Epic Fantasy',
    subtitle: 'Big battles, rich worlds, unforgettable quests',
    genres: ['Action', 'Fantasy'],
    terms: 'epic action fantasy adventure battles',
  },
  {
    id: 'cozy',
    title: 'Cozy & Heartwarming',
    subtitle: 'Comforting stories to unwind with',
    genres: ['Slice of Life'],
    terms: 'wholesome heartwarming slice of life comforting characters',
  },
  {
    id: 'romcom',
    title: 'Romance & Comedy',
    subtitle: 'Great chemistry, banter, and laughs',
    genres: ['Romance', 'Comedy'],
    terms: 'romance comedy chemistry sweet banter',
  },
  {
    id: 'dark-psych',
    title: 'Dark & Psychological',
    subtitle: 'Mind games, twists, and high stakes',
    genres: ['Psychological'],
    terms: 'dark psychological thriller mystery twists',
  },
  {
    id: 'scifi',
    title: 'Sci-Fi & New Worlds',
    subtitle: 'Cyberpunk futures, space, and big ideas',
    genres: ['Sci-Fi'],
    terms: 'sci-fi future cyberpunk exploration adventure',
  },
  {
    id: 'progression',
    title: 'Leveling & Progression',
    subtitle: 'Dungeons, power systems, zero to hero',
    genres: ['Action'],
    terms: 'dungeon leveling system overpowered progression growth',
  },
];

const EXPERIENCE_OPTIONS: Array<{ id: ExperienceLevel; title: string; desc: string }> = [
  {
    id: 'new',
    title: 'Brand new',
    desc: 'Point me to welcoming, acclaimed starters.',
  },
  {
    id: 'casual',
    title: "I've read a few",
    desc: 'I know a few hits. Show me what to read next.',
  },
  {
    id: 'veteran',
    title: 'Seasoned reader',
    desc: 'Deep cuts, niche tropes, or match my favorites.',
  },
];

const ORIGIN_CHOICES = [
  { value: 'All', label: 'Any style' },
  { value: 'Manga', label: 'Manga' },
  { value: 'Manhwa', label: 'Manhwa · Full Color' },
  { value: 'Manhua', label: 'Manhua' },
];

type LengthChoice = 'any' | 'short' | 'long';

const LENGTH_CHOICES: Array<{ value: LengthChoice; label: string }> = [
  { value: 'any', label: 'Any length' },
  { value: 'short', label: 'Short & Finished' },
  { value: 'long', label: 'Long Epic' },
];

function useTypewriter(text: string, speedMs = 28) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finishNow = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setDisplayed(text);
    setDone(true);
  }, [text]);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayed(text);
      setDone(true);
      return;
    }

    setDisplayed('');
    setDone(false);
    let idx = 0;

    const tick = () => {
      idx += 1;
      setDisplayed(text.slice(0, idx));
      if (idx >= text.length) {
        setDone(true);
        timerRef.current = null;
        return;
      }
      const ch = text[idx - 1];
      const pause = ch === ',' || ch === '.' || ch === '?' || ch === '—' ? 95 : 0;
      timerRef.current = setTimeout(tick, speedMs + pause);
    };

    timerRef.current = setTimeout(tick, 140);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [text, speedMs]);

  return { displayed, done, finishNow };
}

function TypeHeadline({
  text,
  large = false,
  onDone,
}: {
  text: string;
  large?: boolean;
  onDone?: () => void;
}) {
  const { displayed, done, finishNow } = useTypewriter(text, large ? 32 : 24);
  const notifiedRef = useRef(false);

  useEffect(() => {
    notifiedRef.current = false;
  }, [text]);

  useEffect(() => {
    if (done && !notifiedRef.current) {
      notifiedRef.current = true;
      onDone?.();
    }
  }, [done, onDone]);

  return (
    <h2
      id="onboarding-title"
      onClick={finishNow}
      title={done ? undefined : 'Click to finish typing'}
      className={`${
        large ? 'text-4xl sm:text-6xl' : 'text-3xl sm:text-5xl'
      } font-bold tracking-tight leading-[1.1] text-neutral-950 dark:text-white cursor-default min-h-[1.15em]`}
    >
      <span>{displayed}</span>
      <span className="cs-caret" aria-hidden="true" />
    </h2>
  );
}

export default function OnboardingModal({
  isOpen,
  showAdult,
  onClose,
  onComplete,
  onChooseSimilar,
}: OnboardingModalProps) {
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [revealed, setRevealed] = useState(false);
  const [closing, setClosing] = useState(false);
  const [experience, setExperience] = useState<ExperienceLevel>('new');
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [origin, setOrigin] = useState('All');
  const [length, setLength] = useState<LengthChoice>('any');
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const graceExit = useCallback((fn: () => void) => {
    if (closing) return;
    setClosing(true);
    exitTimerRef.current = setTimeout(() => {
      setClosing(false);
      fn();
    }, 280);
  }, [closing]);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setRevealed(false);
    setClosing(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        graceExit(onClose);
      } else if (e.key === 'Enter' && step === 0) {
        e.preventDefault();
        setRevealed(false);
        setStep(1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, [isOpen, onClose, graceExit, step]);

  if (!isOpen) return null;

  const goTo = (next: 0 | 1 | 2 | 3 | 4) => {
    setRevealed(false);
    setStep(next);
  };

  const toggleVibe = (id: string) => {
    setSelectedVibes((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleFinish = () => {
    const chosen = VIBE_OPTIONS.filter((v) => selectedVibes.includes(v.id));
    const query =
      chosen.length > 0
        ? chosen.map((v) => v.terms).join(' ')
        : 'acclaimed engaging story great characters adventure';

    const genres = chosen.length === 1 ? chosen[0].genres : [];
    const minAnilistScore = experience === 'new' ? 80 : experience === 'casual' ? 75 : null;
    const statuses = length === 'short' ? ['FINISHED'] : [];
    const maxChapters = length === 'short' ? 100 : null;
    const minChapters = length === 'long' ? 150 : null;

    const filters: SearchFilters = {
      ...DEFAULT_FILTERS,
      showAdult,
      origin,
      genres,
      statuses,
      minAnilistScore,
      maxChapters,
      minChapters,
    };

    const label =
      chosen.length > 0
        ? chosen.map((v) => v.title).join(' · ')
        : experience === 'new'
          ? 'Starter Picks'
          : 'Tailored Picks';

    graceExit(() => onComplete({ experience, query, filters, label }));
  };

  const stepSubtext: Record<ExperienceLevel, string> = {
    new: "No jargon, no overwhelm — we'll start you with universally loved stories that hook fast.",
    casual: "Pick a mood or two and we'll surface the exact kind of story you didn't know you wanted next.",
    veteran: 'Dial in your vibe and pacing, or jump right in to match a favorite title you already love.',
  };

  const progressPct = (step / 4) * 100;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col bg-[#fafafa] dark:bg-[#070709] transition-all duration-300 ease-out overflow-y-auto ${
        closing ? 'opacity-0 scale-[0.985]' : 'opacity-100 scale-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      {/* Subtle breathing ambient golden glow */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden" aria-hidden="true">
        <div className="w-[720px] h-[720px] sm:w-[920px] sm:h-[920px] rounded-full cs-ambient-orb" />
      </div>

      {/* Ultra-thin top progress hairline */}
      <div className="relative z-10 w-full h-[2px] bg-neutral-200/70 dark:bg-white/10 flex-shrink-0">
        <div
          className="h-full bg-accent-400 transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Minimal top header */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-6 sm:px-10 py-6 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-900 border border-neutral-800 p-1 overflow-hidden shadow-sm">
            <Image src="/logo.png" alt="ComicSurge" width={32} height={32} className="w-full h-full object-contain" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-neutral-600 dark:text-neutral-400">
            ComicSurge
          </span>
        </div>

        <button
          type="button"
          onClick={() => graceExit(onClose)}
          className="px-3.5 py-1.5 rounded-full text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-white/10 transition-colors"
        >
          Skip
        </button>
      </div>

      {/* Centered full-screen stage */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-6 sm:px-10 pb-16 pt-4">
        <div className="w-full max-w-2xl mx-auto text-center">
          {/* Step 0: Apple "Hello" Welcome */}
          {step === 0 && (
            <div className="space-y-8">
              <div className="mx-auto w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-neutral-950 border border-white/10 p-3.5 shadow-2xl animate-fade-up">
                <Image
                  src="/logo.png"
                  alt="ComicSurge logo"
                  width={96}
                  height={96}
                  priority
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="space-y-4">
                <TypeHeadline
                  text="Welcome to ComicSurge."
                  large
                  onDone={() => setRevealed(true)}
                />
                <p
                  className={`text-base sm:text-xl text-neutral-500 dark:text-neutral-400 max-w-lg mx-auto leading-relaxed transition-opacity duration-500 ${
                    revealed ? 'opacity-100 animate-fade-up' : 'opacity-0'
                  }`}
                >
                  Over 115,000 manga, manhwa &amp; manhua — discovered by feeling.
                </p>
              </div>

              <div
                className={`flex flex-col items-center gap-4 pt-3 transition-opacity duration-500 ${
                  revealed ? 'opacity-100 animate-fade-up' : 'opacity-0 pointer-events-none'
                }`}
                style={{ animationDelay: '120ms' }}
              >
                <button
                  type="button"
                  onClick={() => goTo(1)}
                  className="px-9 py-4 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-base tracking-tight shadow-lg shadow-accent-400/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  Get Started
                </button>
                <button
                  type="button"
                  onClick={() => graceExit(onClose)}
                  className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  Skip to browse
                </button>
              </div>
            </div>
          )}

          {/* Step 1: Familiarity */}
          {step === 1 && (
            <div className="space-y-10">
              <div className="space-y-3">
                <TypeHeadline
                  text="Are you familiar with comics & manga?"
                  onDone={() => setRevealed(true)}
                />
                <p
                  className={`text-sm sm:text-base text-neutral-500 dark:text-neutral-400 transition-opacity duration-500 ${
                    revealed ? 'opacity-100 animate-fade-up' : 'opacity-0'
                  }`}
                >
                  Choose where you&apos;re starting from.
                </p>
              </div>

              {revealed && (
                <div className="space-y-3.5 max-w-lg mx-auto text-left">
                  {EXPERIENCE_OPTIONS.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setExperience(opt.id);
                        goTo(2);
                      }}
                      style={{ animationDelay: `${idx * 80}ms` }}
                      className="animate-fade-up w-full p-5 sm:p-6 rounded-2xl border border-neutral-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] hover:border-accent-400/80 backdrop-blur-md transition-all duration-200 flex items-center justify-between gap-4 group hover:-translate-y-0.5 hover:shadow-lg"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold text-base sm:text-lg text-neutral-950 dark:text-white group-hover:text-accent-700 dark:group-hover:text-accent-400 transition-colors">
                          {opt.title}
                        </div>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                          {opt.desc}
                        </p>
                      </div>
                      <svg
                        className="w-5 h-5 flex-shrink-0 text-neutral-400 group-hover:text-accent-500 group-hover:translate-x-1 transition-all"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => goTo(0)}
                  className="text-xs font-medium text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  ← Back
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Offer tailored recommendations */}
          {step === 2 && (
            <div className="space-y-10">
              <div className="space-y-4">
                <TypeHeadline
                  text="Would you like one tailored to your preferences?"
                  onDone={() => setRevealed(true)}
                />
                <p
                  className={`text-sm sm:text-lg text-neutral-500 dark:text-neutral-400 max-w-lg mx-auto leading-relaxed transition-opacity duration-500 ${
                    revealed ? 'opacity-100 animate-fade-up' : 'opacity-0'
                  }`}
                >
                  {stepSubtext[experience]}
                </p>
              </div>

              {revealed && (
                <div className="flex flex-col items-center gap-3.5 max-w-sm mx-auto animate-fade-up" style={{ animationDelay: '90ms' }}>
                  <button
                    type="button"
                    onClick={() => goTo(3)}
                    className="w-full py-4 px-8 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-base shadow-lg shadow-accent-400/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    Yes, tailor my picks
                  </button>
                  {experience === 'veteran' && (
                    <button
                      type="button"
                      onClick={() => graceExit(onChooseSimilar)}
                      className="w-full py-3.5 px-8 rounded-full border border-neutral-300 dark:border-white/15 bg-white/70 dark:bg-white/[0.05] hover:border-accent-400 text-neutral-900 dark:text-white font-medium text-sm backdrop-blur-md transition-colors"
                    >
                      Match a title I love
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => graceExit(onClose)}
                    className="pt-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                  >
                    No thanks, let me explore
                  </button>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => goTo(1)}
                  className="text-xs font-medium text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  ← Back
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Vibe Picker */}
          {step === 3 && (
            <div className="space-y-9">
              <div className="space-y-3">
                <TypeHeadline
                  text="What kind of world pulls you in?"
                  onDone={() => setRevealed(true)}
                />
                <p
                  className={`text-sm sm:text-base text-neutral-500 dark:text-neutral-400 transition-opacity duration-500 ${
                    revealed ? 'opacity-100 animate-fade-up' : 'opacity-0'
                  }`}
                >
                  Pick up to 3 vibes.
                </p>
              </div>

              {revealed && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left">
                    {VIBE_OPTIONS.map((vibe, idx) => {
                      const active = selectedVibes.includes(vibe.id);
                      return (
                        <button
                          key={vibe.id}
                          type="button"
                          onClick={() => toggleVibe(vibe.id)}
                          style={{ animationDelay: `${idx * 55}ms` }}
                          className={`animate-fade-up p-5 rounded-2xl border backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 ${
                            active
                              ? 'border-accent-400 bg-accent-400/15 dark:bg-accent-400/[0.14] ring-1 ring-accent-400/40 shadow-md shadow-accent-400/10'
                              : 'border-neutral-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] hover:border-accent-400/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-base text-neutral-950 dark:text-white">
                              {vibe.title}
                            </span>
                            <span
                              className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 text-[11px] font-bold transition-colors ${
                                active
                                  ? 'bg-accent-400 border-accent-400 text-neutral-950'
                                  : 'border-neutral-300 dark:border-white/20'
                              }`}
                            >
                              {active ? '✓' : ''}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1.5">
                            {vibe.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-3 max-w-2xl mx-auto">
                    <button
                      type="button"
                      onClick={() => goTo(2)}
                      className="text-xs font-medium text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      onClick={() => goTo(4)}
                      className="px-7 py-3.5 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-sm shadow-lg shadow-accent-400/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                      {selectedVibes.length === 0 ? 'Skip & Continue →' : 'Continue →'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Step 4: Reading Style & Pacing */}
          {step === 4 && (
            <div className="space-y-10">
              <div className="space-y-3">
                <TypeHeadline
                  text="How do you like to read?"
                  onDone={() => setRevealed(true)}
                />
                <p
                  className={`text-sm sm:text-base text-neutral-500 dark:text-neutral-400 transition-opacity duration-500 ${
                    revealed ? 'opacity-100 animate-fade-up' : 'opacity-0'
                  }`}
                >
                  Last step — we&apos;ll curate your picks right away.
                </p>
              </div>

              {revealed && (
                <>
                  <div className="space-y-7 max-w-lg mx-auto animate-fade-up" style={{ animationDelay: '70ms' }}>
                    <div className="space-y-3">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
                        Style
                      </div>
                      <div className="flex flex-wrap justify-center gap-2.5">
                        {ORIGIN_CHOICES.map((opt) => {
                          const active = origin === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setOrigin(opt.value)}
                              className={`px-5 py-2.5 rounded-full text-sm font-medium border backdrop-blur-md transition-all ${
                                active
                                  ? 'bg-neutral-950 text-accent-400 border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white shadow-sm'
                                  : 'bg-white/70 dark:bg-white/[0.04] text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-white/10 hover:border-accent-400/70'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
                        Pacing
                      </div>
                      <div className="flex flex-wrap justify-center gap-2.5">
                        {LENGTH_CHOICES.map((opt) => {
                          const active = length === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setLength(opt.value)}
                              className={`px-5 py-2.5 rounded-full text-sm font-medium border backdrop-blur-md transition-all ${
                                active
                                  ? 'bg-neutral-950 text-accent-400 border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white shadow-sm'
                                  : 'bg-white/70 dark:bg-white/[0.04] text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-white/10 hover:border-accent-400/70'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-4 pt-3 animate-fade-up" style={{ animationDelay: '150ms' }}>
                    <button
                      type="button"
                      onClick={handleFinish}
                      className="px-9 py-4 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-base shadow-lg shadow-accent-400/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                      Curate My Recommendations →
                    </button>
                    <button
                      type="button"
                      onClick={() => goTo(3)}
                      className="text-xs font-medium text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      ← Back
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
