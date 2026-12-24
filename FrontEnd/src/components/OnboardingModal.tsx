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
  genreTags: string;
  subtitle: string;
  genres: string[];
  terms: string;
}

interface HeadlineWord {
  text: string;
  accent?: boolean;
}

const STEP_HEADLINES: Record<1 | 2 | 3 | 4, HeadlineWord[]> = {
  1: [
    { text: 'Are' },
    { text: 'you' },
    { text: 'familiar' },
    { text: 'with' },
    { text: 'comics?', accent: true },
  ],
  2: [
    { text: 'Want' },
    { text: 'a' },
    { text: 'tailored', accent: true },
    { text: 'recommendation?' },
  ],
  3: [
    { text: 'What' },
    { text: 'kind' },
    { text: 'of' },
    { text: 'story', accent: true },
    { text: 'pulls' },
    { text: 'you' },
    { text: 'in?' },
  ],
  4: [
    { text: 'How' },
    { text: 'do' },
    { text: 'you' },
    { text: 'like' },
    { text: 'to' },
    { text: 'read?', accent: true },
  ],
};

const EXPERIENCE_OPTIONS: Array<{ id: ExperienceLevel; num: string; title: string; desc: string }> = [
  {
    id: 'new',
    num: '01',
    title: 'Brand new',
    desc: 'Welcoming, top-rated starters that are easy to get into.',
  },
  {
    id: 'casual',
    num: '02',
    title: 'Read a few',
    desc: 'I know a few hits. Show me what to read next.',
  },
  {
    id: 'veteran',
    num: '03',
    title: 'Read a lot',
    desc: 'Deep cuts, specific tropes, or match titles I love.',
  },
];

const VIBE_OPTIONS: VibeOption[] = [
  {
    id: 'epic-fantasy',
    title: 'Action & Epic Fantasy',
    genreTags: 'Action · Fantasy',
    subtitle: 'Big battles, magic systems, and heroes exploring huge worlds.',
    genres: ['Action', 'Fantasy'],
    terms: 'epic action fantasy',
  },
  {
    id: 'cozy',
    title: 'Cozy & Heartwarming',
    genreTags: 'Slice of Life',
    subtitle: 'Everyday life, friendships, and calm feel-good stories with zero stress.',
    genres: ['Slice of Life'],
    terms: 'cozy heartwarming slice of life',
  },
  {
    id: 'romcom',
    title: 'Romance & Comedy',
    genreTags: 'Romance · Comedy',
    subtitle: 'Heart-fluttering bonds, witty banter, and laugh-out-loud chemistry.',
    genres: ['Romance', 'Comedy'],
    terms: 'romance comedy',
  },
  {
    id: 'dark-psych',
    title: 'Dark & Psychological',
    genreTags: 'Psychological · Thriller',
    subtitle: 'Mind games, clever twists, survival stakes, and moral gray areas.',
    genres: ['Psychological'],
    terms: 'dark psychological thriller',
  },
  {
    id: 'scifi',
    title: 'Sci-Fi & New Worlds',
    genreTags: 'Sci-Fi · Adventure',
    subtitle: 'Futuristic cities, cyberpunk tech, space travel, and big mysteries.',
    genres: ['Sci-Fi'],
    terms: 'sci-fi cyberpunk',
  },
  {
    id: 'progression',
    title: 'Leveling & Progression',
    genreTags: 'Action · Progression',
    subtitle: 'Video-game-style dungeons, rank-ups, and underdogs climbing to the top.',
    genres: ['Action'],
    terms: 'dungeon leveling progression',
  },
];

const ORIGIN_CHOICES = [
  {
    value: 'All',
    label: 'Any style',
    meta: 'Mix all formats',
    desc: 'Show the best match regardless of country or art style.',
  },
  {
    value: 'Manga',
    label: 'Manga',
    meta: 'Japan · B&W · Right-to-left',
    desc: 'Classic Japanese ink comics spanning every genre and tone.',
  },
  {
    value: 'Manhwa',
    label: 'Manhwa',
    meta: 'Korea · Full color · Scroll',
    desc: 'Vibrant vertical webtoons built for phones — great for beginners.',
  },
  {
    value: 'Manhua',
    label: 'Manhua',
    meta: 'China · Full color · Scroll',
    desc: 'Martial arts, mythology, cultivation, and epic power-ups.',
  },
];

type LengthChoice = 'any' | 'short' | 'long';

const LENGTH_CHOICES: Array<{ value: LengthChoice; label: string; desc: string }> = [
  { value: 'any', label: 'Any length', desc: 'No chapter limit' },
  { value: 'short', label: 'Short & Finished', desc: 'Under 100 ch · complete story' },
  { value: 'long', label: 'Long Epic', desc: '150+ ch · big world to sink into' },
];

