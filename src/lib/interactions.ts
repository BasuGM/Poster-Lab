import {
  morph as rawMorph,
  explode as rawExplode,
  order as rawOrder,
  tracks as rawTracks,
  harmony as rawHarmony,
  offsets as rawOffsets,
} from '../../helpers/interactions.mjs';
import type { HarmonyMode } from './types';

export interface MorphResult {
  weight: number;
  scale: number;
  trackingEm: number;
  lineHeight: number;
  angle: number;
  dy: number;
}

export interface Pose {
  x: number;
  y: number;
  angle?: number;
}

export interface Track {
  start: number;
  width: number;
}

export const HARMONY_OFFSETS: Record<HarmonyMode, [number, number, number, number]> =
  rawOffsets as Record<HarmonyMode, [number, number, number, number]>;

export const HARMONY_MODES: { id: HarmonyMode; label: string; description: string }[] = [
  { id: 'mono', label: 'Mono', description: 'One hue varied across light and dark values.' },
  { id: 'analogous', label: 'Analogous', description: 'Neighbouring hues create calm visual flow.' },
  { id: 'complementary', label: 'Complementary', description: 'Opposite hues maximise chromatic tension.' },
  { id: 'triadic', label: 'Triadic', description: 'Three evenly spaced hues balance energy.' },
  { id: 'split', label: 'Split', description: 'High contrast softened by adjacent complements.' },
  { id: 'tetradic', label: 'Tetradic', description: 'Four-point harmony rich with interplay.' },
];

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function morph(t: number): MorphResult {
  return rawMorph(clamp01(t)) as MorphResult;
}

/**
 * Calibrates morph(t) relative to a preset's authored baseline morph0,
 * so at t === morph0 every delta is exact identity (no visual shift on load).
 */
export function morphRelative(t: number, morph0: number): {
  scaleRatio: number;
  trackingDelta: number;
  lineHeightRatio: number;
  angleDelta: number;
  dyDelta: number;
  weightDelta: number;
} {
  const cur = morph(t);
  const base = morph(morph0);
  return {
    scaleRatio: cur.scale / base.scale,
    trackingDelta: cur.trackingEm - base.trackingEm,
    lineHeightRatio: cur.lineHeight / base.lineHeight,
    angleDelta: cur.angle - base.angle,
    dyDelta: cur.dy - base.dy,
    weightDelta: cur.weight - base.weight,
  };
}

export function explode(pose: Pose, index: number, t: number): { x: number; y: number; angle: number } {
  return rawExplode(pose, index, clamp01(t)) as { x: number; y: number; angle: number };
}

export function order(pose: Pose, index: number, t: number): { x: number; y: number; angle: number } {
  return rawOrder(pose, index, clamp01(t)) as { x: number; y: number; angle: number };
}

export interface ClampedGridAxis {
  count: number;
  margin: number;
  gap: number;
  tracks: Track[];
}

export function safeTracks(
  size: number,
  count: number,
  margin: number,
  gap: number,
  minTrackWidth = 12
): ClampedGridAxis {
  const safeCount = Math.max(1, Math.min(12, Math.round(count)));
  const maxMargin = Math.max(0, Math.floor((size - safeCount * minTrackWidth) / 2));
  const safeMargin = Math.max(0, Math.min(maxMargin, Math.round(margin)));
  const remaining = size - 2 * safeMargin - safeCount * minTrackWidth;
  const maxGap = safeCount > 1 ? Math.max(0, Math.floor(remaining / (safeCount - 1))) : 0;
  const safeGap = Math.max(0, Math.min(maxGap, Math.round(gap)));
  const computed = rawTracks(size, safeCount, safeMargin, safeGap) as Track[];
  return {
    count: safeCount,
    margin: safeMargin,
    gap: safeGap,
    tracks: computed,
  };
}

export function harmony(
  mode: HarmonyMode,
  h: number,
  s: number,
  l: number,
  locks: (string | undefined)[] = []
): [string, string, string, string] {
  const res = rawHarmony(mode, h, s, l, locks) as string[];
  return [res[0], res[1], res[2], res[3]];
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return {
    h: Math.round(((h % 360) + 360) % 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ll = Math.min(0.96, Math.max(0.04, l / 100));
  const a = clamp01(s / 100) * Math.min(ll, 1 - ll);
  return (
    '#' +
    [0, 8, 4]
      .map((n) => {
        const k = (n + hh / 30) % 12;
        return Math.round(255 * (ll - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Ensures the fixed poster captions stay readable (>= 4.5:1) against the current paper colour.
 * Prefers the palette's ink slot when readable, otherwise picks the best contrasting slot or #111111 / #ffffff.
 */
export function getContrastingCaptionInk(
  paperHex: string,
  preferredHex: string,
  palette: [string, string, string, string]
): string {
  if (contrastRatio(paperHex, preferredHex) >= 4.5) {
    return preferredHex;
  }
  const candidates = [...palette.slice(1), '#111111', '#ffffff'];
  let best = '#111111';
  let bestRatio = 0;
  for (const cand of candidates) {
    const ratio = contrastRatio(paperHex, cand);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      best = cand;
    }
  }
  return best;
}
