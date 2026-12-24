'use client';

import React from 'react';
import { clampFontWeight, POSTER_FONT_LIST, POSTER_FONTS } from '@/lib/fonts';
import { CONTROL_INSIGHTS } from '@/lib/insights';
import type { PosterDocument, PosterFontId, TextAlign } from '@/lib/types';
import { useStudioStore } from '@/store/studioStore';

const INK_SWATCHES = ['#101010', '#ffffff', '#1f2240', '#e2ff52', '#f33f1c', '#1546b1'];
const PAPER_SWATCHES = ['#ffe22f', '#f4381b', '#f6e9d8', '#231d54', '#faf5eb', '#133c36'];

interface TypeInspectorProps {
  doc: PosterDocument;
  headlineInputRef?: React.RefObject<HTMLTextAreaElement | null>;
  signatureOnly?: boolean;
}

export function TypeSignatureControl({ doc }: { doc: PosterDocument }) {
  const beginGesture = useStudioStore((s) => s.beginGesture);
  const previewUpdate = useStudioStore((s) => s.previewUpdate);
  const commitGesture = useStudioStore((s) => s.commitGesture);

  const pct = Math.round(doc.type.morph * 100);

  const onMorphChange = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    const insight =
      clamped < 0.35
        ? CONTROL_INSIGHTS.morphQuiet
        : clamped > 0.68
          ? CONTROL_INSIGHTS.morphLoud
          : CONTROL_INSIGHTS.morphMid;
    previewUpdate(
      'type',
      (next) => {
        next.type.morph = clamped;
        next.type.customEdited = false;
        return next;
      },
      insight
    );
  };

  return (
    <div className="inspector-signature" style={{ ['--theme' as string]: 'var(--type)' }}>
      <div className="control-field__top">
        <label htmlFor="type-morph-slider" className="control-field__label">
          Quiet → Loud
        </label>
        <span className="caption">{pct}%</span>
      </div>
      <input
        id="type-morph-slider"
        type="range"
        className="control-range"
        min={0}
        max={1}
        step={0.01}
        value={doc.type.morph}
        onPointerDown={() => beginGesture('type')}
        onFocus={() => beginGesture('type')}
        onChange={(e) => onMorphChange(Number(e.target.value))}
        onPointerUp={() => commitGesture('type')}
        onBlur={() => commitGesture('type')}
      />
      <div className="inspector-signature__ends">
        <span>Quiet</span>
        <span>Loud</span>
      </div>
    </div>
  );
}