const STEP1_CARD_DELAYS = [410, 515, 605];
const STEP3_CARD_DELAYS = [380, 455, 520, 580, 635, 685];

function WordRevealHeadline({ words }: { words: HeadlineWord[] }) {
  // Progressive non-linear stagger: eases down gently with an extra rhythmic beat on focal words
  let elapsed = 60;
  const scheduled = words.map((word, idx) => {
    if (idx > 0) {
      const interval = Math.max(54, 74 - (idx - 1) * 4);
      elapsed += interval;
    }
    if (word.accent) {
      elapsed += 55;
    }
    return { word, delay: elapsed };
  });

  return (
    <h2
      id="onboarding-title"
      className="text-3xl sm:text-[42px] font-bold tracking-[-0.025em] leading-[1.12] text-neutral-950 dark:text-white"
    >
      {scheduled.map(({ word, delay }, idx) => (
        <span
          key={`${word.text}-${idx}`}
          style={{ animationDelay: `${delay}ms` }}
          className={`${word.accent ? 'animate-word-accent text-accent-600 dark:text-accent-400' : 'animate-word-reveal'} mr-[0.26em] last:mr-0`}
        >
          {word.text}
        </span>
      ))}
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
  const [stepExiting, setStepExiting] = useState(false);
  const [closing, setClosing] = useState(false);
  const [experience, setExperience] = useState<ExperienceLevel>('new');
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [origin, setOrigin] = useState('All');
  const [length, setLength] = useState<LengthChoice>('any');

  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closingRef = useRef(false);
  const stepTransitioningRef = useRef(false);
  const stepRef = useRef<1 | 2 | 3 | 4>(1);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  const goToStep = useCallback((next: 1 | 2 | 3 | 4) => {
    if (closingRef.current || stepTransitioningRef.current || stepRef.current === next) return;
    stepTransitioningRef.current = true;
    setStepExiting(true);
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    stepTimerRef.current = setTimeout(() => {
      stepTimerRef.current = null;
      stepRef.current = next;
      setStep(next);
      setStepExiting(false);
      stepTransitioningRef.current = false;
    }, 240);
  }, []);

  const graceExit = useCallback((fn: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (stepTimerRef.current) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
      stepTransitioningRef.current = false;
      setStepExiting(false);
    }
    setClosing(true);
    exitTimerRef.current = setTimeout(() => {
      exitTimerRef.current = null;
      closingRef.current = false;
      setClosing(false);
      fn();
    }, 320);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (stepTimerRef.current) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    closingRef.current = false;
    stepTransitioningRef.current = false;
    stepRef.current = 1;
    setClosing(false);
    setStepExiting(false);
    setStep(1);
    setSelectedVibes([]);
    setOrigin('All');
    setLength('any');

    // Reveal main shell underneath this opaque overlay so exit fades smoothly
    document.documentElement.classList.remove('cs-onboarding-pending');

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') {
        graceExit(() => onCloseRef.current());
        return;
      }
      if (stepRef.current === 1 && !closingRef.current && !stepTransitioningRef.current) {
        if (e.key === '1') {
          setExperience('new');
          goToStep(2);
        } else if (e.key === '2') {
          setExperience('casual');
          goToStep(2);
        } else if (e.key === '3') {
          setExperience('veteran');
          goToStep(2);
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      if (stepTimerRef.current) {
        clearTimeout(stepTimerRef.current);
        stepTimerRef.current = null;
      }
      closingRef.current = false;
      stepTransitioningRef.current = false;
    };
  }, [isOpen, graceExit, goToStep]);

  if (!isOpen) return null;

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
        ? chosen.map((v) => v.terms).join(', ')
        : 'acclaimed engaging story';

    const genres = chosen.length === 1 ? chosen[0].genres : [];
    const minAnilistScore =
      experience === 'new'
        ? origin === 'Manhua'
          ? 68
          : 75
        : experience === 'casual'
          ? origin === 'Manhua'
            ? 65
            : 70
          : null;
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
    new: "We'll skip the overwhelm and start you with acclaimed stories that hook quickly — and explain styles and genres along the way.",
    casual: "Pick a mood or two and we'll surface great next reads from 115,000+ titles.",
    veteran: 'Dial in your preferences, or jump straight to matching a title you already love.',
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col bg-[#fafafa] dark:bg-[#09090b] transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] overflow-y-auto ${
        closing ? 'opacity-0 scale-[0.992]' : 'opacity-100 scale-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      {/* Clean aligned top bar */}
      <div className="w-full max-w-xl mx-auto px-6 pt-6 sm:pt-8 pb-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 border border-neutral-800 p-1 overflow-hidden">
            <Image src="/logo.png" alt="ComicSurge" width={32} height={32} className="w-full h-full object-contain" />
          </span>
          <div className="flex items-center gap-1.5" aria-label={`Step ${step} of 4`}>
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`h-1 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  n <= step ? 'w-5 bg-accent-400' : 'w-3 bg-neutral-200 dark:bg-neutral-800'
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => graceExit(() => onCloseRef.current())}
          className="px-3 py-1.5 rounded-lg text-[13px] font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-900 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        >
          Skip
        </button>
      </div>

      {/* Unified left-aligned editorial stage positioned in natural upper-center gaze zone */}
      <div className="flex-1 flex items-start justify-center px-6 pt-8 sm:pt-[9vh] pb-16">
        <div
          key={step}
          className={`w-full max-w-xl mx-auto text-left transition-all duration-[240ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${
            stepExiting ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-0'
          }`}
        >
          {/* Step 1 */}
          {step === 1 && (
            <div className="space-y-8">
              <div className="space-y-2.5">
                <p
                  className="animate-fade-up text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400 dark:text-neutral-500"
                  style={{ animationDelay: '20ms' }}
                >
                  Getting started
                </p>
                <WordRevealHeadline words={STEP_HEADLINES[1]} />
                <p
                  className="animate-fade-up text-[15px] text-neutral-500 dark:text-neutral-400 leading-relaxed"
                  style={{ animationDelay: '300ms' }}
                >
                  Choose where you&apos;re starting from so we can tune your picks.
                </p>
              </div>

              <div className="space-y-2.5">
                {EXPERIENCE_OPTIONS.map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setExperience(opt.id);
                      goToStep(2);
                    }}
                    style={{ animationDelay: `${STEP1_CARD_DELAYS[idx] ?? 605}ms` }}
                    className="animate-card-in w-full text-left px-5 py-4 rounded-2xl border border-neutral-200 dark:border-neutral-800/90 bg-white dark:bg-neutral-900/70 hover:bg-neutral-50 dark:hover:bg-neutral-900 hover:border-accent-400/80 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] flex items-center gap-4 group"
                  >
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-neutral-100 dark:bg-neutral-800/90 text-xs font-semibold tabular-nums text-neutral-500 dark:text-neutral-400 group-hover:bg-accent-400 group-hover:text-neutral-950 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
                      {opt.num}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[17px] font-semibold tracking-[-0.01em] text-neutral-950 dark:text-white leading-snug">
                        {opt.title}
                      </div>
                      <p className="text-[13px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                        {opt.desc}
                      </p>
                    </div>
                    <svg
                      className="w-4 h-4 flex-shrink-0 text-neutral-400 dark:text-neutral-600 group-hover:text-accent-500 group-hover:translate-x-0.5 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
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
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <div className="space-y-8">
              <div className="space-y-2.5">
                <p
                  className="animate-fade-up text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400 dark:text-neutral-500"
                  style={{ animationDelay: '20ms' }}
                >
                  Personalized picks
                </p>
                <WordRevealHeadline words={STEP_HEADLINES[2]} />
                <p
                  className="animate-fade-up text-[15px] text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-md"
                  style={{ animationDelay: '280ms' }}
                >
                  {stepSubtext[experience]}
                </p>
              </div>

              <div
                className="animate-card-in flex flex-col sm:flex-row sm:items-center gap-3 pt-1"
                style={{ animationDelay: '360ms' }}
              >
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="px-7 py-3.5 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-sm transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  Yes, tailor my picks
                </button>
                {experience === 'veteran' ? (
                  <button
                    type="button"
                    onClick={() => graceExit(onChooseSimilar)}
                    className="px-6 py-3.5 rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-accent-400 text-neutral-900 dark:text-white font-medium text-sm transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  >
                    Match a title I love
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => graceExit(() => onCloseRef.current())}
                    className="px-5 py-3.5 rounded-full text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  >
                    No thanks, let me browse
                  </button>
                )}
              </div>

              {experience === 'veteran' && (
                <button
                  type="button"
                  onClick={() => graceExit(() => onCloseRef.current())}
                  className="animate-fade-up text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ animationDelay: '440ms' }}
                >
                  No thanks, let me browse
                </button>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="text-[13px] font-medium text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  ← Back
                </button>
              </div>
            </div>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <div className="space-y-8">
              <div className="space-y-2.5">
                <p
                  className="animate-fade-up text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400 dark:text-neutral-500"
                  style={{ animationDelay: '20ms' }}
                >
                  Your taste
                </p>
                <WordRevealHeadline words={STEP_HEADLINES[3]} />
                <p
                  className="animate-fade-up text-[15px] text-neutral-500 dark:text-neutral-400"
                  style={{ animationDelay: '300ms' }}
                >
                  Pick up to 3 vibes — each card explains the genres behind it.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {VIBE_OPTIONS.map((vibe, idx) => {
                  const active = selectedVibes.includes(vibe.id);
                  return (
                    <button
                      key={vibe.id}
                      type="button"
                      onClick={() => toggleVibe(vibe.id)}
                      style={{ animationDelay: `${STEP3_CARD_DELAYS[idx] ?? 685}ms` }}
                      className={`animate-card-in text-left p-4 rounded-2xl border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        active
                          ? 'border-accent-400 bg-accent-400/[0.08]'
                          : 'border-neutral-200 dark:border-neutral-800/90 bg-white dark:bg-neutral-900/70 hover:border-accent-400/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-[15px] font-semibold tracking-[-0.01em] leading-snug ${
                            active
                              ? 'text-accent-700 dark:text-accent-400'
                              : 'text-neutral-950 dark:text-white'
                          }`}
                        >
                          {vibe.title}
                        </span>
                        <span
                          className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 text-[10px] font-bold transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            active
                              ? 'bg-accent-400 border-accent-400 text-neutral-950'
                              : 'border-neutral-300 dark:border-neutral-700'
                          }`}
                        >
                          {active ? '✓' : ''}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500 mt-0.5">
                        {vibe.genreTags}
                      </p>
                      <p className="text-[13px] text-neutral-500 dark:text-neutral-400 mt-1.5 leading-snug">
                        {vibe.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="text-[13px] font-medium text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(4)}
                  className="px-7 py-3 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-sm transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  {selectedVibes.length === 0 ? 'Skip & continue →' : 'Continue →'}
                </button>
              </div>
            </div>
          )}

          {/* Step 4 */}
          {step === 4 && (
            <div className="space-y-8">
              <div className="space-y-2.5">
                <p
                  className="animate-fade-up text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400 dark:text-neutral-500"
                  style={{ animationDelay: '20ms' }}
                >
                  Final step
                </p>
                <WordRevealHeadline words={STEP_HEADLINES[4]} />
                <p
                  className="animate-fade-up text-[15px] text-neutral-500 dark:text-neutral-400"
                  style={{ animationDelay: '300ms' }}
                >
                  Pick a format and story length — here&apos;s what each style means.
                </p>
              </div>

              <div className="animate-card-in space-y-6" style={{ animationDelay: '380ms' }}>
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                    Style
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ORIGIN_CHOICES.map((opt) => {
                      const active = origin === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setOrigin(opt.value)}
                          className={`text-left p-4 rounded-2xl border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            active
                              ? 'border-accent-400 bg-accent-400/[0.08]'
                              : 'bg-white dark:bg-neutral-900/70 border-neutral-200 dark:border-neutral-800/90 hover:border-accent-400/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[15px] font-semibold leading-snug ${
                                active
                                  ? 'text-accent-700 dark:text-accent-400'
                                  : 'text-neutral-950 dark:text-white'
                              }`}
                            >
                              {opt.label}
                            </span>
                            <span
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center flex-shrink-0 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                                active
                                  ? 'bg-accent-400 border-accent-400'
                                  : 'border-neutral-300 dark:border-neutral-700'
                              }`}
                            />
                          </div>
                          <p className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500 mt-0.5">
                            {opt.meta}
                          </p>
                          <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400 mt-1.5 leading-snug">
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                    Length
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {LENGTH_CHOICES.map((opt) => {
                      const active = length === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setLength(opt.value)}
                          className={`text-left px-4 py-3.5 rounded-2xl border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            active
                              ? 'border-accent-400 bg-accent-400/[0.08]'
                              : 'bg-white dark:bg-neutral-900/70 border-neutral-200 dark:border-neutral-800/90 hover:border-accent-400/60'
                          }`}
                        >
                          <div
                            className={`text-[14px] font-semibold leading-snug ${
                              active
                                ? 'text-accent-700 dark:text-accent-400'
                                : 'text-neutral-950 dark:text-white'
                            }`}
                          >
                            {opt.label}
                          </div>
                          <p className="text-[12px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div
                className="animate-fade-up flex items-center justify-between pt-3"
                style={{ animationDelay: '460ms' }}
              >
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="text-[13px] font-medium text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="px-7 py-3.5 rounded-full bg-accent-400 hover:bg-accent-300 text-neutral-950 font-semibold text-sm transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  Get my recommendations →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
