'use client';

import {
  Canvas,
  Circle,
  FabricObject,
  FabricText,
  Rect,
  StaticCanvas,
  Triangle,
} from 'fabric';
import { POSTER_FONTS, resolveFontId } from './fonts';
import { PAPER_H, PAPER_W } from './gridSpans';
import { computeRenderedLayers, getPaperColor } from './presets';
import type { PosterDocument, ResolvedLayer } from './types';

/**
 * Exact Fabric v7 baseline conversion:
 * In FabricText._renderTextCommon + _renderChars, line 0 alphabetic baseline is drawn at:
 *   objectTop + fontSize * _fontSizeMult * (1 - _fontSizeFraction)
 *   = objectTop + fontSize * 1.13 * (1 - 0.222)
 *   = objectTop + fontSize * 0.87914
 */
export const FABRIC_BASELINE_FACTOR = 1.13 * (1 - 0.222);

export function baselineYToFabricTop(baselineY: number, fontSize: number): number {
  return baselineY - fontSize * FABRIC_BASELINE_FACTOR;
}

export function fabricTopToBaselineY(top: number, fontSize: number): number {
  return top + fontSize * FABRIC_BASELINE_FACTOR;
}

export type PosterFabricObject = FabricObject & {
  data?: {
    layerId: string;
    isCaption: boolean;
    kind: ResolvedLayer['kind'];
    stableIndex: number;
  };
};

function createPaperClipPath(): Rect {
  return new Rect({
    left: 0,
    top: 0,
    width: PAPER_W,
    height: PAPER_H,
    originX: 'left',
    originY: 'top',
    absolutePositioned: true,
  });
}

export function createFabricObjectFromLayer(
  layer: ResolvedLayer,
  interactive: boolean
): PosterFabricObject | null {
  const commonControls = interactive
    ? {
        selectable: true,
        evented: true,
        hasControls: true,
        hasBorders: true,
        borderColor: '#000000',
        cornerColor: '#ffffff',
        cornerStrokeColor: '#000000',
        cornerStyle: 'circle' as const,
        cornerSize: 10,
        transparentCorners: false,
        borderScaleFactor: 1.5,
        padding: 4,
      }
    : {
        selectable: false,
        evented: false,
        hasControls: false,
        hasBorders: false,
      };

  let obj: PosterFabricObject | null = null;

  if (layer.kind === 'rect') {
    obj = new Rect({
      left: layer.x,
      top: layer.y,
      width: layer.w ?? 100,
      height: layer.h ?? 100,
      angle: layer.resolvedAngle,
      fill: layer.resolvedFill,
      opacity: layer.resolvedOpacity,
      originX: 'center',
      originY: 'center',
      strokeWidth: 0,
      ...commonControls,
    }) as PosterFabricObject;
  } else if (layer.kind === 'circle') {
    obj = new Circle({
      left: layer.x,
      top: layer.y,
      radius: layer.radius ?? 50,
      angle: layer.resolvedAngle,
      fill: layer.resolvedFill,
      opacity: layer.resolvedOpacity,
      originX: 'center',
      originY: 'center',
      strokeWidth: 0,
      ...commonControls,
    }) as PosterFabricObject;
  } else if (layer.kind === 'triangle') {
    obj = new Triangle({
      left: layer.x,
      top: layer.y,
      width: layer.w ?? 120,
      height: layer.h ?? 104,
      angle: layer.resolvedAngle,
      fill: layer.resolvedFill,
      opacity: layer.resolvedOpacity,
      originX: 'center',
      originY: 'center',
      strokeWidth: 0,
      ...commonControls,
    }) as PosterFabricObject;
  } else if (layer.kind === 'text') {
    const text = layer.text ?? '';
    if (!text) return null;
    const fontId = resolveFontId(layer.family);
    const fontSize = layer.size ?? 48;
    const originX =
      layer.align === 'center' ? 'center' : layer.align === 'right' ? 'right' : 'left';
    const top = baselineYToFabricTop(layer.y, fontSize);

    obj = new FabricText(text, {
      left: layer.x,
      top,
      fontSize,
      fontFamily: POSTER_FONTS[fontId].cssFamily,
      fontWeight: Math.round(layer.weight ?? 700),
      charSpacing: Math.round(layer.resolvedTrackingEm * 1000),
      textAlign: layer.align ?? 'left',
      angle: layer.resolvedAngle,
      fill: layer.resolvedFill,
      opacity: layer.resolvedOpacity,
      originX,
      originY: 'top',
      selectable: false,
      evented: interactive && !layer.isCaption,
      hasControls: false,
      hasBorders: false,
      hoverCursor: interactive && !layer.isCaption ? 'text' : 'default',
    }) as PosterFabricObject;
  }

  if (obj) {
    obj.data = {
      layerId: layer.id,
      isCaption: Boolean(layer.isCaption),
      kind: layer.kind,
      stableIndex: layer.stableIndex,
    };
  }
  return obj;
}

