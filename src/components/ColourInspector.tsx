'use client';

import React, { useState } from 'react';
import { CONTROL_INSIGHTS } from '@/lib/insights';
import { HARMONY_MODES, harmony } from '@/lib/interactions';
import type { HarmonyMode, PosterDocument } from '@/lib/types';
import { useStudioStore } from '@/store/studioStore';
import { HarmonyWheel } from './HarmonyWheel';
import { CopyIcon, LockIcon } from './Icons';

const SLOT_LABELS = ['Paper', 'Primary Ink', 'Accent A', 'Accent B'];

function applyHarmonyToDoc(
  doc: PosterDocument,
  nextHue: number,
  nextSat: number,
  nextLight: number,
  nextMode: HarmonyMode
): PosterDocument {
  const lockedColors = doc.colour.locks.map((isLocked, i) =>
    isLocked ? doc.palette[i] : undefined
  );
  doc.palette = harmony(nextMode, nextHue, nextSat, nextLight, lockedColors);
  doc.colour = {
    ...doc.colour,
    hasEdited: true,
    mode: nextMode,
    hue: nextHue,
    saturation: nextSat,
    lightness: nextLight,
  };
  return doc;
}

export function ColourSignatureControl({ doc }: { doc: PosterDocument }) {
  const beginGesture = useStudioStore((s) => s.beginGesture);
  const previewUpdate = useStudioStore((s) => s.previewUpdate);
  const commitGesture = useStudioStore((s) => s.commitGesture);

  return (
    <div className="inspector-signature" style={{ ['--theme' as string]: 'var(--colour)' }}>
      <div className="control-field__top">
        <span className="control-field__label">Live harmony wheel</span>
        <span className="caption">{doc.colour.hasEdited ? doc.colour.mode : 'Authored'}</span>
      </div>
      <div className="harmony-wheel-wrap">
        <HarmonyWheel
          hue={doc.colour.hue}
          saturation={doc.colour.saturation}
          lightness={doc.colour.lightness}
          mode={doc.colour.mode}
          onStartDrag={() => beginGesture('colour')}
          onChangeHue={(h) =>
            previewUpdate(
              'colour',
              (next) =>
                applyHarmonyToDoc(
                  next,
                  h,
                  next.colour.saturation,
                  next.colour.lightness,
                  next.colour.mode
                ),
              CONTROL_INSIGHTS.wheel
            )
          }
          onEndDrag={() => commitGesture('colour', CONTROL_INSIGHTS.wheel)}
        />
      </div>
    </div>
  );
}

