'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

interface HeadlinePart {
  text: string;
  accent?: boolean;
}

const STEP_HEADLINES: Record<1 | 2 | 3 | 4, HeadlinePart[]> = {
  1: [
    { text: 'Are you familiar with ' },
    { text: 'comics', accent: true },
    { text: '?' },
  ],
  2: [
    { text: 'Would you like a ' },
    { text: 'tailored', accent: true },
    { text: ' recommendation?' },
  ],
  3: [
    { text: 'What kind of ' },
    { text: 'story', accent: true },
    { text: ' pulls you in?' },
  ],
  4: [
    { text: 'How do you like to ' },
    { text: 'read', accent: true },
    { text: '?' },
  ],
};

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
    desc: 'Give me welcoming, acclaimed starters.',
  },
  {
    id: 'casual',
    title: 'Read a few',
    desc: 'I know a few hits. Show me what to read next.',
  },
  {
    id: 'veteran',
    title: 'Read a lot',
    desc: 'Deep cuts, specific tropes, or match my favorites.',
  },
];

const ORIGIN_CHOICES = [
  { value: 'All', label: 'Any' },
  { value: 'Manga', label: 'Manga' },
  { value: 'Manhwa', label: 'Manhwa' },
  { value: 'Manhua', label: 'Manhua' },
];

type LengthChoice = 'any' | 'short' | 'long';

const LENGTH_CHOICES: Array<{ value: LengthChoice; label: string }> = [
  { value: 'any', label: 'Any length' },
  { value: 'short', label: 'Short & Finished' },
  { value: 'long', label: 'Long Epic' },
];