export function TypeInspector({ doc, headlineInputRef, signatureOnly = false }: TypeInspectorProps) {
  const beginGesture = useStudioStore((s) => s.beginGesture);
  const previewUpdate = useStudioStore((s) => s.previewUpdate);
  const commitGesture = useStudioStore((s) => s.commitGesture);
  const commitUpdate = useStudioStore((s) => s.commitUpdate);

  if (signatureOnly) {
    return <TypeSignatureControl doc={doc} />;
  }

  const fontMeta = POSTER_FONTS[doc.type.family];
  const isMultiline = doc.slug === 'editorial';

  const updateTypeNumeric = (
    patch: Partial<PosterDocument['type']>,
    insight: string,
    isImmediateCommit = false
  ) => {
    const updater = (next: PosterDocument) => {
      next.type = { ...next.type, ...patch, customEdited: true };
      return next;
    };
    if (isImmediateCommit) {
      commitUpdate('type', updater, insight);
    } else {
      previewUpdate('type', updater, insight);
    }
  };

  return (
    <>
      <div className="inspector-group">
        <div className="control-field__top">
          <h3 className="inspector-group__title">Headline</h3>
          <button
            type="button"
            className="caption"
            style={{ background: 'none', border: 0, padding: 0, textDecoration: 'underline' }}
            onClick={() => headlineInputRef?.current?.focus()}
          >
            Edit headline
          </button>
        </div>
        <div className="control-field">
          <label htmlFor="type-headline-input" className="sr-only">
            Headline text
          </label>
          <textarea
            ref={headlineInputRef}
            id="type-headline-input"
            className="control-textarea"
            rows={isMultiline ? 3 : 2}
            value={doc.type.headline}
            onFocus={() => beginGesture('type')}
            onChange={(e) =>
              previewUpdate(
                'type',
                (next) => {
                  next.type.headline = e.target.value;
                  return next;
                },
                CONTROL_INSIGHTS.headline
              )
            }
            onBlur={() => commitGesture('type', CONTROL_INSIGHTS.headline)}
          />
        </div>
      </div>

      <div className="inspector-group">
        <h3 className="inspector-group__title">Typeface</h3>
        <div className="control-field">
          <label htmlFor="type-family-select" className="control-field__label">
            Family
          </label>
          <select
            id="type-family-select"
            className="control-select"
            value={doc.type.family}
            onChange={(e) => {
              const family = e.target.value as PosterFontId;
              commitUpdate(
                'type',
                (next) => {
                  next.type.family = family;
                  next.type.weight = clampFontWeight(family, next.type.weight);
                  next.type.customEdited = true;
                  return next;
                },
                CONTROL_INSIGHTS.family
              );
            }}
          >
            {POSTER_FONT_LIST.map((font) => (
              <option key={font.id} value={font.id}>
                {font.label}
              </option>
            ))}
          </select>
        </div>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="type-weight-range" className="control-field__label">
              Weight
            </label>
            <input
              aria-label="Weight value"
              type="number"
              className="control-number"
              min={fontMeta.minWeight}
              max={fontMeta.maxWeight}
              step={10}
              value={Math.round(doc.type.weight)}
              onChange={(e) =>
                updateTypeNumeric(
                  { weight: clampFontWeight(doc.type.family, Number(e.target.value) || 400) },
                  CONTROL_INSIGHTS.weight,
                  true
                )
              }
            />
          </div>
          <input
            id="type-weight-range"
            type="range"
            className="control-range"
            min={fontMeta.minWeight}
            max={fontMeta.maxWeight}
            step={10}
            value={doc.type.weight}
            onPointerDown={() => beginGesture('type')}
            onChange={(e) =>
              updateTypeNumeric({ weight: Number(e.target.value) }, CONTROL_INSIGHTS.weight)
            }
            onPointerUp={() => commitGesture('type', CONTROL_INSIGHTS.weight)}
          />
        </div>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="type-size-range" className="control-field__label">
              Size (px)
            </label>
            <input
              aria-label="Size value"
              type="number"
              className="control-number"
              min={40}
              max={360}
              step={2}
              value={Math.round(doc.type.size)}
              onChange={(e) =>
                updateTypeNumeric(
                  { size: Math.max(40, Math.min(360, Number(e.target.value) || 120)) },
                  CONTROL_INSIGHTS.size,
                  true
                )
              }
            />
          </div>
          <input
            id="type-size-range"
            type="range"
            className="control-range"
            min={40}
            max={360}
            step={2}
            value={doc.type.size}
            onPointerDown={() => beginGesture('type')}
            onChange={(e) =>
              updateTypeNumeric({ size: Number(e.target.value) }, CONTROL_INSIGHTS.size)
            }
            onPointerUp={() => commitGesture('type', CONTROL_INSIGHTS.size)}
          />
        </div>
      </div>

      <div className="inspector-group">
        <h3 className="inspector-group__title">Spacing & Angle</h3>
        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="type-tracking-range" className="control-field__label">
              Tracking (em)
            </label>
            <input
              aria-label="Tracking value"
              type="number"
              className="control-number"
              min={-0.12}
              max={0.28}
              step={0.01}
              value={Number(doc.type.trackingEm.toFixed(2))}
              onChange={(e) =>
                updateTypeNumeric(
                  { trackingEm: Math.max(-0.12, Math.min(0.28, Number(e.target.value) || 0)) },
                  CONTROL_INSIGHTS.tracking,
                  true
                )
              }
            />
          </div>
          <input
            id="type-tracking-range"
            type="range"
            className="control-range"
            min={-0.12}
            max={0.28}
            step={0.005}
            value={doc.type.trackingEm}
            onPointerDown={() => beginGesture('type')}
            onChange={(e) =>
              updateTypeNumeric({ trackingEm: Number(e.target.value) }, CONTROL_INSIGHTS.tracking)
            }
            onPointerUp={() => commitGesture('type', CONTROL_INSIGHTS.tracking)}
          />
        </div>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="type-lh-range" className="control-field__label">
              Line height
            </label>
            <input
              aria-label="Line height value"
              type="number"
              className="control-number"
              min={0.5}
              max={1.5}
              step={0.02}
              value={Number(doc.type.lineHeight.toFixed(2))}
              onChange={(e) =>
                updateTypeNumeric(
                  { lineHeight: Math.max(0.5, Math.min(1.5, Number(e.target.value) || 1)) },
                  CONTROL_INSIGHTS.lineHeight,
                  true
                )
              }
            />
          </div>
          <input
            id="type-lh-range"
            type="range"
            className="control-range"
            min={0.5}
            max={1.5}
            step={0.02}
            value={doc.type.lineHeight}
            onPointerDown={() => beginGesture('type')}
            onChange={(e) =>
              updateTypeNumeric({ lineHeight: Number(e.target.value) }, CONTROL_INSIGHTS.lineHeight)
            }
            onPointerUp={() => commitGesture('type', CONTROL_INSIGHTS.lineHeight)}
          />
        </div>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="type-rot-range" className="control-field__label">
              Rotation (°)
            </label>
            <input
              aria-label="Rotation degrees"
              type="number"
              className="control-number"
              min={-25}
              max={25}
              step={1}
              value={Math.round(doc.type.rotation)}
              onChange={(e) =>
                updateTypeNumeric(
                  { rotation: Math.max(-25, Math.min(25, Number(e.target.value) || 0)) },
                  CONTROL_INSIGHTS.rotation,
                  true
                )
              }
            />
          </div>
          <input
            id="type-rot-range"
            type="range"
            className="control-range"
            min={-25}
            max={25}
            step={1}
            value={doc.type.rotation}
            onPointerDown={() => beginGesture('type')}
            onChange={(e) =>
              updateTypeNumeric({ rotation: Number(e.target.value) }, CONTROL_INSIGHTS.rotation)
            }
            onPointerUp={() => commitGesture('type', CONTROL_INSIGHTS.rotation)}
          />
        </div>

        <div className="control-field">
          <span className="control-field__label">Alignment</span>
          <div className="segmented" role="group" aria-label="Text alignment">
            {(['left', 'center', 'right'] as TextAlign[]).map((align) => (
              <button
                key={align}
                type="button"
                className="segmented__btn"
                aria-pressed={doc.type.align === align}
                onClick={() => updateTypeNumeric({ align }, CONTROL_INSIGHTS.align, true)}
              >
                {align[0].toUpperCase() + align.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="inspector-group">
        <h3 className="inspector-group__title">Ink & Paper</h3>
        <div className="control-field">
          <span className="control-field__label">Ink</span>
          <div className="swatch-row">
            {INK_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch-btn${
                  doc.type.inkColor.toLowerCase() === hex ? ' swatch-btn--active' : ''
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Set ink colour to ${hex}`}
                onClick={() => updateTypeNumeric({ inkColor: hex }, CONTROL_INSIGHTS.ink, true)}
              />
            ))}
            <input
              type="color"
              aria-label="Custom ink colour"
              className="color-input-native"
              value={doc.type.inkColor}
              onChange={(e) =>
                updateTypeNumeric({ inkColor: e.target.value }, CONTROL_INSIGHTS.ink, true)
              }
            />
          </div>
        </div>

        <div className="control-field">
          <span className="control-field__label">Paper</span>
          <div className="swatch-row">
            {PAPER_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch-btn${
                  doc.type.paperColor.toLowerCase() === hex ? ' swatch-btn--active' : ''
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Set paper colour to ${hex}`}
                onClick={() => updateTypeNumeric({ paperColor: hex }, CONTROL_INSIGHTS.paper, true)}
              />
            ))}
            <input
              type="color"
              aria-label="Custom paper colour"
              className="color-input-native"
              value={doc.type.paperColor}
              onChange={(e) =>
                updateTypeNumeric({ paperColor: e.target.value }, CONTROL_INSIGHTS.paper, true)
              }
            />
          </div>
        </div>
      </div>
    </>
  );
}
