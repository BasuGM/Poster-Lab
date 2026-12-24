import { buildEmbeddedFontStyleCss, POSTER_FONTS, resolveFontId } from './fonts';
import { computeRenderedLayers, getPaperColor, getPresetBySlug } from './presets';
import type { PosterDocument, PosterFontId, ResolvedLayer } from './types';

export function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function trianglePoints(w: number, h: number): string {
  const hw = w / 2;
  const hh = h / 2;
  return `0,${-hh} ${hw},${hh} ${-hw},${hh}`;
}

export function renderLayerToSvgMarkup(layer: ResolvedLayer): string {
  const fill = escapeXml(layer.resolvedFill);
  const opacityAttr =
    layer.resolvedOpacity < 0.999 ? ` opacity="${layer.resolvedOpacity.toFixed(3)}"` : '';

  if (layer.kind === 'rect') {
    const w = layer.w ?? 100;
    const h = layer.h ?? 100;
    const angle = Number(layer.resolvedAngle.toFixed(2));
    return `<rect transform="translate(${layer.x.toFixed(2)} ${layer.y.toFixed(2)}) rotate(${angle})" x="${(-w / 2).toFixed(2)}" y="${(-h / 2).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="${fill}"${opacityAttr}/>`;
  }

  if (layer.kind === 'circle') {
    const r = layer.radius ?? 50;
    return `<circle cx="${layer.x.toFixed(2)}" cy="${layer.y.toFixed(2)}" r="${r.toFixed(2)}" fill="${fill}"${opacityAttr}/>`;
  }

  if (layer.kind === 'triangle') {
    const w = layer.w ?? 120;
    const h = layer.h ?? 104;
    const angle = Number(layer.resolvedAngle.toFixed(2));
    return `<polygon transform="translate(${layer.x.toFixed(2)} ${layer.y.toFixed(2)}) rotate(${angle})" points="${trianglePoints(w, h)}" fill="${fill}"${opacityAttr}/>`;
  }

  // Text layer
  const text = layer.text ?? '';
  if (!text) return '';
  const fontId = resolveFontId(layer.family);
  const fontFamily = POSTER_FONTS[fontId].cssFamily;
  const size = layer.size ?? 48;
  const weight = Math.round(layer.weight ?? 700);
  const anchor =
    layer.align === 'center' ? 'middle' : layer.align === 'right' ? 'end' : 'start';
  const trackingAttr =
    Math.abs(layer.resolvedTrackingEm) > 0.0005
      ? ` letter-spacing="${layer.resolvedTrackingEm.toFixed(4)}em"`
      : '';
  const rotateAttr =
    Math.abs(layer.resolvedAngle) > 0.01
      ? ` transform="rotate(${layer.resolvedAngle.toFixed(2)} ${layer.x.toFixed(2)} ${layer.y.toFixed(2)})"`
      : '';

  return `<text x="${layer.x.toFixed(2)}" y="${layer.y.toFixed(2)}" font-family="${escapeXml(fontFamily)}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}"${trackingAttr}${rotateAttr}${opacityAttr}>${escapeXml(text)}</text>`;
}

export async function renderStandaloneSvg(
  doc: PosterDocument,
  options: { embedFonts?: boolean; clipId?: string } = {}
): Promise<string> {
  const { embedFonts = true, clipId = 'posterlab-paper-clip' } = options;
  const layers = computeRenderedLayers(doc);
  const paperHex = getPaperColor(doc);
  const preset = getPresetBySlug(doc.slug);
  const title = escapeXml(preset?.name ?? doc.slug);

  let styleBlock = '';
  if (embedFonts) {
    const usedFonts: PosterFontId[] = [];
    for (const l of layers) {
      if (l.kind === 'text' && l.text) {
        usedFonts.push(resolveFontId(l.family));
      }
    }
    const css = await buildEmbeddedFontStyleCss(usedFonts);
    if (css) {
      styleBlock = `<style>${css}</style>`;
    }
  }

  const artworkLayers = layers.filter((l) => !l.isCaption);
  const captionLayers = layers.filter((l) => l.isCaption);

  const artworkMarkup = artworkLayers.map(renderLayerToSvgMarkup).filter(Boolean).join('\n  ');
  const captionMarkup = captionLayers.map(renderLayerToSvgMarkup).filter(Boolean).join('\n  ');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">`,
    `  <title>${title}</title>`,
    `  <defs>${styleBlock}<clipPath id="${escapeXml(clipId)}"><rect width="600" height="800"/></clipPath></defs>`,
    `  <rect width="600" height="800" fill="${escapeXml(paperHex)}"/>`,
    `  <g clip-path="url(#${escapeXml(clipId)})">`,
    `  ${artworkMarkup}`,
    `  </g>`,
    `  ${captionMarkup}`,
    `</svg>`,
  ].join('\n');
}