export function renderDocumentToFabricCanvas(
  canvas: Canvas | StaticCanvas,
  doc: PosterDocument,
  options: {
    interactive: boolean;
    selectedLayerId?: string | null;
    colourClickable?: boolean;
  }
): Map<string, PosterFabricObject> {
  const { interactive, selectedLayerId, colourClickable = false } = options;
  const paperHex = getPaperColor(doc);
  const layers = computeRenderedLayers(doc);

  canvas.clear();
  canvas.backgroundColor = '#f7f7f5';

  // Paper artboard background (600 x 800)
  const paperRect = new Rect({
    left: 0,
    top: 0,
    width: PAPER_W,
    height: PAPER_H,
    fill: paperHex,
    originX: 'left',
    originY: 'top',
    selectable: false,
    evented: false,
    hoverCursor: 'default',
  });
  canvas.add(paperRect);

  const objectMap = new Map<string, PosterFabricObject>();
  const artworkLayers = layers.filter((l) => !l.isCaption);
  const captionLayers = layers.filter((l) => l.isCaption);

  for (const layer of artworkLayers) {
    const canInteract = interactive && (doc.route === 'form' || doc.route === 'type');
    const obj = createFabricObjectFromLayer(layer, canInteract);
    if (!obj) continue;
    obj.clipPath = createPaperClipPath();
    if (colourClickable && doc.route === 'colour') {
      obj.evented = true;
      obj.hoverCursor = 'pointer';
    }
    canvas.add(obj);
    objectMap.set(layer.id, obj);
  }

  for (const caption of captionLayers) {
    const obj = createFabricObjectFromLayer(caption, false);
    if (!obj) continue;
    canvas.add(obj);
    objectMap.set(caption.id, obj);
  }

  if (interactive && selectedLayerId && 'setActiveObject' in canvas) {
    const target = objectMap.get(selectedLayerId);
    if (target && target.selectable) {
      canvas.setActiveObject(target);
    }
  }

  canvas.requestRenderAll();
  return objectMap;
}

/**
 * Isolated 1800 x 2400 PNG export using a temporary StaticCanvas (multiplier: 3).
 * Excludes selection controls, grid overlays, viewport transforms, and view-only grayscale.
 * Immediately disposes temporary Fabric resources.
 */
export async function exportPosterPngBlob(doc: PosterDocument): Promise<Blob> {
  const tempEl = document.createElement('canvas');
  tempEl.width = PAPER_W;
  tempEl.height = PAPER_H;

  const staticCanvas = new StaticCanvas(tempEl, {
    width: PAPER_W,
    height: PAPER_H,
    enableRetinaScaling: false,
    renderOnAddRemove: false,
  });

  try {
    renderDocumentToFabricCanvas(staticCanvas, doc, { interactive: false });
    staticCanvas.renderAll();

    const dataUrl = staticCanvas.toDataURL({
      format: 'png',
      multiplier: 3,
      left: 0,
      top: 0,
      width: PAPER_W,
      height: PAPER_H,
    });

    const response = await fetch(dataUrl);
    return await response.blob();
  } finally {
    await staticCanvas.dispose();
  }
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
