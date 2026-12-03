import { useEffect, useRef, useState } from 'react';
import type { BowlPhase } from '@/shared/ui';
import { WORD_FALL_MS, WORD_STAGGER_MS } from '@/shared/ui/GarriBowl';

const MAX_WORDS = 4;
const MAX_WORD_LENGTH = 12;
/** Stirring time after the last word lands, so quick answers still get mixed. */
const MIN_STIR_MS = 700;
/** Tip, pour and leave. Matches the animations in GarriBowl.css and index.css. */
const POUR_MS = 2500;

export interface BowlState {
  phase: BowlPhase;
  words: string[];
  startedAt: number;
  /** Session the question was asked in; undefined for a new chat. */
  askedIn?: string;
  /** Session the answer landed in, once there is one. */
  answeredIn?: string;
}

/** The first few words of the prompt, short enough to fit in the bowl. */
const toWords = (prompt: string) =>
  prompt
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_WORDS)
    .map((w) => (w.length > MAX_WORD_LENGTH ? `${w.slice(0, MAX_WORD_LENGTH - 1)}…` : w));

/** Runs the garri bowl from a question being sent to its answer being poured out. */
export const useBowl = () => {
  const [bowl, setBowl] = useState<BowlState | null>(null);
  const earliestPour = useRef(0);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const mix = (prompt: string, askedIn?: string) => {
    clearTimers();
    const words = toWords(prompt);
    const startedAt = Date.now();
    earliestPour.current =
      startedAt + (words.length - 1) * WORD_STAGGER_MS + WORD_FALL_MS + MIN_STIR_MS;
    setBowl({ phase: 'mixing', words, startedAt, askedIn });
  };

  const clear = () => {
    clearTimers();
    setBowl(null);
  };

  /** Call when the answer arrives. Waits for the words to land, then pours. */
  const pour = (answeredIn: string) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clear();
      return;
    }
    clearTimers();
    const wait = Math.max(0, earliestPour.current - Date.now());
    setBowl((b) => b && { ...b, answeredIn });
    timers.current = [
      window.setTimeout(() => setBowl((b) => b && { ...b, phase: 'pouring' }), wait),
      window.setTimeout(() => setBowl(null), wait + POUR_MS),
    ];
  };

  return { bowl, mix, pour, clear };
};
