'use client';

import React from 'react';
import { PAPER_H, PAPER_W } from '@/lib/gridSpans';
import type { PosterDocument } from '@/lib/types';

interface FormGuidesOverlayProps {
  doc: PosterDocument;
  viewport: { scale: number; offsetX: number; offsetY: number; width: number; height: number };
}

export function FormGuidesOverlay({ doc, viewport }: FormGuidesOverlayProps) {
  if (!doc.form.showGuides) return null;

  const { scale, offsetX, offsetY, width, height } = viewport;
  const x = (v: number) => offsetX + v * scale;
  const y = (v: number) => offsetY + v * scale;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 5,
      }}
    >
      {/* Paper center crosshairs */}
      <line
        x1={x(PAPER_W / 2)}
        y1={y(0)}
        x2={x(PAPER_W / 2)}
        y2={y(PAPER_H)}
        stroke="#000000"
        strokeOpacity="0.22"
        strokeDasharray="4 4"
        strokeWidth="1"
      />
      <line
        x1={x(0)}
        y1={y(PAPER_H / 2)}
        x2={x(PAPER_W)}
        y2={y(PAPER_H / 2)}
        stroke="#000000"
        strokeOpacity="0.22"
        strokeDasharray="4 4"
        strokeWidth="1"
      />
      {/* Optical margin frame */}
      <rect
        x={x(36)}
        y={y(50)}
        width={(PAPER_W - 72) * scale}
        height={(PAPER_H - 100) * scale}
        fill="none"
        stroke="#000000"
        strokeOpacity="0.16"
        strokeDasharray="3 5"
        strokeWidth="1"
      />
    </svg>
  );
}
