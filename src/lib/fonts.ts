import type { PosterFontId, PosterLayer } from './types';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export function buildLocalFontFaceCss(): string {
  const fonts = [
    { family: 'Instrument Sans', weight: '400 700', file: 'instrument-sans.woff2' },
    { family: 'Geist Mono', weight: '100 900', file: 'geist-mono.woff2' },
    { family: 'Inter', weight: '100 900', file: 'inter.woff2' },
    { family: 'Archivo', weight: '100 900', file: 'archivo.woff2' },
    { family: 'Playfair Display', weight: '400 900', file: 'playfair-display.woff2' },
  ];
  return fonts
    .map(
      (f) =>
        `@font-face{font-family:"${f.family}";font-style:normal;font-weight:${f.weight};font-display:swap;src:url("${BASE_PATH}/fonts/${f.file}") format("woff2");}`
    )
    .join('\n');
}

export interface FontMeta {
  id: PosterFontId;
  label: string;
  cssFamily: string;
  fallback: string;
  minWeight: number;
  maxWeight: number;
  woff2Url: string;
  license: string;
}

export const POSTER_FONTS: Record<PosterFontId, FontMeta> = {
  Inter: {
    id: 'Inter',
    label: 'Inter (Neo-Grotesk)',
    cssFamily: "'Inter', sans-serif",
    fallback: 'sans-serif',
    minWeight: 100,
    maxWeight: 900,
    woff2Url: `${BASE_PATH}/fonts/inter.woff2`,
    license: 'SIL OFL 1.1',
  },
  Archivo: {
    id: 'Archivo',
    label: 'Archivo (Poster Display)',
    cssFamily: "'Archivo', sans-serif",
    fallback: 'sans-serif',
    minWeight: 100,
    maxWeight: 900,
    woff2Url: `${BASE_PATH}/fonts/archivo.woff2`,
    license: 'SIL OFL 1.1',
  },
  'Playfair Display': {
    id: 'Playfair Display',
    label: 'Playfair Display (Editorial)',
    cssFamily: "'Playfair Display', serif",
    fallback: 'serif',
    minWeight: 400,
    maxWeight: 900,
    woff2Url: `${BASE_PATH}/fonts/playfair-display.woff2`,
    license: 'SIL OFL 1.1',
  },
  'Geist Mono': {
    id: 'Geist Mono',
    label: 'Geist Mono (Technical)',
    cssFamily: "'Geist Mono', monospace",
    fallback: 'monospace',
    minWeight: 100,
    maxWeight: 900,
    woff2Url: `${BASE_PATH}/fonts/geist-mono.woff2`,
    license: 'SIL OFL 1.1',
  },
};

export const POSTER_FONT_LIST: FontMeta[] = Object.values(POSTER_FONTS);

export function resolveFontId(family?: string): PosterFontId {
  if (!family) return 'Inter';
  const lower = family.toLowerCase();
  if (lower.includes('archivo')) return 'Archivo';
  if (lower.includes('playfair') || lower.includes('serif') && !lower.includes('sans')) {
    return 'Playfair Display';
  }
  if (lower.includes('geist') || lower.includes('mono')) return 'Geist Mono';
  return 'Inter';
}

export function clampFontWeight(fontId: PosterFontId, weight: number): number {
  const meta = POSTER_FONTS[fontId];
  return Math.round(Math.min(meta.maxWeight, Math.max(meta.minWeight, weight)));
}

let measureCanvas: HTMLCanvasElement | null = null;

export function measureTextWidth(
  text: string,
  family: string,
  weight: number,
  size: number,
  trackingEm = 0
): number {
  if (typeof document === 'undefined') {
    return text.length * size * 0.58;
  }
  if (!measureCanvas) {
    measureCanvas = document.createElement('canvas');
  }
  const ctx = measureCanvas.getContext('2d');
  if (!ctx) return text.length * size * 0.58;
  const fontId = resolveFontId(family);
  ctx.font = `${Math.round(weight)} ${size}px ${POSTER_FONTS[fontId].cssFamily}`;
  const metrics = ctx.measureText(text);
  const trackingExtra = Math.max(0, text.length - 1) * trackingEm * size;
  return metrics.width + trackingExtra;
}

export async function ensurePosterFontsLoaded(layers?: PosterLayer[]): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  const fontLoadPromises: Promise<unknown>[] = [
    document.fonts.load('400 18px "Instrument Sans"'),
    document.fonts.load('500 14px "Geist Mono"'),
    document.fonts.load('800 48px "Inter"'),
    document.fonts.load('900 48px "Archivo"'),
    document.fonts.load('400 48px "Playfair Display"'),
  ];

  if (layers) {
    const seen = new Set<string>();
    for (const layer of layers) {
      if (layer.kind !== 'text') continue;
      const fontId = resolveFontId(layer.family);
      const w = clampFontWeight(fontId, layer.weight ?? 700);
      const key = `${w} "${fontId}"`;
      if (!seen.has(key)) {
        seen.add(key);
        fontLoadPromises.push(document.fonts.load(`${w} 48px "${fontId}"`));
      }
    }
  }

  await Promise.allSettled(fontLoadPromises);
  await document.fonts.ready;
}

const fontBase64Cache = new Map<PosterFontId, string>();

export async function getFontBase64DataUri(fontId: PosterFontId): Promise<string | null> {
  if (fontBase64Cache.has(fontId)) {
    return fontBase64Cache.get(fontId)!;
  }
  if (typeof fetch === 'undefined') return null;
  try {
    const meta = POSTER_FONTS[fontId];
    const response = await fetch(meta.woff2Url);
    if (!response.ok) return null;
    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const dataUri = `data:font/woff2;base64,${btoa(binary)}`;
    fontBase64Cache.set(fontId, dataUri);
    return dataUri;
  } catch {
    return null;
  }
}

export async function buildEmbeddedFontStyleCss(usedFontIds: PosterFontId[]): Promise<string> {
  const unique = Array.from(new Set(usedFontIds));
  const rules = await Promise.all(
    unique.map(async (id) => {
      const dataUri = await getFontBase64DataUri(id);
      if (!dataUri) return '';
      const meta = POSTER_FONTS[id];
      return `@font-face{font-family:'${meta.id}';font-style:normal;font-weight:${meta.minWeight} ${meta.maxWeight};src:url('${dataUri}') format('woff2');}`;
    })
  );
  return rules.filter(Boolean).join('\n');
}
