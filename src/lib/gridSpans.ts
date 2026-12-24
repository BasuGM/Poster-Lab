import { safeTracks } from './interactions';
import type { GridControlState, PosterLayer } from './types';

export interface LayerGridSpan {
  /** Normalized 0..1 column start fraction or explicit column index when columns match default */
  colStartFrac: number;
  colSpanFrac: number;
  rowStartFrac: number;
  rowSpanFrac: number;
  /** Optional vertical anchor inside the row span for text baseline placement (0..1) */
  baselineAnchor?: number;
  /** Keep shape proportions (e.g. circle radius) scaled to min(spanW, spanH) */
  preserveAspect?: boolean;
}

export interface PresetGridSpec {
  defaults: Omit<GridControlState, 'order' | 'showGuides' | 'hasEditedGrid'>;
  spans: Record<string, LayerGridSpan>;
}

/**
 * Explicit column/row span anchors defined per /grid preset before implementing reflow.
 * Uses fractional spans mapped cleanly onto dynamic tracks(cols/rows) so changing column
 * count, row count, margin, gutter, baseline, or alignment produces coherent Swiss reflow.
 */
export const GRID_PRESET_SPECS: Record<string, PresetGridSpec> = {
  'swiss-order': {
    defaults: { columns: 6, rows: 8, margin: 36, gutter: 16, baseline: 12, align: 'left' },
    spans: {
      'swiss-order-0': { colStartFrac: 0, colSpanFrac: 0.68, rowStartFrac: 0.08, rowSpanFrac: 0.14, baselineAnchor: 0.85 },
      'swiss-order-1': { colStartFrac: 0, colSpanFrac: 0.68, rowStartFrac: 0.21, rowSpanFrac: 0.14, baselineAnchor: 0.85 },
      'swiss-order-2': { colStartFrac: 0.36, colSpanFrac: 0.64, rowStartFrac: 0.34, rowSpanFrac: 0.46, preserveAspect: true },
      'swiss-order-3': { colStartFrac: 0, colSpanFrac: 1, rowStartFrac: 0.84, rowSpanFrac: 0.04 },
    },
  },
  modular: {
    defaults: { columns: 3, rows: 4, margin: 36, gutter: 14, baseline: 12, align: 'left' },
    spans: {
      'modular-0': { colStartFrac: 0 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.11, rowSpanFrac: 0.23 },
      'modular-1': { colStartFrac: 1 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.11, rowSpanFrac: 0.23 },
      'modular-2': { colStartFrac: 2 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.11, rowSpanFrac: 0.23 },
      'modular-3': { colStartFrac: 0 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.36, rowSpanFrac: 0.23 },
      'modular-4': { colStartFrac: 1 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.36, rowSpanFrac: 0.23 },
      'modular-5': { colStartFrac: 2 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.36, rowSpanFrac: 0.23 },
      'modular-6': { colStartFrac: 0 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.61, rowSpanFrac: 0.23 },
      'modular-7': { colStartFrac: 1 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.61, rowSpanFrac: 0.23 },
      'modular-8': { colStartFrac: 2 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.61, rowSpanFrac: 0.23 },
      'modular-9': { colStartFrac: 0 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.11, rowSpanFrac: 0.23, baselineAnchor: 0.78 },
      'modular-10': { colStartFrac: 1 / 3, colSpanFrac: 1 / 3, rowStartFrac: 0.36, rowSpanFrac: 0.23, baselineAnchor: 0.78 },
    },
  },
  offset: {
    defaults: { columns: 6, rows: 8, margin: 36, gutter: 16, baseline: 12, align: 'left' },
    spans: {
      'offset-0': { colStartFrac: 0, colSpanFrac: 0.58, rowStartFrac: 0.1, rowSpanFrac: 0.32 },
      'offset-1': { colStartFrac: 0.42, colSpanFrac: 0.58, rowStartFrac: 0.44, rowSpanFrac: 0.34 },
      'offset-2': { colStartFrac: 0.02, colSpanFrac: 0.56, rowStartFrac: 0.34, rowSpanFrac: 0.16, baselineAnchor: 0.9 },
      'offset-3': { colStartFrac: 0.34, colSpanFrac: 0.62, rowStartFrac: 0.68, rowSpanFrac: 0.16, baselineAnchor: 0.9 },
    },
  },
  exhibition: {
    defaults: { columns: 7, rows: 8, margin: 36, gutter: 14, baseline: 12, align: 'left' },
    spans: {
      'exhibition-0': { colStartFrac: 0, colSpanFrac: 0.95, rowStartFrac: 0.08, rowSpanFrac: 0.16, baselineAnchor: 0.85 },
      'exhibition-1': { colStartFrac: 0 / 7, colSpanFrac: 1 / 7, rowStartFrac: 0.28, rowSpanFrac: 0.49 },
      'exhibition-2': { colStartFrac: 1 / 7, colSpanFrac: 1 / 7, rowStartFrac: 0.28, rowSpanFrac: 0.49 },
      'exhibition-3': { colStartFrac: 2 / 7, colSpanFrac: 1 / 7, rowStartFrac: 0.28, rowSpanFrac: 0.49 },
      'exhibition-4': { colStartFrac: 3 / 7, colSpanFrac: 1 / 7, rowStartFrac: 0.28, rowSpanFrac: 0.49 },
      'exhibition-5': { colStartFrac: 4 / 7, colSpanFrac: 1 / 7, rowStartFrac: 0.28, rowSpanFrac: 0.49 },
      'exhibition-6': { colStartFrac: 5 / 7, colSpanFrac: 1 / 7, rowStartFrac: 0.28, rowSpanFrac: 0.49 },
      'exhibition-7': { colStartFrac: 6 / 7, colSpanFrac: 1 / 7, rowStartFrac: 0.28, rowSpanFrac: 0.49 },
      'exhibition-8': { colStartFrac: 0.56, colSpanFrac: 0.44, rowStartFrac: 0.78, rowSpanFrac: 0.12, baselineAnchor: 0.86 },
    },
  },
};

