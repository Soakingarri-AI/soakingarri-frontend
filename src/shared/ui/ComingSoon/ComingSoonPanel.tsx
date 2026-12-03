import React from 'react';
import { GarriBowl } from '../GarriBowl';
import './ComingSoon.css';

interface ComingSoonPanelProps {
  /** Name of the unfinished feature, e.g. "Discoveries". */
  feature: string;
  description?: string;
  /** Buttons beside the text. */
  actions: React.ReactNode;
  className?: string;
}

/** The "Coming soon" poster. Type scales with the panel, so it fits a page or a dialog. */
export const ComingSoonPanel: React.FC<ComingSoonPanelProps> = ({
  feature,
  description = "This isn't ready yet. We're still working on it.",
  actions,
  className = '',
}) => (
  <div className={`coming-soon @container relative overflow-x-hidden flex flex-col ${className}`}>
    <div className="flex-1 flex flex-col justify-center px-[7cqw] pt-[7cqw] pb-[4cqw]">
      <h1 className="coming-soon-title">
        <span className="block">Coming </span>
        <span className="flex items-center">
          <span className="text-gold">Soon</span>
          <GarriBowl tight className="w-[1.45em] ml-[0.14em] shrink-0" />
        </span>
      </h1>

      <div className="mt-[4cqw] flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-md">
          <p className="font-display font-bold text-xl text-white">{feature}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-white/65">{description}</p>
        </div>
        <div className="flex flex-wrap gap-3">{actions}</div>
      </div>
    </div>

    <div className="coming-soon-tape" aria-hidden="true">
      <div className="coming-soon-tape-track">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i}>Still soaking</span>
        ))}
      </div>
    </div>
  </div>
);
