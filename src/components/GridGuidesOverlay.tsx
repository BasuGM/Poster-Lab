'use client';

import React from 'react';
import { PAPER_H, PAPER_W } from '@/lib/gridSpans';
import { safeTracks } from '@/lib/interactions';
import type { PosterDocument } from '@/lib/types';

interface GridGuidesOverlayProps {
  doc: PosterDocument;
  viewport: { scale: number; offsetX: number; offsetY: number; width: number; height: number };
}

export function GridGuidesOverlay({ doc, viewport }: GridGuidesOverlayProps) {
  if (!doc.grid.showGuides) return null;

  const { scale, offsetX, offsetY, width, height } = viewport;
  const colAxis = safeTracks(PAPER_W, doc.grid.columns, doc.grid.margin, doc.grid.gutter, 16);
  const rowAxis = safeTracks(
    PAPER_H - 96,
    doc.grid.rows,
    Math.max(24, colAxis.margin),
    colAxis.gap,
    16
  );

  const px = (v: number) => offsetX + v * scale;
  const py = (v: number) => offsetY + v * scale;
  const baselineStep = Math.max(8, doc.grid.baseline);
  const baselines: number[] = [];
  for (let y = 64; y <= PAPER_H - 56; y += baselineStep) {
    baselines.push(y);
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      data-grid-guides="true"
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 6,
      }}
    >
      {/* Column bands */}
      {colAxis.tracks.map((track, idx) => (
        <rect
          key={`col-${idx}`}
          x={px(track.start)}
          y={py(0)}
          width={track.width * scale}
          height={PAPER_H * scale}
          fill="#ff3d8b"
          fillOpacity="0.09"
          stroke="#ff3d8b"
          strokeOpacity="0.52"
          strokeWidth="1"
        />
      ))}

      {/* Row tracks */}
      {rowAxis.tracks.map((track, idx) => (
        <rect
          key={`row-${idx}`}
          x={px(colAxis.margin)}
          y={py(track.start + 48)}
          width={(PAPER_W - colAxis.margin * 2) * scale}
          height={track.width * scale}
          fill="none"
          stroke="#0094ff"
          strokeOpacity="0.38"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
      ))}

      {/* Baseline grid */}
      {baselines.map((bY) => (
        <line
          key={`base-${bY}`}
          x1={px(colAxis.margin)}
          y1={py(bY)}
          x2={px(PAPER_W - colAxis.margin)}
          y2={py(bY)}
          stroke="#000000"
          strokeOpacity="0.12"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}