export const PAPER_W = 600;
export const PAPER_H = 800;

export function getDefaultGridState(slug: string): GridControlState {
  const spec = GRID_PRESET_SPECS[slug];
  if (spec) {
    return {
      order: 1,
      ...spec.defaults,
      showGuides: false,
      hasEditedGrid: false,
    };
  }
  return {
    order: 1,
    columns: 6,
    rows: 8,
    margin: 36,
    gutter: 16,
    baseline: 12,
    align: 'left',
    showGuides: false,
    hasEditedGrid: false,
  };
}

export function snapToBaseline(y: number, baseline: number): number {
  const step = Math.max(4, Math.round(baseline));
  return Math.round(y / step) * step;
}

function spanToRange(
  tracks: { start: number; width: number }[],
  startFrac: number,
  spanFrac: number
): { start: number; size: number } {
  const n = tracks.length;
  const startIdx = Math.max(0, Math.min(n - 1, Math.floor(startFrac * n + 0.001)));
  const spanCount = Math.max(1, Math.min(n - startIdx, Math.round(spanFrac * n)));
  const endIdx = Math.min(n - 1, startIdx + spanCount - 1);
  const start = tracks[startIdx].start;
  const end = tracks[endIdx].start + tracks[endIdx].width;
  return { start, size: Math.max(12, end - start) };
}

export interface GridReflowedLayer extends PosterLayer {
  alignedX: number;
  alignedY: number;
  alignedAngle: number;
}

/**
 * Computes aligned grid targets for a poster's layers.
 * When `grid.hasEditedGrid` is false, preserves the exact authored preset coordinates so
 * Order = 1 matches the original artwork pixel-for-pixel.
 */
export function computeGridAlignedLayers(
  slug: string,
  layers: PosterLayer[],
  grid: GridControlState
): GridReflowedLayer[] {
  const spec = GRID_PRESET_SPECS[slug];
  const colAxis = safeTracks(PAPER_W, grid.columns, grid.margin, grid.gutter, 16);
  const rowAxis = safeTracks(PAPER_H - 96, grid.rows, Math.max(24, grid.margin), grid.gutter, 16);
  const topOffset = 48; // keep captions at top/bottom clear

  return layers.map((layer) => {
    if (layer.isCaption || !grid.hasEditedGrid || !spec) {
      return {
        ...layer,
        alignedX: layer.x,
        alignedY: layer.y,
        alignedAngle: layer.angle ?? 0,
      };
    }

    const span = spec.spans[layer.id];
    if (!span) {
      return {
        ...layer,
        alignedX: layer.x,
        alignedY: layer.y,
        alignedAngle: layer.angle ?? 0,
      };
    }

    const colRange = spanToRange(colAxis.tracks, span.colStartFrac, span.colSpanFrac);
    const rowRangeRaw = spanToRange(rowAxis.tracks, span.rowStartFrac, span.rowSpanFrac);
    const rowRange = { start: rowRangeRaw.start + topOffset, size: rowRangeRaw.size };

    if (layer.kind === 'text') {
      const rawBaselineY = rowRange.start + rowRange.size * (span.baselineAnchor ?? 0.85);
      const snappedY = snapToBaseline(rawBaselineY, grid.baseline);

      let alignedX = colRange.start;
      if (grid.align === 'center') {
        alignedX = colRange.start + colRange.size / 2;
      } else if (grid.align === 'right') {
        alignedX = colRange.start + colRange.size;
      }

      return {
        ...layer,
        align: grid.align,
        alignedX,
        alignedY: Math.max(88, Math.min(PAPER_H - 68, snappedY)),
        alignedAngle: layer.angle ?? 0,
      };
    }

    if (layer.kind === 'circle') {
      const r = span.preserveAspect
        ? Math.min(colRange.size, rowRange.size) * 0.48
        : layer.radius ?? 80;
      return {
        ...layer,
        radius: Math.max(16, Math.round(r)),
        alignedX: colRange.start + colRange.size / 2,
        alignedY: rowRange.start + rowRange.size / 2,
        alignedAngle: layer.angle ?? 0,
      };
    }

    // Rect or triangle
    const isThinRule = (layer.h ?? 0) <= 14;
    const isExhibitionBar = slug === 'exhibition' && layer.kind === 'rect';
    let targetW = colRange.size;
    let targetH = isThinRule ? (layer.h ?? 6) : rowRange.size;

    if (isExhibitionBar && layer.h) {
      // Preserve Exhibition's signature sinusoidal bar height rhythm while scaling to grid track width
      const heightRatio = layer.h / 392;
      targetH = Math.max(40, Math.round(rowRange.size * heightRatio));
      targetW = Math.max(12, Math.round(colRange.size));
    }

    return {
      ...layer,
      w: Math.round(targetW),
      h: Math.round(targetH),
      alignedX: colRange.start + colRange.size / 2,
      alignedY: rowRange.start + rowRange.size / 2,
      alignedAngle: layer.angle ?? 0,
    };
  });
}
