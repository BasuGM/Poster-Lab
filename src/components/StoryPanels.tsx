'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LESSONS } from '@/lib/presets';
import { ArrowRightIcon } from './Icons';

function TypeStoryDemo({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 560 360"
      className="story-panel__art-svg"
      role="img"
      aria-label="Interactive typography tracking demonstration"
    >
      <rect width="560" height="360" fill="#ffe22f" />
      <text
        x="280"
        y="174"
        textAnchor="middle"
        fontFamily="'Inter', sans-serif"
        fontSize={active ? 128 : 112}
        fontWeight={active ? 900 : 500}
        letterSpacing={active ? '-0.05em' : '0.12em'}
        fill="#101010"
        style={{ transition: 'all 280ms cubic-bezier(.2,.75,.25,1)' }}
      >
        SHAPE
      </text>
      <rect
        x={active ? 64 : 110}
        y="214"
        width={active ? 432 : 340}
        height="6"
        fill="#101010"
        style={{ transition: 'all 280ms cubic-bezier(.2,.75,.25,1)' }}
      />
      <text
        x="280"
        y="272"
        textAnchor="middle"
        fontFamily="'Geist Mono', monospace"
        fontSize="16"
        fontWeight="500"
        letterSpacing={active ? '0.02em' : '0.28em'}
        fill="#101010"
        style={{ transition: 'all 280ms cubic-bezier(.2,.75,.25,1)' }}
      >
        {active ? 'TIGHT TRACKING · WEIGHT 900' : 'OPEN TRACKING · WEIGHT 500'}
      </text>
    </svg>
  );
}

function FormStoryDemo({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 560 360"
      className="story-panel__art-svg"
      role="img"
      aria-label="Interactive geometric form separation demonstration"
    >
      <rect width="560" height="360" fill="#f1ead8" />
      <circle
        cx={active ? 148 : 206}
        cy={active ? 116 : 148}
        r="72"
        fill="#e64120"
        style={{ transition: 'all 320ms cubic-bezier(.2,.75,.25,1)' }}
      />
      <rect
        x={active ? 356 : 306}
        y={active ? 48 : 74}
        width="74"
        height="218"
        fill="#1546b1"
        transform={active ? 'rotate(8 393 157)' : 'rotate(0 343 183)'}
        style={{ transition: 'all 320ms cubic-bezier(.2,.75,.25,1)' }}
      />
      <rect
        x={active ? 132 : 162}
        y={active ? 228 : 196}
        width="256"
        height="34"
        fill="#171715"
        transform={active ? 'rotate(-26 260 245)' : 'rotate(-34 290 213)'}
        style={{ transition: 'all 320ms cubic-bezier(.2,.75,.25,1)' }}
      />
      <circle
        cx={active ? 156 : 210}
        cy={active ? 292 : 264}
        r="28"
        fill="#171715"
        style={{ transition: 'all 320ms cubic-bezier(.2,.75,.25,1)' }}
      />
    </svg>
  );
}

const COLOUR_DEMO_PALETTES = [
  ['#24134e', '#f9573a', '#ffab5c', '#82dbcc'],
  ['#133c36', '#f36d4c', '#bdde94', '#f1facf'],
  ['#1925a9', '#f7496b', '#fbe05e', '#fef3ce'],
];

function ColourStoryDemo({ paletteIdx }: { paletteIdx: number }) {
  const pal = COLOUR_DEMO_PALETTES[paletteIdx % COLOUR_DEMO_PALETTES.length];
  return (
    <svg
      viewBox="0 0 560 360"
      className="story-panel__art-svg"
      role="img"
      aria-label="Interactive colour palette switching demonstration"
    >
      <rect
        width="560"
        height="360"
        fill={pal[0]}
        style={{ transition: 'fill 260ms cubic-bezier(.2,.75,.25,1)' }}
      />
      {[126, 98, 72, 46, 22].map((r, i) => (
        <circle
          key={r}
          cx="280"
          cy={170 + i * 10}
          r={r}
          fill={pal[(i % 3) + 1]}
          style={{ transition: 'fill 260ms cubic-bezier(.2,.75,.25,1)' }}
        />
      ))}
      <g transform="translate(184 316)">
        {pal.map((hex, i) => (
          <rect
            key={i}
            x={i * 52}
            y="0"
            width="36"
            height="14"
            rx="7"
            fill={hex}
            stroke="#ffffff"
            strokeOpacity="0.45"
            strokeWidth="1"
            style={{ transition: 'fill 260ms cubic-bezier(.2,.75,.25,1)' }}
          />
        ))}
      </g>
    </svg>
  );
}

