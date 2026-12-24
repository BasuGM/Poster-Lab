'use client';

import React, { useRef } from 'react';
import { HARMONY_OFFSETS, hslToHex } from '@/lib/interactions';
import type { HarmonyMode } from '@/lib/types';

interface HarmonyWheelProps {
  hue: number;
  saturation: number;
  lightness: number;
  mode: HarmonyMode;
  onStartDrag: () => void;
  onChangeHue: (hue: number) => void;
  onEndDrag: () => void;
}

const CX = 106;
const CY = 106;
const RING_R = 82;

function hueToPoint(deg: number, radius = RING_R): { x: number; y: number } {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(rad),
    y: CY + radius * Math.sin(rad),
  };
}

export function HarmonyWheel({
  hue,
  saturation,
  lightness,
  mode,
  onStartDrag,
  onChangeHue,
  onEndDrag,
}: HarmonyWheelProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const offsets = HARMONY_OFFSETS[mode];
  const uniqueOffsets = offsets.map((d, i) => ({
    deg: ((hue + d) % 360 + 360) % 360,
    isPrimary: i === 0,
    color: hslToHex(hue + d, saturation, lightness),
  }));

  const updateHueFromClientPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angleRad = Math.atan2(clientY - cy, clientX - cx);
    const deg = ((angleRad * 180) / Math.PI + 90 + 360) % 360;
    onChangeHue(Math.round(deg));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    onStartDrag();
    updateHueFromClientPoint(e.clientX, e.clientY);

    const onMove = (ev: PointerEvent) => {
      updateHueFromClientPoint(ev.clientX, ev.clientY);
    };
    const onUp = () => {
      onEndDrag();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onStartDrag();
      onChangeHue((hue - (e.shiftKey ? 15 : 3) + 360) % 360);
      onEndDrag();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onStartDrag();
      onChangeHue((hue + (e.shiftKey ? 15 : 3)) % 360);
      onEndDrag();
    }
  };

  // Build 36 smooth hue segments around the wheel
  const segments = Array.from({ length: 36 }, (_, i) => {
    const startDeg = i * 10;
    const endDeg = (i + 1) * 10 + 1;
    const p1 = hueToPoint(startDeg, RING_R);
    const p2 = hueToPoint(endDeg, RING_R);
    return {
      key: i,
      d: `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${RING_R} ${RING_R} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
      stroke: hslToHex(startDeg + 5, 82, 54),
    };
  });

  const primaryPt = hueToPoint(hue, RING_R);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 212 212"
      className="harmony-wheel"
      role="slider"
      tabIndex={0}
      aria-label="Live harmony wheel hue angle"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(hue)}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
    >
      {/* Hue Ring */}
      {segments.map((seg) => (
        <path
          key={seg.key}
          d={seg.d}
          fill="none"
          stroke={seg.stroke}
          strokeWidth="22"
          strokeLinecap="butt"
        />
      ))}

      {/* Inner clean paper aperture */}
      <circle cx={CX} cy={CY} r={62} fill="#ffffff" stroke="#e6e6e6" strokeWidth="1" />

      {/* Harmony offset spokes */}
      {uniqueOffsets.map((pt, idx) => {
        const coords = hueToPoint(pt.deg, RING_R);
        return (
          <line
            key={`spoke-${idx}`}
            x1={CX}
            y1={CY}
            x2={coords.x}
            y2={coords.y}
            stroke="#000000"
            strokeOpacity={pt.isPrimary ? 0.85 : 0.32}
            strokeWidth={pt.isPrimary ? 2 : 1.2}
            strokeDasharray={pt.isPrimary ? undefined : '3 3'}
          />
        );
      })}

      {/* Clean center hub behind readout so spokes never intersect typography */}
      <circle cx={CX} cy={CY} r={34} fill="#ffffff" />

      {/* Center readout */}
      <text
        x={CX}
        y={CY - 4}
        textAnchor="middle"
        fontFamily="'Geist Mono', monospace"
        fontSize="18"
        fontWeight="600"
        fill="#000000"
      >
        {Math.round(hue)}°
      </text>
      <text
        x={CX}
        y={CY + 16}
        textAnchor="middle"
        fontFamily="'Geist Mono', monospace"
        fontSize="10"
        letterSpacing="0.06em"
        fill="#000000"
      >
        {mode.toUpperCase()}
      </text>

      {/* Secondary handles */}
      {uniqueOffsets.slice(1).map((pt, idx) => {
        const coords = hueToPoint(pt.deg, RING_R);
        return (
          <circle
            key={`sec-${idx}`}
            cx={coords.x}
            cy={coords.y}
            r={8}
            fill={pt.color}
            stroke="#000000"
            strokeWidth="2"
          />
        );
      })}

      {/* Primary draggable handle */}
      <circle
        cx={primaryPt.x}
        cy={primaryPt.y}
        r={12}
        fill={hslToHex(hue, saturation, lightness)}
        stroke="#000000"
        strokeWidth="3"
      />
      <circle cx={primaryPt.x} cy={primaryPt.y} r={4} fill="#ffffff" />
    </svg>
  );
}
