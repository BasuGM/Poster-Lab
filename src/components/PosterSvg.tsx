'use client';

import React, { useId, useMemo } from 'react';
import { POSTER_FONTS, resolveFontId } from '@/lib/fonts';
import {
  computeRenderedLayers,
  createInitialDocument,
  getPaperColor,
} from '@/lib/presets';
import type { PosterDocument, Preset, ResolvedLayer } from '@/lib/types';

interface PosterSvgProps {
  preset?: Preset;
  doc?: PosterDocument;
  className?: string;
  ariaLabel?: string;
  decorative?: boolean;
}

function renderLayerNode(layer: ResolvedLayer): React.ReactNode {
  const opacity = layer.resolvedOpacity < 0.999 ? layer.resolvedOpacity : undefined;

  if (layer.kind === 'rect') {
    const w = layer.w ?? 100;
    const h = layer.h ?? 100;
    return (
      <rect
        key={layer.id}
        transform={`translate(${layer.x} ${layer.y}) rotate(${layer.resolvedAngle})`}
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        fill={layer.resolvedFill}
        opacity={opacity}
      />
    );
  }

  if (layer.kind === 'circle') {
    return (
      <circle
        key={layer.id}
        cx={layer.x}
        cy={layer.y}
        r={layer.radius ?? 50}
        fill={layer.resolvedFill}
        opacity={opacity}
      />
    );
  }

  if (layer.kind === 'triangle') {
    const w = layer.w ?? 120;
    const h = layer.h ?? 104;
    const hw = w / 2;
    const hh = h / 2;
    return (
      <polygon
        key={layer.id}
        transform={`translate(${layer.x} ${layer.y}) rotate(${layer.resolvedAngle})`}
        points={`0,${-hh} ${hw},${hh} ${-hw},${hh}`}
        fill={layer.resolvedFill}
        opacity={opacity}
      />
    );
  }

  const text = layer.text ?? '';
  if (!text) return null;
  const fontId = resolveFontId(layer.family);
  const anchor =
    layer.align === 'center' ? 'middle' : layer.align === 'right' ? 'end' : 'start';
  const transform =
    Math.abs(layer.resolvedAngle) > 0.01
      ? `rotate(${layer.resolvedAngle} ${layer.x} ${layer.y})`
      : undefined;

  return (
    <text
      key={layer.id}
      x={layer.x}
      y={layer.y}
      fontFamily={POSTER_FONTS[fontId].cssFamily}
      fontSize={layer.size ?? 48}
      fontWeight={Math.round(layer.weight ?? 700)}
      textAnchor={anchor}
      letterSpacing={
        Math.abs(layer.resolvedTrackingEm) > 0.0005
          ? `${layer.resolvedTrackingEm}em`
          : undefined
      }
      fill={layer.resolvedFill}
      transform={transform}
      opacity={opacity}
    >
      {text}
    </text>
  );
}

export const PosterSvg = React.memo(function PosterSvg({
  preset,
  doc,
  className,
  ariaLabel,
  decorative = false,
}: PosterSvgProps) {
  const reactId = useId();
  const clipId = `paper-${reactId.replace(/:/g, '')}`;

  const resolvedDoc = useMemo(() => {
    if (doc) return doc;
    if (preset) return createInitialDocument(preset);
    return null;
  }, [doc, preset]);

  const { paperHex, artwork, captions } = useMemo(() => {
    if (!resolvedDoc) return { paperHex: '#ffffff', artwork: [], captions: [] };
    const all = computeRenderedLayers(resolvedDoc);
    return {
      paperHex: getPaperColor(resolvedDoc),
      artwork: all.filter((l) => !l.isCaption),
      captions: all.filter((l) => l.isCaption),
    };
  }, [resolvedDoc]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 600 800"
      className={className}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : ariaLabel ?? preset?.name ?? resolvedDoc?.slug}
    >
      <defs>
        <clipPath id={clipId}>
          <rect width="600" height="800" />
        </clipPath>
      </defs>
      <rect width="600" height="800" fill={paperHex} />
      <g clipPath={`url(#${clipId})`}>{artwork.map(renderLayerNode)}</g>
      {captions.map(renderLayerNode)}
    </svg>
  );
});