function GridStoryDemo({ active }: { active: boolean }) {
  const cols = [44, 166, 288, 410];
  return (
    <svg
      viewBox="0 0 560 360"
      className="story-panel__art-svg"
      role="img"
      aria-label="Interactive Swiss grid guide demonstration"
    >
      <rect width="560" height="360" fill="#faf5eb" />
      {/* Construction guides */}
      <g
        opacity={active ? 1 : 0}
        style={{ transition: 'opacity 240ms cubic-bezier(.2,.75,.25,1)' }}
      >
        {cols.map((x) => (
          <rect
            key={x}
            x={x}
            y="24"
            width="106"
            height="312"
            fill="#f33f1c"
            fillOpacity="0.09"
            stroke="#f33f1c"
            strokeOpacity="0.45"
            strokeDasharray="4 4"
          />
        ))}
        {[88, 152, 216, 280].map((y) => (
          <line
            key={y}
            x1="24"
            x2="536"
            y1={y}
            y2={y}
            stroke="#191919"
            strokeOpacity="0.22"
            strokeDasharray="3 3"
          />
        ))}
      </g>

      {/* Poster elements snapping from offset to aligned grid tracks */}
      <text
        x={active ? 44 : 78}
        y={active ? 116 : 132}
        fontFamily="'Inter', sans-serif"
        fontSize="64"
        fontWeight="800"
        fill="#191919"
        transform={active ? 'rotate(0 44 116)' : 'rotate(-6 78 132)'}
        style={{ transition: 'all 320ms cubic-bezier(.2,.75,.25,1)' }}
      >
        Swiss
      </text>
      <circle
        cx={active ? 410 : 374}
        cy={active ? 216 : 188}
        r="74"
        fill="#f33f1c"
        style={{ transition: 'all 320ms cubic-bezier(.2,.75,.25,1)' }}
      />
      <rect
        x={active ? 44 : 62}
        y={active ? 280 : 298}
        width={active ? 472 : 380}
        height="5"
        fill="#191919"
        style={{ transition: 'all 320ms cubic-bezier(.2,.75,.25,1)' }}
      />
    </svg>
  );
}

export function StoryPanels() {
  const [typeActive, setTypeActive] = useState(false);
  const [formActive, setFormActive] = useState(false);
  const [colourIdx, setColourIdx] = useState(0);
  const [gridActive, setGridActive] = useState(false);

  return (
    <section id="lessons" className="wrap lessons-section" aria-label="Learn by playing">
      <div className="section-header">
        <p className="eyebrow">Learn by playing</p>
        <h2 className="section-title">Four principles, sixteen posters.</h2>
      </div>

      <div className="story-stack">
        {LESSONS.map((lesson, idx) => {
          const isFlipped = idx % 2 === 1;

          const renderArtwork = () => {
            if (lesson.route === 'type') {
              return (
                <button
                  type="button"
                  className="story-panel__art"
                  aria-pressed={typeActive}
                  aria-label="Toggle typography tracking demo"
                  onPointerEnter={() => setTypeActive(true)}
                  onPointerLeave={() => setTypeActive(false)}
                  onFocus={() => setTypeActive(true)}
                  onBlur={() => setTypeActive(false)}
                  onClick={() => setTypeActive((v) => !v)}
                >
                  <TypeStoryDemo active={typeActive} />
                  <span className="story-panel__art-badge">
                    {typeActive ? 'Loud · tight' : 'Hover, focus or tap'}
                  </span>
                </button>
              );
            }
            if (lesson.route === 'form') {
              return (
                <button
                  type="button"
                  className="story-panel__art"
                  aria-pressed={formActive}
                  aria-label="Toggle geometric form separation demo"
                  onPointerEnter={() => setFormActive(true)}
                  onPointerLeave={() => setFormActive(false)}
                  onFocus={() => setFormActive(true)}
                  onBlur={() => setFormActive(false)}
                  onClick={() => setFormActive((v) => !v)}
                >
                  <FormStoryDemo active={formActive} />
                  <span className="story-panel__art-badge">
                    {formActive ? 'Exploded' : 'Hover, focus or tap'}
                  </span>
                </button>
              );
            }
            if (lesson.route === 'colour') {
              return (
                <button
                  type="button"
                  className="story-panel__art"
                  aria-label="Switch colour harmony palette demo"
                  onPointerEnter={() => setColourIdx((c) => c + 1)}
                  onFocus={() => setColourIdx((c) => c + 1)}
                  onClick={() => setColourIdx((c) => c + 1)}
                >
                  <ColourStoryDemo paletteIdx={colourIdx} />
                  <span className="story-panel__art-badge">
                    Palette {(colourIdx % COLOUR_DEMO_PALETTES.length) + 1} / 3
                  </span>
                </button>
              );
            }
            return (
              <button
                type="button"
                className="story-panel__art"
                aria-pressed={gridActive}
                aria-label="Toggle Swiss grid construction guides demo"
                onPointerEnter={() => setGridActive(true)}
                onPointerLeave={() => setGridActive(false)}
                onFocus={() => setGridActive(true)}
                onBlur={() => setGridActive(false)}
                onClick={() => setGridActive((v) => !v)}
              >
                <GridStoryDemo active={gridActive} />
                <span className="story-panel__art-badge">
                  {gridActive ? 'Guides active' : 'Hover, focus or tap'}
                </span>
              </button>
            );
          };

          return (
            <article
              key={lesson.route}
              className={`story-panel${isFlipped ? ' story-panel--flip' : ''}`}
              style={{ ['--theme' as string]: lesson.themeToken }}
            >
              <div className="story-panel__copy">
                <p className="eyebrow">{lesson.eyebrow}</p>
                <h3 className="story-panel__title">{lesson.title}</h3>
                <p className="story-panel__desc">{lesson.premise}</p>
                <Link href={`/${lesson.route}`} className="story-panel__cta">
                  <span>Explore {lesson.label}</span>
                  <ArrowRightIcon size={18} />
                </Link>
              </div>
              {renderArtwork()}
            </article>
          );
        })}
      </div>
    </section>
  );
}
