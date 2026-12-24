'use client';

import { useEffect, useState } from 'react';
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
    title: "I'm brand new",
    desc: 'Give me welcoming, top-rated starters that are easy to get into.',
  },
  {
    id: 'casual',
    title: "I've read a few",
    desc: 'I know some hits and want great recommendations next.',
  },
  {
    id: 'veteran',
    title: 'I read a lot',
    desc: 'Show me deeper cuts, specific tropes, or match titles I love.',
  },
];

const ORIGIN_CHOICES = [
  { value: 'All', label: 'Any style' },
  { value: 'Manga', label: 'Manga (JP)' },
  { value: 'Manhwa', label: 'Manhwa (Full Color)' },
  { value: 'Manhua', label: 'Manhua (CN)' },
];

type LengthChoice = 'any' | 'short' | 'long';

const LENGTH_CHOICES: Array<{ value: LengthChoice; label: string }> = [
  { value: 'any', label: 'Any length' },
  { value: 'short', label: 'Short & Completed (≤100 ch)' },
  { value: 'long', label: 'Long Epic (150+ ch)' },
];

export default function OnboardingModal({
  isOpen,
  showAdult,
  onClose,
  onComplete,
  onChooseSimilar,
}: OnboardingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [experience, setExperience] = useState<ExperienceLevel>('new');
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [origin, setOrigin] = useState('All');
  const [length, setLength] = useState<LengthChoice>('any');

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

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
        ? chosen.map((v) => v.terms).join(' ')
        : 'acclaimed engaging story great characters adventure';

    // Only enforce hard genre filter when 1 vibe is selected so multi-vibe picks aren't over-constrained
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

    onComplete({ experience, query, filters, label });
  };

  const stepSubtext: Record<ExperienceLevel, string> = {
    new: "No pressure — we'll skip confusing jargon and point you straight to beloved, beginner-friendly reads.",
    casual: "Great! Pick a couple of moods you're in and we'll pull together spot-on picks.",
    veteran: 'Nice — dial in your preferences or jump straight into matching a favorite title.',
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
        <div className="relative w-full max-w-xl rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl p-7 sm:p-9 space-y-7">
          {/* Top bar: logo + progress + close */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 border border-neutral-800 p-1 overflow-hidden">
                <Image src="/logo.png" alt="ComicSurge" width={32} height={32} className="w-full h-full object-contain" />
              </span>
              <span className="text-xs font-bold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
                Step {step} of 4
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((n) => (
                  <span
                    key={n}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      n === step
                        ? 'w-6 bg-accent-400'
                        : n < step
                          ? 'w-2 bg-accent-400/50'
                          : 'w-2 bg-neutral-200 dark:bg-neutral-700'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close onboarding"
                className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Step 1: Familiarity */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 id="onboarding-title" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
                  Are you familiar with comics &amp; manga?
                </h2>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  Tell us where you&apos;re starting from and we&apos;ll make discovery effortless.
                </p>
              </div>

              <div className="space-y-3">
                {EXPERIENCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setExperience(opt.id);
                      setStep(2);
                    }}
                    className="w-full text-left p-4 sm:p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 hover:border-accent-400 hover:bg-accent-400/10 dark:hover:bg-accent-400/10 transition-all group flex items-center justify-between gap-4"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-base text-neutral-900 dark:text-white group-hover:text-accent-700 dark:group-hover:text-accent-400 transition-colors">
                        {opt.title}
                      </div>
                      <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
                        {opt.desc}
                      </p>
                    </div>
                    <svg className="w-5 h-5 flex-shrink-0 text-neutral-400 group-hover:text-accent-600 dark:group-hover:text-accent-400 group-hover:translate-x-0.5 transition-all" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                ))}
              </div>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  Skip — I&apos;ll browse on my own
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Offer tailored recommendations */}
          {step === 2 && (
            <div className="space-y-7">
              <div className="space-y-2.5">
                <h2 id="onboarding-title" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
                  Would you like to be recommended one tailored to your preferences?
                </h2>
                <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  {stepSubtext[experience]}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="w-full py-3.5 px-5 rounded-2xl bg-accent-400 hover:bg-accent-300 text-neutral-950 font-bold text-sm sm:text-base transition-colors shadow-sm"
                >
                  Yes, tailor my recommendations
                </button>
                {experience === 'veteran' && (
                  <button
                    type="button"
                    onClick={onChooseSimilar}
                    className="w-full py-3.5 px-5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 hover:border-accent-400 text-neutral-900 dark:text-white font-semibold text-sm transition-colors"
                  >
                    Match a manga I already love
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 px-4 rounded-xl text-sm font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  No thanks, just let me explore
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-semibold text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
              >
                ← Back
              </button>
            </div>
          )}

          {/* Step 3: Vibe picker */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <h2 id="onboarding-title" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
                  What kind of story sounds good right now?
                </h2>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  Pick up to 3 vibes — no typing needed.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VIBE_OPTIONS.map((vibe) => {
                  const active = selectedVibes.includes(vibe.id);
                  return (
                    <button
                      key={vibe.id}
                      type="button"
                      onClick={() => toggleVibe(vibe.id)}
                      className={`text-left p-4 rounded-2xl border transition-all ${
                        active
                          ? 'border-accent-400 bg-accent-400/15 dark:bg-accent-400/15 ring-1 ring-accent-400/40'
                          : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 hover:border-accent-500/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-neutral-900 dark:text-white">
                          {vibe.title}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 text-[10px] font-bold ${
                            active
                              ? 'bg-accent-400 border-accent-400 text-neutral-950'
                              : 'border-neutral-300 dark:border-neutral-600'
                          }`}
                        >
                          {active ? '✓' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                        {vibe.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-6 py-3 rounded-xl bg-accent-400 hover:bg-accent-300 text-neutral-950 font-bold text-sm transition-colors shadow-sm"
                >
                  {selectedVibes.length === 0 ? 'Skip & Continue →' : 'Continue →'}
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Style & Length */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <h2 id="onboarding-title" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
                  One last thing — how do you like to read?
                </h2>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  We&apos;ll search over 115,000 titles to match your style.
                </p>
              </div>

              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Style
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ORIGIN_CHOICES.map((opt) => {
                      const active = origin === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setOrigin(opt.value)}
                          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                            active
                              ? 'bg-neutral-900 text-accent-400 border-neutral-900 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                              : 'bg-neutral-50 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-accent-500/60'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Length
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {LENGTH_CHOICES.map((opt) => {
                      const active = length === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setLength(opt.value)}
                          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                            active
                              ? 'bg-neutral-900 text-accent-400 border-neutral-900 dark:bg-accent-400 dark:text-neutral-950 dark:border-accent-400'
                              : 'bg-neutral-50 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-accent-500/60'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="px-6 py-3.5 rounded-2xl bg-accent-400 hover:bg-accent-300 text-neutral-950 font-bold text-sm transition-colors shadow-sm"
                >
                  Show My Recommendations →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
