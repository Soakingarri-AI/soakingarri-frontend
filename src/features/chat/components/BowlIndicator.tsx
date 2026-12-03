import React, { useEffect, useState } from 'react';
import { GarriBowl, type BowlPhase } from '@/shared/ui';

const CAPTIONS = [
  'Catching your words',
  'Adding groundnuts and milk',
  'Stirring it together',
  'Letting it soak',
];
const CAPTION_MS = 2200;

interface BowlIndicatorProps {
  phase: BowlPhase;
  words: string[];
  ref?: React.Ref<HTMLDivElement>;
}

/** Shown while an answer is on its way: the prompt is mixed in the bowl, then poured out. */
export const BowlIndicator: React.FC<BowlIndicatorProps> = ({ phase, words, ref }) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    // Stops on the last caption rather than pretending to start over.
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, CAPTIONS.length - 1)), CAPTION_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      ref={ref}
      role="status"
      className={`bowl-indicator ${phase === 'pouring' ? 'bowl-indicator-leave' : ''}`}
    >
      <span className="sr-only">Preparing your answer</span>
      <GarriBowl phase={phase} words={words} className="w-60 h-[200px] -ml-5 shrink-0" />
      {phase === 'mixing' && (
        <span aria-hidden="true" className="mt-16 text-sm font-medium text-gold">
          {CAPTIONS[step]}
        </span>
      )}
    </div>
  );
};
