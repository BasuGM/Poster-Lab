'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getPresetBySlug, HERO_PRESET_SLUGS } from '@/lib/presets';
import type { Preset } from '@/lib/types';
import { ArrowUpRightIcon, RotateIcon } from './Icons';
import { PosterSvg } from './PosterSvg';

interface PosterPose {
  slug: string;
  /** Fraction of stage width (0..1) for poster center */
  cx: number;
  /** Fraction of stage height (0..1) for poster center */
  cy: number;
  angle: number;
  z: number;
}

const DEFAULT_POSES: PosterPose[] = [
  { slug: 'helvetica-study', cx: 0.3, cy: 0.43, angle: -7, z: 4 },
  { slug: 'bauhaus-23', cx: 0.67, cy: 0.36, angle: 6, z: 2 },
  { slug: 'afterglow', cx: 0.36, cy: 0.65, angle: 4, z: 3 },
  { slug: 'swiss-order', cx: 0.69, cy: 0.64, angle: -5, z: 1 },
];

const SHUFFLE_ARRANGEMENTS: PosterPose[][] = [
  [
    { slug: 'helvetica-study', cx: 0.68, cy: 0.42, angle: 8, z: 2 },
    { slug: 'bauhaus-23', cx: 0.31, cy: 0.4, angle: -8, z: 4 },
    { slug: 'afterglow', cx: 0.63, cy: 0.66, angle: -4, z: 3 },
    { slug: 'swiss-order', cx: 0.34, cy: 0.65, angle: 6, z: 1 },
  ],
  [
    { slug: 'helvetica-study', cx: 0.27, cy: 0.56, angle: -11, z: 3 },
    { slug: 'bauhaus-23', cx: 0.5, cy: 0.36, angle: 3, z: 4 },
    { slug: 'afterglow', cx: 0.74, cy: 0.46, angle: 10, z: 2 },
    { slug: 'swiss-order', cx: 0.53, cy: 0.67, angle: -6, z: 1 },
  ],
  [
    { slug: 'helvetica-study', cx: 0.48, cy: 0.42, angle: -3, z: 4 },
    { slug: 'bauhaus-23', cx: 0.73, cy: 0.58, angle: 11, z: 3 },
    { slug: 'afterglow', cx: 0.26, cy: 0.44, angle: -9, z: 2 },
    { slug: 'swiss-order', cx: 0.42, cy: 0.68, angle: 7, z: 1 },
  ],
];

type MotionMode = 'idle' | 'settling' | 'shuffle' | 'reset' | 'drag';

