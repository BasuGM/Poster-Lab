import { presets as rawPresets } from '../../helpers/presets.mjs';
import { clampFontWeight, measureTextWidth, POSTER_FONTS, resolveFontId } from './fonts';
import { computeGridAlignedLayers, getDefaultGridState, PAPER_W } from './gridSpans';
import {
  explode,
  getContrastingCaptionInk,
  hexToHsl,
  morphRelative,
  order,
} from './interactions';
import type {
  LessonMeta,
  LessonRoute,
  PosterDocument,
  PosterLayer,
  Preset,
  ResolvedLayer,
  TypeControlState,
} from './types';

interface RawLayer {
  id: string;
  kind: 'rect' | 'circle' | 'text';
  x: number;
  y: number;
  slot: number;
  w?: number;
  h?: number;
  radius?: number;
  angle?: number;
  text?: string;
  size?: number;
  family?: string;
  weight?: number;
}

interface RawPreset {
  name: string;
  slug: string;
  route: LessonRoute;
  url: string;
  palette: string[];
  layers: RawLayer[];
}

export const LESSONS: LessonMeta[] = [
  {
    route: 'type',
    number: '01',
    label: 'Type',
    eyebrow: '01 / TYPOGRAPHY',
    title: 'Words have shape.',
    premise: 'Modulate weight, rhythm and scale to turn the same words from a whisper into a shout.',
    signatureLabel: 'Quiet → Loud',
    themeToken: 'var(--type)',
    themeHex: '#dceeb1',
  },
  {
    route: 'form',
    number: '02',
    label: 'Form',
    eyebrow: '02 / FORM',
    title: 'Everything starts with a shape.',
    premise: 'Move, rotate, add and explode geometric forms to feel balance, tension and negative space.',
    signatureLabel: 'Assembled → Exploded',
    themeToken: 'var(--form)',
    themeHex: '#c5b0f4',
  },
  {
    route: 'colour',
    number: '03',
    label: 'Colour',
    eyebrow: '03 / COLOUR',
    title: 'Same design. Different feeling.',
    premise: 'Spin the harmony wheel, lock anchor swatches and watch temperature transform a composition.',
    signatureLabel: 'Live harmony wheel',
    themeToken: 'var(--colour)',
    themeHex: '#f3c9b6',
  },
  {
    route: 'grid',
    number: '04',
    label: 'Grid',
    eyebrow: '04 / GRID',
    title: 'Order beneath the surface.',
    premise: 'Reveal the hidden columns, gutters and baselines that pull scattered elements into Swiss clarity.',
    signatureLabel: 'Chaos → Order',
    themeToken: 'var(--grid)',
    themeHex: '#c8e6cd',
  },
];

export const LESSON_BY_ROUTE: Record<LessonRoute, LessonMeta> = {
  type: LESSONS[0],
  form: LESSONS[1],
  colour: LESSONS[2],
  grid: LESSONS[3],
};

export const HERO_PRESET_SLUGS = [
  'helvetica-study',
  'bauhaus-23',
  'afterglow',
  'swiss-order',
] as const;

export const TYPE_MORPH_BASELINE: Record<string, number> = {
  'helvetica-study': 0.52,
  loud: 0.8,
  editorial: 0.24,
  compression: 0.86,
};

export const PRESETS: Preset[] = (rawPresets as RawPreset[]).map((p, index) => {
  const total = p.layers.length;
  const layers: PosterLayer[] = p.layers.map((layer, idx) => ({
    ...layer,
    slot: (Math.max(0, Math.min(3, layer.slot)) as 0 | 1 | 2 | 3),
    angle: layer.angle ?? 0,
    opacity: 1,
    trackingEm: 0,
    lineHeight: 1.0,
    align: 'left',
    isCaption: idx >= total - 2,
    stableIndex: idx,
  }));

  return {
    index,
    name: p.name,
    slug: p.slug,
    route: p.route,
    url: p.url,
    palette: [p.palette[0], p.palette[1], p.palette[2], p.palette[3]],
    layers,
  };
});

export function getPresetBySlug(slug: string | null | undefined): Preset | undefined {
  if (!slug) return undefined;
  return PRESETS.find((p) => p.slug === slug);
}

