import React, { useId } from 'react';
import './GarriBowl.css';

export type BowlPhase = 'mixing' | 'pouring';

interface GarriBowlProps {
  phase?: BowlPhase;
  /** Words dropped into the bowl before the ingredients start falling. */
  words?: string[];
  /** Crops the empty space above the bowl, for sitting inline with text. */
  tight?: boolean;
  className?: string;
}

/** Time between one word starting to fall and the next. */
export const WORD_STAGGER_MS = 280;
/** Time a word takes to land in the bowl. */
export const WORD_FALL_MS = 900;

// The surface is drawn as a flat circle and squashed into an ellipse, so
// spinning the circle reads as liquid turning inside the bowl.
const RADIUS = 72;
const ARMS = 5;

/** One arm of the logo's galaxy swirl, winding out from the centre. */
const spiralArm = (offset: number) => {
  const steps = 28;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const angle = offset + t * Math.PI * 1.45;
    const r = 11 + t * 53;
    return `${(Math.cos(angle) * r).toFixed(1)},${(Math.sin(angle) * r).toFixed(1)}`;
  });
  return `M${points.join('L')}`;
};

const SWIRL = Array.from({ length: ARMS }, (_, i) => spiralArm((i / ARMS) * Math.PI * 2));

const INGREDIENTS = [
  {
    name: 'groundnut',
    x: -58,
    shape: (
      <g fill="#c98a4b" stroke="#8a5424">
        <circle cx="-4" r="5.5" />
        <circle cx="4" r="6" />
      </g>
    ),
  },
  {
    name: 'sugar',
    x: 46,
    shape: <rect x="-5.5" y="-5.5" width="11" height="11" rx="2" fill="#fffaf0" stroke="#d8cbb0" />,
  },
  {
    name: 'milk',
    x: -22,
    shape: <path d="M0-9C4-3 6 0 6 3A6 6 0 0 1-6 3C-6 0-4-3 0-9Z" fill="#f8fafc" />,
  },
  {
    name: 'coconut',
    x: 64,
    shape: <path d="M-9-2Q0 9 9-2Q0 3-9-2Z" fill="#fff7e6" stroke="#7a4a21" strokeWidth="1.5" />,
  },
];

const cssVars = (vars: Record<`--${string}`, string>) => vars as React.CSSProperties;

/** The SoakinGarri logo bowl, redrawn as a vector so it can mix and pour. */
export const GarriBowl: React.FC<GarriBowlProps> = ({
  phase = 'mixing',
  words = [],
  tight = false,
  className = '',
}) => {
  const id = useId();
  const fill = (name: string) => `url(#${id}${name})`;
  const ingredientsStart = words.length * WORD_STAGGER_MS + 400;

  return (
    <svg
      viewBox={tight ? '42 78 156 112' : '0 0 240 200'}
      className={`garri-bowl is-${phase} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}body`}>
          <stop offset="0" stopColor="#f59e0b" />
          <stop offset="0.2" stopColor="#8a5206" />
          <stop offset="0.55" stopColor="#33241a" />
          <stop offset="1" stopColor="#1b2330" />
        </linearGradient>
        <linearGradient id={`${id}rim`}>
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="0.5" stopColor="#f59e0b" />
          <stop offset="1" stopColor="#7fa8c4" />
        </linearGradient>
        <radialGradient id={`${id}liquid`}>
          <stop offset="0" stopColor="#5a3407" />
          <stop offset="1" stopColor="#150e08" />
        </radialGradient>
        <linearGradient id={`${id}stream`}>
          <stop offset="0" stopColor="#f59e0b" />
          <stop offset="0.45" stopColor="#fde68a" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {phase === 'pouring' && (
        <g className="gb-stream">
          <path
            d="M114 130Q122 124 130 131C129 165 133 200 137 236H107C112 200 115 165 114 130Z"
            fill={fill('stream')}
          />
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              className="gb-grain"
              cx={115 + i * 4.5}
              cy="140"
              r="2"
              fill="#fffaf0"
              style={{ animationDelay: `${600 + i * 130}ms` }}
            />
          ))}
        </g>
      )}

      <g className="gb-vessel">
        <path
          d="M48 118C50 162 88 187 120 187S190 162 192 118Z"
          fill={fill('body')}
          stroke={fill('rim')}
          strokeWidth="2"
        />
        <g transform="translate(120 118) scale(1 .47)">
          <circle r={RADIUS} fill={fill('liquid')} />
          <g className="gb-contents">
            <g className="gb-spin">
              {SWIRL.map((d, i) => (
                <path
                  key={d}
                  d={d}
                  fill="none"
                  stroke={i % 2 ? '#f59e0b' : '#fbbf24'}
                  strokeWidth={i % 2 ? 5 : 7}
                  strokeLinecap="round"
                />
              ))}
              {words.map((word, i) => (
                <g key={i} transform={`rotate(${(i / words.length) * 360}) translate(0 -38)`}>
                  <text
                    className="gb-dissolved"
                    textAnchor="middle"
                    style={{ animationDelay: `${i * WORD_STAGGER_MS + WORD_FALL_MS - 100}ms` }}
                  >
                    {word}
                  </text>
                </g>
              ))}
            </g>
            <circle className="gb-ripple" r="30" fill="none" stroke="#fde68a" strokeWidth="2" />
          </g>
          <circle r={RADIUS} fill="none" stroke={fill('rim')} strokeWidth="4" />
        </g>
      </g>

      {phase === 'mixing' && (
        <>
          <g transform="translate(120 118)">
            {INGREDIENTS.map(({ name, x, shape }, i) => (
              <g
                key={name}
                className="gb-ingredient"
                style={{ ...cssVars({ '--x': `${x}px` }), animationDelay: `${ingredientsStart + i * 700}ms` }}
              >
                {shape}
              </g>
            ))}
          </g>

          <g className="gb-spoon">
            <path d="M0 0L30-74" stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />
            <ellipse rx="9" ry="5" fill="#f59e0b" />
          </g>

          <g transform="translate(120 118)">
            {words.map((word, i) => {
              const width = word.length * 8.5 + 20;
              const side = i % 2 ? 1 : -1;
              return (
                <g
                  key={i}
                  className="gb-word"
                  style={{
                    ...cssVars({ '--x': `${side * 48}px`, '--tilt': `${side * 14}deg` }),
                    animationDelay: `${i * WORD_STAGGER_MS}ms`,
                  }}
                >
                  <rect x={-width / 2} y="-13" width={width} height="26" rx="9" fill="#f59e0b" />
                  <text textAnchor="middle" y="5" fill="#0b0802">
                    {word}
                  </text>
                </g>
              );
            })}
          </g>
        </>
      )}
    </svg>
  );
};