export function HeroPlayground() {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 680, h: 580 });
  const [poses, setPoses] = useState<PosterPose[]>(() =>
    DEFAULT_POSES.map((p, idx) => ({
      ...p,
      cx: 0.5,
      cy: 0.52,
      angle: (idx - 1.5) * 3,
    }))
  );
  const [activeSlug, setActiveSlug] = useState<string>(HERO_PRESET_SLUGS[0]);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [motionMode, setMotionMode] = useState<MotionMode>('settling');
  const [draggingSlug, setDraggingSlug] = useState<string | null>(null);
  const shuffleIndexRef = useRef(0);
  const zCounterRef = useRef(10);

  const heroPresets = useMemo(() => {
    return HERO_PRESET_SLUGS.map((slug) => getPresetBySlug(slug)).filter(
      (p): p is Preset => Boolean(p)
    );
  }, []);

  // Measure stage responsively
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 600ms initial settle animation (skips immediately when reduced motion is active)
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const raf = window.requestAnimationFrame(() => {
      setMotionMode(reduced ? 'idle' : 'settling');
      setPoses(DEFAULT_POSES);
    });
    const timer = reduced
      ? undefined
      : window.setTimeout(() => setMotionMode('idle'), 640);
    return () => {
      window.cancelAnimationFrame(raf);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  const posterWidth = stageSize.w < 420 ? 152 : stageSize.w < 560 ? 196 : 240;
  const posterHeight = Math.round((posterWidth * 4) / 3);

  const clampCenter = useCallback(
    (pxX: number, pxY: number) => {
      // Keep at least a 64px corner reachable inside the stage
      const minX = 64 - posterWidth / 2;
      const maxX = stageSize.w - 64 + posterWidth / 2;
      const minY = 64 - posterHeight / 2;
      const maxY = stageSize.h - 64 + posterHeight / 2;
      return {
        cx: Math.max(minX, Math.min(maxX, pxX)) / Math.max(1, stageSize.w),
        cy: Math.max(minY, Math.min(maxY, pxY)) / Math.max(1, stageSize.h),
      };
    },
    [posterWidth, posterHeight, stageSize.w, stageSize.h]
  );

  const bringForward = useCallback((slug: string) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setActiveSlug(slug);
    setPoses((prev) => prev.map((p) => (p.slug === slug ? { ...p, z: nextZ } : p)));
  }, []);

  const handleShuffle = () => {
    setHintDismissed(true);
    const nextIdx = (shuffleIndexRef.current + 1) % SHUFFLE_ARRANGEMENTS.length;
    shuffleIndexRef.current = nextIdx;
    const template = SHUFFLE_ARRANGEMENTS[nextIdx];
    const jittered = template.map((p) => ({
      ...p,
      cx: Math.max(0.22, Math.min(0.78, p.cx + (Math.random() - 0.5) * 0.06)),
      cy: Math.max(0.32, Math.min(0.72, p.cy + (Math.random() - 0.5) * 0.06)),
      angle: Math.round(p.angle + (Math.random() - 0.5) * 8),
    }));
    const topItem = jittered.reduce((a, b) => (b.z > a.z ? b : a), jittered[0]);
    setActiveSlug(topItem.slug);
    setMotionMode('shuffle');
    setPoses(jittered);
  };

  const handleReset = () => {
    setMotionMode('reset');
    setPoses(DEFAULT_POSES);
    setActiveSlug(HERO_PRESET_SLUGS[0]);
  };

  const handleOpenSelected = () => {
    const preset = getPresetBySlug(activeSlug) ?? heroPresets[0];
    if (preset) router.push(preset.url);
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, slug: string) => {
    if ((e.target as HTMLElement).closest('[data-rotate-handle="true"]')) return;
    e.preventDefault();
    setHintDismissed(true);
    bringForward(slug);
    setMotionMode('drag');
    setDraggingSlug(slug);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startPose = poses.find((p) => p.slug === slug);
    if (!startPose) return;
    const startCenterX = startPose.cx * stageSize.w;
    const startCenterY = startPose.cy * stageSize.h;

    const targetEl = e.currentTarget;
    targetEl.setPointerCapture?.(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startClientX;
      const dy = ev.clientY - startClientY;
      const clamped = clampCenter(startCenterX + dx, startCenterY + dy);
      setPoses((prev) =>
        prev.map((p) => (p.slug === slug ? { ...p, cx: clamped.cx, cy: clamped.cy } : p))
      );
    };

    const onUp = () => {
      setDraggingSlug(null);
      setMotionMode('idle');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startRotate = (e: React.PointerEvent<HTMLButtonElement>, slug: string) => {
    e.preventDefault();
    e.stopPropagation();
    setHintDismissed(true);
    bringForward(slug);
    setMotionMode('drag');
    setDraggingSlug(slug);

    const stageRect = stageRef.current?.getBoundingClientRect();
    const startPose = poses.find((p) => p.slug === slug);
    if (!stageRect || !startPose) return;

    const centerScreenX = stageRect.left + startPose.cx * stageSize.w;
    const centerScreenY = stageRect.top + startPose.cy * stageSize.h;
    const startPointerAngle =
      (Math.atan2(e.clientY - centerScreenY, e.clientX - centerScreenX) * 180) / Math.PI;
    const baseAngle = startPose.angle;

    const onMove = (ev: PointerEvent) => {
      const currentAngle =
        (Math.atan2(ev.clientY - centerScreenY, ev.clientX - centerScreenX) * 180) / Math.PI;
      const nextAngle = Math.round(baseAngle + (currentAngle - startPointerAngle));
      setPoses((prev) =>
        prev.map((p) => (p.slug === slug ? { ...p, angle: nextAngle } : p))
      );
    };

    const onUp = () => {
      setDraggingSlug(null);
      setMotionMode('idle');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handlePosterKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, slug: string) => {
    const step = e.shiftKey ? 32 : 12;
    const pose = poses.find((p) => p.slug === slug);
    if (!pose) return;

    if (e.key === 'Enter') {
      e.preventDefault();
      const preset = getPresetBySlug(slug);
      if (preset) router.push(preset.url);
      return;
    }

    if (e.key === ' ') {
      e.preventDefault();
      setHintDismissed(true);
      bringForward(slug);
      return;
    }

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      setHintDismissed(true);
      bringForward(slug);
      setMotionMode('idle');
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      const clamped = clampCenter(pose.cx * stageSize.w + dx, pose.cy * stageSize.h + dy);
      setPoses((prev) =>
        prev.map((p) => (p.slug === slug ? { ...p, cx: clamped.cx, cy: clamped.cy } : p))
      );
      return;
    }

    if (e.key === '[' || e.key === ']' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      setHintDismissed(true);
      bringForward(slug);
      setMotionMode('idle');
      const delta = e.key === '[' || e.key === 'R' ? -8 : 8;
      setPoses((prev) =>
        prev.map((p) => (p.slug === slug ? { ...p, angle: p.angle + delta } : p))
      );
    }
  };

  const activePreset = getPresetBySlug(activeSlug) ?? heroPresets[0];

  const transitionClass =
    motionMode === 'settling'
      ? ' hero__poster-item--settling'
      : motionMode === 'shuffle'
        ? ' hero__poster-item--animating'
        : motionMode === 'reset'
          ? ' hero__poster-item--resetting'
          : '';

  return (
    <section className="hero" aria-label="Interactive poster playground">
      <div className="wrap hero__grid">
        <div className="hero__copy">
          <p className="eyebrow">An interactive design playground</p>
          <h1 className="display hero__title">
            <span>Design is</span>
            <span>a playground.</span>
          </h1>
          <p className="lead hero__lead">
            Explore typography, colour, shapes and grids through sixteen interactive posters.
          </p>
          <div className="hero__actions">
            <a href="#lessons" className="pill primary">
              Start exploring
            </a>
            <button type="button" className="pill" onClick={handleShuffle}>
              Shuffle posters
            </button>
          </div>
        </div>

        <div className="hero__stage-wrap">
          <div
            ref={stageRef}
            className="hero__stage"
            role="region"
            aria-label="Draggable poster table with four featured posters"
          >
            {!hintDismissed && (
              <div className="hero__drag-hint" aria-live="polite">
                Drag me
              </div>
            )}

            {heroPresets.map((preset) => {
              const pose = poses.find((p) => p.slug === preset.slug) ?? DEFAULT_POSES[0];
              const isActive = activeSlug === preset.slug;
              const isDragging = draggingSlug === preset.slug;
              const leftPx = pose.cx * stageSize.w - posterWidth / 2;
              const topPx = pose.cy * stageSize.h - posterHeight / 2;

              return (
                <div
                  key={preset.slug}
                  role="button"
                  tabIndex={0}
                  aria-label={`${preset.name} (${preset.route} lesson). Use arrow keys to move, brackets to rotate, Enter to open.`}
                  aria-pressed={isActive}
                  data-hero-poster={preset.slug}
                  className={`hero__poster-item${isActive ? ' hero__poster-item--active' : ''}${
                    isDragging ? ' hero__poster-item--dragging' : transitionClass
                  }`}
                  style={{
                    zIndex: pose.z,
                    transform: `translate3d(${leftPx.toFixed(1)}px, ${topPx.toFixed(1)}px, 0) rotate(${pose.angle}deg)`,
                  }}
                  onPointerDown={(e) => startDrag(e, preset.slug)}
                  onFocus={() => bringForward(preset.slug)}
                  onKeyDown={(e) => handlePosterKeyDown(e, preset.slug)}
                >
                  <div className="hero__poster-frame">
                    <PosterSvg preset={preset} className="hero__poster-svg" decorative />
                  </div>
                  <button
                    type="button"
                    data-rotate-handle="true"
                    className="hero__rotate-handle"
                    aria-label={`Rotate ${preset.name}`}
                    onPointerDown={(e) => startRotate(e, preset.slug)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setHintDismissed(true);
                      setMotionMode('idle');
                      setPoses((prev) =>
                        prev.map((p) =>
                          p.slug === preset.slug ? { ...p, angle: p.angle + 15 } : p
                        )
                      );
                    }}
                  >
                    <RotateIcon size={15} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="hero__stage-bar">
            <div className="hero__stage-meta">
              <span className="caption">Selected: {activePreset?.name}</span>
              <span className="hero__kbd-note">Arrows move · [ ] rotate · Enter opens</span>
            </div>
            <div className="hero__stage-controls">
              <button type="button" className="pill pill--compact pill--soft" onClick={handleReset}>
                Reset
              </button>
              <button type="button" className="pill pill--compact primary" onClick={handleOpenSelected}>
                Open selected
                <ArrowUpRightIcon size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