export function getPresetsByRoute(route: LessonRoute): Preset[] {
  return PRESETS.filter((p) => p.route === route);
}

export function resolvePresetForRoute(route: LessonRoute, slug: string | null | undefined): Preset {
  const match = getPresetBySlug(slug);
  if (match && match.route === route) {
    return match;
  }
  return getPresetsByRoute(route)[0];
}

export function isRepeatedTypePreset(slug: string): boolean {
  return slug === 'loud' || slug === 'compression';
}

export function getPrimaryHeadlineText(preset: Preset): string {
  const textLayers = preset.layers.filter((l) => l.kind === 'text' && !l.isCaption);
  if (textLayers.length === 0) return preset.name;
  if (isRepeatedTypePreset(preset.slug)) {
    return textLayers[0].text ?? preset.name;
  }
  if (preset.slug === 'editorial') {
    return textLayers.map((l) => l.text ?? '').join('\n');
  }
  // Helvetica Study: edit the main display specimen ("Aa") or multi-line ("Aa\nGrotesk")
  return textLayers[0].text ?? 'Aa';
}

export function createInitialTypeState(preset: Preset): TypeControlState {
  const textLayers = preset.layers.filter((l) => l.kind === 'text' && !l.isCaption);
  const first = textLayers[0];
  const family = resolveFontId(first?.family);
  const baseWeight = clampFontWeight(family, first?.weight ?? 800);
  const baseSize = first?.size ?? 140;
  const morph0 = TYPE_MORPH_BASELINE[preset.slug] ?? 0.5;
  const lineHeight =
    preset.slug === 'compression' ? 0.66 : preset.slug === 'loud' ? 0.91 : preset.slug === 'editorial' ? 0.96 : 1.0;

  return {
    morph: morph0,
    headline: getPrimaryHeadlineText(preset),
    family,
    weight: baseWeight,
    size: baseSize,
    trackingEm: 0,
    lineHeight,
    rotation: 0,
    align: 'left',
    inkColor: preset.palette[1],
    paperColor: preset.palette[0],
    customEdited: false,
  };
}

export function createInitialDocument(preset: Preset): PosterDocument {
  const clonedLayers: PosterLayer[] = preset.layers.map((l) => ({ ...l }));
  const accentHsl = hexToHsl(preset.palette[1]);

  return {
    slug: preset.slug,
    route: preset.route,
    palette: [...preset.palette] as [string, string, string, string],
    layers: clonedLayers,
    type: createInitialTypeState(preset),
    form: {
      explode: 0,
      selectedId: null,
      showGuides: true,
      snapEnabled: true,
      nextStableIndex: clonedLayers.length,
    },
    colour: {
      hasEdited: false,
      mode: 'triadic',
      hue: accentHsl.h,
      saturation: Math.max(40, Math.min(95, accentHsl.s || 78)),
      lightness: Math.max(25, Math.min(72, accentHsl.l || 53)),
      locks: [false, false, false, false],
      grayscale: false,
      selectedSlot: 1,
    },
    grid: getDefaultGridState(preset.slug),
  };
}

export function getPaperColor(doc: PosterDocument): string {
  if (doc.route === 'type') {
    return doc.type.paperColor || doc.palette[0];
  }
  return doc.palette[0];
}

function resolveLayerColor(
  layer: PosterLayer,
  doc: PosterDocument,
  paperHex: string
): string {
  if (layer.isCaption) {
    const preferred =
      doc.route === 'type' ? doc.type.inkColor : doc.palette[layer.slot] ?? doc.palette[1];
    if (doc.route === 'colour' || doc.route === 'type') {
      return getContrastingCaptionInk(paperHex, preferred, doc.palette);
    }
    return preferred;
  }
  if (layer.fill) return layer.fill;
  if (doc.route === 'type' && layer.slot === 1) {
    return doc.type.inkColor;
  }
  return doc.palette[layer.slot] ?? doc.palette[1];
}

/**
 * Pure single-source-of-truth layer resolver shared by inline SVG previews,
 * Fabric.js live canvas, PNG 1800x2400 export, and SVG 600x800 export.
 */