export function ColourInspector({ doc }: { doc: PosterDocument }) {
  const beginGesture = useStudioStore((s) => s.beginGesture);
  const previewUpdate = useStudioStore((s) => s.previewUpdate);
  const commitGesture = useStudioStore((s) => s.commitGesture);
  const commitUpdate = useStudioStore((s) => s.commitUpdate);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopyHex = async (hex: string, idx: number) => {
    try {
      await navigator.clipboard?.writeText(hex.toUpperCase());
    } catch {
      // Clipboard may be unavailable in non-secure contexts
    }
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx((cur) => (cur === idx ? null : cur)), 1400);
  };

  const handleShuffleUnlocked = () => {
    commitUpdate(
      'colour',
      (next) => {
        const unlockedIndices = [0, 1, 2, 3].filter((i) => !next.colour.locks[i]);
        if (unlockedIndices.length < 2) return next;
        const rotated = unlockedIndices.map(
          (_, k) => next.palette[unlockedIndices[(k + 1) % unlockedIndices.length]]
        );
        unlockedIndices.forEach((slotIdx, k) => {
          next.palette[slotIdx] = rotated[k];
        });
        next.colour.hasEdited = true;
        return next;
      },
      CONTROL_INSIGHTS.shuffle
    );
  };

  return (
    <>
      <div className="inspector-group">
        <h3 className="inspector-group__title">Harmony Mode</h3>
        <div className="chip-grid">
          {HARMONY_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="chip-btn"
              aria-pressed={doc.colour.mode === m.id}
              onClick={() =>
                commitUpdate(
                  'colour',
                  (next) =>
                    applyHarmonyToDoc(
                      next,
                      next.colour.hue,
                      next.colour.saturation,
                      next.colour.lightness,
                      m.id
                    ),
                  m.description
                )
              }
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="inspector-group">
        <h3 className="inspector-group__title">HSL Controls</h3>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="colour-hue-range" className="control-field__label">
              Hue (°)
            </label>
            <input
              aria-label="Hue value"
              type="number"
              className="control-number"
              min={0}
              max={360}
              value={Math.round(doc.colour.hue)}
              onChange={(e) => {
                const h = ((Number(e.target.value) || 0) % 360 + 360) % 360;
                commitUpdate(
                  'colour',
                  (next) =>
                    applyHarmonyToDoc(
                      next,
                      h,
                      next.colour.saturation,
                      next.colour.lightness,
                      next.colour.mode
                    ),
                  CONTROL_INSIGHTS.wheel
                );
              }}
            />
          </div>
          <input
            id="colour-hue-range"
            type="range"
            className="control-range"
            min={0}
            max={360}
            step={1}
            value={doc.colour.hue}
            onPointerDown={() => beginGesture('colour')}
            onChange={(e) =>
              previewUpdate(
                'colour',
                (next) =>
                  applyHarmonyToDoc(
                    next,
                    Number(e.target.value),
                    next.colour.saturation,
                    next.colour.lightness,
                    next.colour.mode
                  ),
                CONTROL_INSIGHTS.wheel
              )
            }
            onPointerUp={() => commitGesture('colour', CONTROL_INSIGHTS.wheel)}
          />
        </div>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="colour-sat-range" className="control-field__label">
              Saturation (%)
            </label>
            <input
              aria-label="Saturation value"
              type="number"
              className="control-number"
              min={0}
              max={100}
              value={Math.round(doc.colour.saturation)}
              onChange={(e) => {
                const s = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                commitUpdate(
                  'colour',
                  (next) =>
                    applyHarmonyToDoc(
                      next,
                      next.colour.hue,
                      s,
                      next.colour.lightness,
                      next.colour.mode
                    ),
                  CONTROL_INSIGHTS.saturation
                );
              }}
            />
          </div>
          <input
            id="colour-sat-range"
            type="range"
            className="control-range"
            min={0}
            max={100}
            step={1}
            value={doc.colour.saturation}
            onPointerDown={() => beginGesture('colour')}
            onChange={(e) =>
              previewUpdate(
                'colour',
                (next) =>
                  applyHarmonyToDoc(
                    next,
                    next.colour.hue,
                    Number(e.target.value),
                    next.colour.lightness,
                    next.colour.mode
                  ),
                CONTROL_INSIGHTS.saturation
              )
            }
            onPointerUp={() => commitGesture('colour', CONTROL_INSIGHTS.saturation)}
          />
        </div>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="colour-light-range" className="control-field__label">
              Lightness (%)
            </label>
            <input
              aria-label="Lightness value"
              type="number"
              className="control-number"
              min={10}
              max={90}
              value={Math.round(doc.colour.lightness)}
              onChange={(e) => {
                const l = Math.max(10, Math.min(90, Number(e.target.value) || 50));
                commitUpdate(
                  'colour',
                  (next) =>
                    applyHarmonyToDoc(
                      next,
                      next.colour.hue,
                      next.colour.saturation,
                      l,
                      next.colour.mode
                    ),
                  CONTROL_INSIGHTS.lightness
                );
              }}
            />
          </div>
          <input
            id="colour-light-range"
            type="range"
            className="control-range"
            min={10}
            max={90}
            step={1}
            value={doc.colour.lightness}
            onPointerDown={() => beginGesture('colour')}
            onChange={(e) =>
              previewUpdate(
                'colour',
                (next) =>
                  applyHarmonyToDoc(
                    next,
                    next.colour.hue,
                    next.colour.saturation,
                    Number(e.target.value),
                    next.colour.mode
                  ),
                CONTROL_INSIGHTS.lightness
              )
            }
            onPointerUp={() => commitGesture('colour', CONTROL_INSIGHTS.lightness)}
          />
        </div>
      </div>

      <div className="inspector-group">
        <div className="control-field__top">
          <h3 className="inspector-group__title">Palette Slots</h3>
          <button
            type="button"
            className="caption"
            style={{ background: 'none', border: 0, padding: 0, textDecoration: 'underline' }}
            onClick={handleShuffleUnlocked}
          >
            Shuffle unlocked
          </button>
        </div>

        <div className="palette-slot-list">
          {doc.palette.map((hex, i) => {
            const locked = doc.colour.locks[i];
            const isSelected = doc.colour.selectedSlot === i;
            return (
              <div
                key={i}
                className={`palette-slot${isSelected ? ' palette-slot--active' : ''}`}
              >
                <input
                  type="color"
                  aria-label={`Edit ${SLOT_LABELS[i]} colour`}
                  className="color-input-native"
                  value={hex}
                  onChange={(e) =>
                    commitUpdate(
                      'colour',
                      (next) => {
                        next.palette[i] = e.target.value;
                        next.colour.hasEdited = true;
                        next.colour.selectedSlot = i as 0 | 1 | 2 | 3;
                        return next;
                      },
                      CONTROL_INSIGHTS.wheel
                    )
                  }
                />
                <div className="palette-slot__meta">
                  <span className="palette-slot__role">{SLOT_LABELS[i]}</span>
                  <span className="palette-slot__hex">
                    {copiedIdx === i ? 'COPIED' : hex.toUpperCase()}
                  </span>
                </div>
                <button
                  type="button"
                  className="slot-action-btn"
                  aria-label={locked ? `Unlock ${SLOT_LABELS[i]}` : `Lock ${SLOT_LABELS[i]}`}
                  aria-pressed={locked}
                  onClick={() =>
                    commitUpdate(
                      'colour',
                      (next) => {
                        next.colour.locks[i] = !next.colour.locks[i];
                        return next;
                      },
                      CONTROL_INSIGHTS.lock
                    )
                  }
                >
                  <LockIcon locked={locked} />
                </button>
                <button
                  type="button"
                  className="slot-action-btn"
                  aria-label={`Copy ${SLOT_LABELS[i]} HEX ${hex}`}
                  onClick={() => handleCopyHex(hex, i)}
                >
                  <CopyIcon />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="inspector-group">
        <h3 className="inspector-group__title">Value Check</h3>
        <button
          type="button"
          className="chip-btn"
          aria-pressed={doc.colour.grayscale}
          onClick={() =>
            previewUpdate(
              'colour',
              (next) => {
                next.colour.grayscale = !next.colour.grayscale;
                return next;
              },
              CONTROL_INSIGHTS.grayscale
            )
          }
        >
          Grayscale preview {doc.colour.grayscale ? '(On · View only)' : '(Off)'}
        </button>
      </div>
    </>
  );
}