function AccentTypewriter({
  parts,
  onDone,
}: {
  parts: HeadlinePart[];
  onDone?: () => void;
}) {
  const fullText = useMemo(() => parts.map((p) => p.text).join(''), [parts]);
  const [count, setCount] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notifiedRef = useRef(false);

  const finishNow = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCount(fullText.length);
  }, [fullText]);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    notifiedRef.current = false;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setCount(fullText.length);
      return;
    }

    setCount(0);
    let idx = 0;

    const tick = () => {
      idx += 1;
      setCount(idx);
      if (idx >= fullText.length) {
        timerRef.current = null;
        return;
      }
      timerRef.current = setTimeout(tick, 18);
    };

    timerRef.current = setTimeout(tick, 60);
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [fullText]);

  useEffect(() => {
    if (count >= fullText.length && fullText.length > 0 && !notifiedRef.current) {
      notifiedRef.current = true;
      onDone?.();
    }
  }, [count, fullText, onDone]);

  // Render typed slice preserving accent highlights
  let remaining = count;
  const rendered = parts.map((part, idx) => {
    if (remaining <= 0) return null;
    const slice = part.text.slice(0, remaining);
    remaining -= slice.length;
    return (
      <span
        key={idx}
        className={part.accent ? 'text-accent-600 dark:text-accent-400' : undefined}
      >
        {slice}
      </span>
    );
  });

  const isDone = count >= fullText.length;

  return (
    <h2
      id="onboarding-title"
      onClick={finishNow}
      title={isDone ? undefined : 'Click to finish typing'}
      className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-neutral-950 dark:text-white cursor-default min-h-[1.2em]"
    >
      {rendered}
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
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [revealed, setRevealed] = useState(false);
  const [closing, setClosing] = useState(false);
  const [experience, setExperience] = useState<ExperienceLevel>('new');
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [origin, setOrigin] = useState('All');
  const [length, setLength] = useState<LengthChoice>('any');
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const graceExit = useCallback(
    (fn: () => void) => {
      if (closing) return;
      setClosing(true);
      exitTimerRef.current = setTimeout(() => {
        setClosing(false);
        fn();
      }, 240);
    },
    [closing]
  );

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setRevealed(false);
    setClosing(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        graceExit(onClose);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, [isOpen, onClose, graceExit]);

  if (!isOpen) return null;

  const goTo = (next: 1 | 2 | 3 | 4) => {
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
    new: "No overwhelm — we'll start with universally loved stories that are easy to get into.",
    casual: 'Pick a mood or two and we will find great next reads for you.',
    veteran: 'Dial in your preferences, or jump straight to matching a title you love.',
  };

  const progressPct = (step / 4) * 100;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col bg-[#fafafa] dark:bg-[#09090b] transition-opacity duration-200 overflow-y-auto ${
        closing ? 'opacity-0' : 'opacity-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      {/* Ultra-thin top progress hairline */}
      <div className="w-full h-[2px] bg-neutral-200 dark:bg-neutral-800 flex-shrink-0">
        <div
          className="h-full bg-accent-400 transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Minimal flat top bar */}
      <div className="w-full max-w-5xl mx-auto px-6 sm:px-10 py-6 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 border border-neutral-800 p-1 overflow-hidden">
            <Image src="/logo.png" alt="ComicSurge" width={32} height={32} className="w-full h-full object-contain" />
          </span>
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {step} / 4
          </span>
        </div>

        <button
          type="button"
          onClick={() => graceExit(onClose)}
          className="px-3.5 py-1.5 rounded-full text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors"
        >
          Skip
        </button>
      </div>

      {/* Clean centered stage — no background glow */}
      <div className="flex-1 flex items-center justify-center px-6 sm:px-10 pb-16 pt-2">
        <div className="w-full max-w-2xl mx-auto text-center">
          {/* Step 1: Starts immediately on "Are you familiar with comics?" */}
          {step === 1 && (
            <div className="space-y-9">
              <div className="space-y-3">
                <AccentTypewriter
                  parts={STEP_HEADLINES[1]}
                  onDone={() => setRevealed(true)}
                />
                <p
                  className={`text-sm sm:text-base text-neutral-500 dark:text-neutral-400 transition-opacity duration-300 ${
                    revealed ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  Choose where you&apos;re starting from.
                </p>
              </div>

              {revealed && (
                <div className="space-y-3 max-w-lg mx-auto text-left">
                  {EXPERIENCE_OPTIONS.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setExperience(opt.id);
                        goTo(2);
                      }}
                      style={{ animationDelay: `${idx * 50}ms` }}
                      className="animate-fade-up w-full p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-accent-400 transition-colors flex items-center justify-between gap-4 group"
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-base text-neutral-950 dark:text-white group-hover:text-accent-600 dark:group-hover:text-accent-400 transition-colors">
                          {opt.title}
                        </div>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                          {opt.desc}
                        </p>
                      </div>
                      <svg
                        className="w-4 h-4 flex-shrink-0 text-neutral-400 group-hover:text-accent-500 transition-colors"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Offer tailored recommendation */}
          {step === 2 && (
            <div className="space-y-9">
              <div className="space-y-3">
                <AccentTypewriter
                  parts={STEP_HEADLINES[2]}
                  onDone={() => setRevealed(true)}
                />
                <p
                  className={`text-sm sm:text-base text-neutral-500 dark:text-neutral-400 max-w-md mx-auto transition-opacity duration-300 ${
                    revealed ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {stepSubtext[experience]}
                </p>
              </div>

              {revealed && (
                <div className="flex flex-col items-center gap-3 max-w-sm mx-auto animate-fade-up">
                  <button
                    type="button"
                    onClick={() => goTo(3)}
                    className="w-full py-3.5 px-7 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-sm sm:text-base transition-colors"
                  >
                    Yes, tailor my picks
                  </button>
                  {experience === 'veteran' && (
                    <button
                      type="button"
                      onClick={() => graceExit(onChooseSimilar)}
                      className="w-full py-3 px-7 rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-accent-400 text-neutral-900 dark:text-white font-medium text-sm transition-colors"
                    >
                      Match a title I love
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => graceExit(onClose)}
                    className="pt-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                  >
                    No thanks, let me browse
                  </button>
                </div>
              )}

              <div>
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
            <div className="space-y-8">
              <div className="space-y-2.5">
                <AccentTypewriter
                  parts={STEP_HEADLINES[3]}
                  onDone={() => setRevealed(true)}
                />
                <p
                  className={`text-sm sm:text-base text-neutral-500 dark:text-neutral-400 transition-opacity duration-300 ${
                    revealed ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  Pick up to 3 vibes.
                </p>
              </div>

              {revealed && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                    {VIBE_OPTIONS.map((vibe, idx) => {
                      const active = selectedVibes.includes(vibe.id);
                      return (
                        <button
                          key={vibe.id}
                          type="button"
                          onClick={() => toggleVibe(vibe.id)}
                          style={{ animationDelay: `${idx * 35}ms` }}
                          className={`animate-fade-up p-4 sm:p-5 rounded-2xl border transition-colors ${
                            active
                              ? 'border-accent-400 bg-accent-400/10'
                              : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-accent-400/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-semibold text-sm sm:text-base ${
                                active
                                  ? 'text-accent-700 dark:text-accent-400'
                                  : 'text-neutral-950 dark:text-white'
                              }`}
                            >
                              {vibe.title}
                            </span>
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 text-[10px] font-bold ${
                                active
                                  ? 'bg-accent-400 border-accent-400 text-neutral-950'
                                  : 'border-neutral-300 dark:border-neutral-700'
                              }`}
                            >
                              {active ? '✓' : ''}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                            {vibe.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-2">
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
                      className="px-7 py-3 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-sm transition-colors"
                    >
                      {selectedVibes.length === 0 ? 'Skip & Continue →' : 'Continue →'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Step 4: Reading Style & Length */}
          {step === 4 && (
            <div className="space-y-9">
              <div className="space-y-2.5">
                <AccentTypewriter
                  parts={STEP_HEADLINES[4]}
                  onDone={() => setRevealed(true)}
                />
                <p
                  className={`text-sm sm:text-base text-neutral-500 dark:text-neutral-400 transition-opacity duration-300 ${
                    revealed ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  Last step — we&apos;ll tailor your picks right away.
                </p>
              </div>

              {revealed && (
                <>
                  <div className="space-y-6 max-w-lg mx-auto animate-fade-up">
                    <div className="space-y-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
                        Style
                      </div>
                      <div className="flex flex-wrap justify-center gap-2">
                        {ORIGIN_CHOICES.map((opt) => {
                          const active = origin === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setOrigin(opt.value)}
                              className={`px-5 py-2.5 rounded-full text-sm font-medium border transition-colors ${
                                active
                                  ? 'bg-neutral-950 text-accent-400 border-neutral-950 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                                  : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-accent-400/60'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
                        Length
                      </div>
                      <div className="flex flex-wrap justify-center gap-2">
                        {LENGTH_CHOICES.map((opt) => {
                          const active = length === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setLength(opt.value)}
                              className={`px-5 py-2.5 rounded-full text-sm font-medium border transition-colors ${
                                active
                                  ? 'bg-neutral-950 text-accent-400 border-neutral-950 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                                  : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-accent-400/60'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-3.5 pt-2 animate-fade-up">
                    <button
                      type="button"
                      onClick={handleFinish}
                      className="px-8 py-3.5 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-sm sm:text-base transition-colors"
                    >
                      Get My Recommendations →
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