export function computeRenderedLayers(doc: PosterDocument): ResolvedLayer[] {
  const paperHex = getPaperColor(doc);

  // 1. TYPE LESSON
  if (doc.route === 'type') {
    const morph0 = TYPE_MORPH_BASELINE[doc.slug] ?? 0.5;
    const delta = morphRelative(doc.type.morph, morph0);
    const displayTextLayers = doc.layers.filter((l) => l.kind === 'text' && !l.isCaption);
    const isRepeated = isRepeatedTypePreset(doc.slug);
    const isEditorial = doc.slug === 'editorial';
    const fontMeta = POSTER_FONTS[doc.type.family];

    // Compute group center for multi-line / repeated word transforms
    let groupCy = 400;
    if (displayTextLayers.length > 0) {
      const ys = displayTextLayers.map((l) => l.y);
      groupCy = (Math.min(...ys) + Math.max(...ys)) / 2;
    }

    const editorialLines = isEditorial
      ? doc.type.headline.split(/\r?\n/).filter((_, i) => i < 3)
      : [];

    const firstDisplay = displayTextLayers[0];
    const baseFirstSize = firstDisplay?.size ?? 140;
    const sizeScaleFromUser = doc.type.size / baseFirstSize;
    const baseLineHeight =
      doc.slug === 'compression' ? 0.66 : doc.slug === 'loud' ? 0.91 : doc.slug === 'editorial' ? 0.96 : 1.0;
    const userLineHeightRatio = doc.type.lineHeight / baseLineHeight;
    const totalLineSpacingFactor = delta.lineHeightRatio * userLineHeightRatio;

    let displayIdx = 0;

    return doc.layers.map((layer) => {
      const resolvedFill = resolveLayerColor(layer, doc, paperHex);
      if (layer.isCaption) {
        return {
          ...layer,
          resolvedFill,
          resolvedOpacity: layer.opacity ?? 1,
          resolvedAngle: layer.angle ?? 0,
          resolvedTrackingEm: 0.04,
          resolvedScale: 1,
        };
      }

      if (layer.kind !== 'text') {
        // Keep geometric accents (rule / editorial circle) cleanly in place, subtle vertical breathing with morph
        const subtleDy = doc.slug === 'helvetica-study' ? delta.dyDelta * 0.25 : 0;
        return {
          ...layer,
          y: layer.y + subtleDy,
          resolvedFill,
          resolvedOpacity: layer.opacity ?? 1,
          resolvedAngle: layer.angle ?? 0,
          resolvedTrackingEm: 0,
          resolvedScale: 1,
        };
      }

      const idx = displayIdx++;
      const isSecondarySubline = doc.slug === 'helvetica-study' && idx > 0;

      // Determine text content
      let textValue = layer.text ?? '';
      if (isRepeated) {
        textValue = doc.type.headline.trim() || layer.text || 'LOUD';
      } else if (isEditorial) {
        textValue = editorialLines[idx] ?? '';
      } else if (idx === 0) {
        textValue = doc.type.headline || layer.text || 'Aa';
      }

      // Family & weight
      const activeFamily = isSecondarySubline
        ? layer.family ?? fontMeta.cssFamily
        : fontMeta.cssFamily;
      const activeFontId = resolveFontId(activeFamily);
      const rawWeight = isSecondarySubline
        ? (layer.weight ?? 700) + delta.weightDelta * 0.45
        : doc.type.weight + (doc.type.customEdited ? 0 : delta.weightDelta);
      const resolvedWeight = clampFontWeight(activeFontId, rawWeight);

      // Size & tracking
      const combinedScale = isSecondarySubline
        ? 1 + (delta.scaleRatio - 1) * 0.45
        : delta.scaleRatio * sizeScaleFromUser;
      let resolvedSize = Math.max(12, Math.round((layer.size ?? 100) * combinedScale));
      const resolvedTrackingEm = isSecondarySubline
        ? delta.trackingDelta * 0.35
        : doc.type.trackingEm + (doc.type.customEdited ? 0 : delta.trackingDelta);

      // Measure loaded font and auto-fit long headline edits cleanly within paper bounds
      const maxLineWidth = PAPER_W - 56;
      if (textValue.length > 0 && !isSecondarySubline) {
        const measured = measureTextWidth(
          textValue,
          activeFamily,
          resolvedWeight,
          resolvedSize,
          resolvedTrackingEm
        );
        if (measured > maxLineWidth) {
          const fitRatio = maxLineWidth / measured;
          resolvedSize = Math.max(18, Math.floor(resolvedSize * fitRatio));
        }
      }

      // Position & alignment
      let x = layer.x;
      let y = layer.y;
      const align = isSecondarySubline ? 'left' : doc.type.align;

      if (!isSecondarySubline) {
        if (align === 'center') x = PAPER_W / 2;
        else if (align === 'right') x = PAPER_W - 36;
        else x = layer.x;
      }

      if (isRepeated || isEditorial) {
        // Transform vertically about the group center so Compression's intentional overlap scales smoothly
        y = groupCy + (layer.y - groupCy) * totalLineSpacingFactor + delta.dyDelta;
      } else if (!isSecondarySubline) {
        y = layer.y + delta.dyDelta;
      } else {
        y = layer.y + delta.dyDelta * 0.4;
      }

      const resolvedAngle = isSecondarySubline
        ? 0
        : doc.type.rotation + (doc.type.customEdited ? 0 : delta.angleDelta);

      return {
        ...layer,
        x,
        y,
        text: textValue,
        size: resolvedSize,
        family: activeFamily,
        weight: resolvedWeight,
        align,
        resolvedFill,
        resolvedOpacity: layer.opacity ?? 1,
        resolvedAngle,
        resolvedTrackingEm,
        resolvedScale: 1,
      };
    });
  }

  // 2. FORM LESSON
  if (doc.route === 'form') {
    return doc.layers.map((layer) => {
      const resolvedFill = resolveLayerColor(layer, doc, paperHex);
      if (layer.isCaption) {
        return {
          ...layer,
          resolvedFill,
          resolvedOpacity: layer.opacity ?? 1,
          resolvedAngle: layer.angle ?? 0,
          resolvedTrackingEm: 0.04,
          resolvedScale: 1,
        };
      }
      const posed =
        doc.form.explode === 0
          ? { x: layer.x, y: layer.y, angle: layer.angle ?? 0 }
          : explode(
              { x: layer.x, y: layer.y, angle: layer.angle ?? 0 },
              layer.stableIndex,
              doc.form.explode
            );
      return {
        ...layer,
        x: posed.x,
        y: posed.y,
        resolvedFill,
        resolvedOpacity: layer.opacity ?? 1,
        resolvedAngle: posed.angle,
        resolvedTrackingEm: layer.trackingEm ?? 0,
        resolvedScale: 1,
      };
    });
  }

  // 3. GRID LESSON
  if (doc.route === 'grid') {
    const alignedLayers = computeGridAlignedLayers(doc.slug, doc.layers, doc.grid);
    return alignedLayers.map((layer) => {
      const resolvedFill = resolveLayerColor(layer, doc, paperHex);
      if (layer.isCaption) {
        return {
          ...layer,
          resolvedFill,
          resolvedOpacity: layer.opacity ?? 1,
          resolvedAngle: layer.angle ?? 0,
          resolvedTrackingEm: 0.04,
          resolvedScale: 1,
        };
      }
      const posed =
        doc.grid.order === 1
          ? { x: layer.alignedX, y: layer.alignedY, angle: layer.alignedAngle }
          : order(
              { x: layer.alignedX, y: layer.alignedY, angle: layer.alignedAngle },
              layer.stableIndex,
              doc.grid.order
            );
      return {
        ...layer,
        x: posed.x,
        y: posed.y,
        resolvedFill,
        resolvedOpacity: layer.opacity ?? 1,
        resolvedAngle: posed.angle,
        resolvedTrackingEm: layer.trackingEm ?? 0,
        resolvedScale: 1,
      };
    });
  }

  // 4. COLOUR LESSON (geometry fixed, dynamic contrast-safe captions)
  return doc.layers.map((layer) => ({
    ...layer,
    resolvedFill: resolveLayerColor(layer, doc, paperHex),
    resolvedOpacity: layer.opacity ?? 1,
    resolvedAngle: layer.angle ?? 0,
    resolvedTrackingEm: layer.isCaption ? 0.04 : layer.trackingEm ?? 0,
    resolvedScale: 1,
  }));
}
