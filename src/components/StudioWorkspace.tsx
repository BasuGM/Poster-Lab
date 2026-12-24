'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Canvas } from 'fabric';
import {
  renderDocumentToFabricCanvas,
  type PosterFabricObject,
} from '@/lib/fabric-renderer';
import { ensurePosterFontsLoaded } from '@/lib/fonts';
import { PAPER_H, PAPER_W } from '@/lib/gridSpans';
import { CONTROL_INSIGHTS } from '@/lib/insights';
import {
  computeRenderedLayers,
  createInitialDocument,
  getPresetBySlug,
  getPresetsByRoute,
  LESSON_BY_ROUTE,
  LESSONS,
} from '@/lib/presets';
import type { LessonRoute, PosterDocument } from '@/lib/types';
import { useStudioStore } from '@/store/studioStore';
import { ExportDialog } from './ExportDialog';
import { CloseIcon, FullscreenIcon, RedoIcon, UndoIcon } from './Icons';
import { PosterSvg } from './PosterSvg';
import { TypeInspector, TypeSignatureControl } from './TypeInspector';

interface StudioWorkspaceProps {
  route: LessonRoute;
  renderSignatureControl?: (doc: PosterDocument) => React.ReactNode;
  renderInspectorControls?: (doc: PosterDocument) => React.ReactNode;
  renderStageOverlay?: (
    doc: PosterDocument,
    viewport: { scale: number; offsetX: number; offsetY: number; width: number; height: number }
  ) => React.ReactNode;
}

type SheetState = 'collapsed' | 'half' | 'expanded';

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function StudioWorkspace({
  route,
  renderSignatureControl,
  renderInspectorControls,
  renderStageOverlay,
}: StudioWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedSlug = searchParams.get('preset');

  const session = useStudioStore((s) => s.sessions[route]);
  const initLesson = useStudioStore((s) => s.initLesson);
  const selectPreset = useStudioStore((s) => s.selectPreset);
  const resumeDraft = useStudioStore((s) => s.resumeDraft);
  const dismissResumeDraft = useStudioStore((s) => s.dismissResumeDraft);
  const commitUpdate = useStudioStore((s) => s.commitUpdate);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const resetPreset = useStudioStore((s) => s.resetPreset);
  const randomiseLesson = useStudioStore((s) => s.randomiseLesson);

  const lesson = LESSON_BY_ROUTE[route];
  const lessonPresets = useMemo(() => getPresetsByRoute(route), [route]);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const mobilePresetRowRef = useRef<HTMLDivElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const isSyncingCanvasRef = useRef(false);
  const headlineInputRef = useRef<HTMLTextAreaElement | null>(null);
  const exportBtnRef = useRef<HTMLButtonElement | null>(null);

  const [fontsReady, setFontsReady] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [comparing, setComparing] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [fading, setFading] = useState(false);
  const [sheetState, setSheetState] = useState<SheetState>('collapsed');
  const [transformHud, setTransformHud] = useState<string | null>(null);
  const [gKeyHeld, setGKeyHeld] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [viewportInfo, setViewportInfo] = useState({
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    width: 600,
    height: 800,
  });

  // Track responsive breakpoint so desktop and mobile inspectors never duplicate DOM IDs
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 960px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Initialize route session from URL search parameter or last draft
  useEffect(() => {
    initLesson(route, requestedSlug);
  }, [route, requestedSlug, initLesson]);

  // Keep active preset chip scrolled into view on narrow phones
  useEffect(() => {
    const row = mobilePresetRowRef.current;
    if (!row) return;
    const activeEl = row.querySelector<HTMLElement>('.mobile-preset-chip--active');
    activeEl?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'auto' });
  }, [session.doc.slug, isMobile]);

  // Wait for self-hosted fonts before measuring or drawing text
  useEffect(() => {
    let active = true;
    ensurePosterFontsLoaded(session.doc.layers).then(() => {
      if (active) setFontsReady(true);
    });
    return () => {
      active = false;
    };
  }, [session.doc.layers]);

  // Fit Fabric canvas into host via viewport transform without mutating authored 600x800 coordinates
  const applyViewportFit = useCallback(
    (canvas: Canvas, host: HTMLDivElement, zoomMultiplier: number) => {
      const rect = host.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      const pad = w < 500 ? 12 : 24;
      const fitScale = Math.min((w - pad * 2) / PAPER_W, (h - pad * 2) / PAPER_H);
      const scale = Math.max(0.2, fitScale * zoomMultiplier);
      const offsetX = (w - PAPER_W * scale) / 2;
      const offsetY = (h - PAPER_H * scale) / 2;

      canvas.setDimensions({ width: w, height: h });
      canvas.setViewportTransform([scale, 0, 0, scale, offsetX, offsetY]);
      canvas.requestRenderAll();
      setViewportInfo({ scale, offsetX, offsetY, width: w, height: h });
    },
    []
  );

  // Mount single Fabric canvas instance and strictly dispose on unmount
  useEffect(() => {
    const el = canvasElRef.current;
    const host = canvasHostRef.current;
    if (!el || !host) return;

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const canvas = new Canvas(el, {
      selection: route === 'form',
      preserveObjectStacking: true,
      enableRetinaScaling: dpr > 1,
      renderOnAddRemove: false,
      backgroundColor: '#f7f7f5',
    });
    fabricRef.current = canvas;

    applyViewportFit(canvas, host, zoom);

    const ro = new ResizeObserver(() => {
      if (fabricRef.current && canvasHostRef.current) {
        applyViewportFit(fabricRef.current, canvasHostRef.current, zoom);
      }
    });
    ro.observe(host);

    // Double-click headline on /type focuses the headline editor
    const onDblClick = () => {
      if (route === 'type') {
        setSheetState('half');
        window.setTimeout(() => headlineInputRef.current?.focus(), 60);
      }
    };

    // Click shape on /colour selects its palette slot
    const onMouseDown = (opt: { target?: PosterFabricObject }) => {
      if (route === 'colour' && opt.target?.data) {
        const currentDoc = useStudioStore.getState().sessions.colour.doc;
        const layer = currentDoc.layers.find((l) => l.id === opt.target?.data?.layerId);
        if (layer) {
          commitUpdate('colour', (d) => {
            d.colour.selectedSlot = layer.slot;
            return d;
          });
        }
      }
    };

    // Direct manipulation events for /form
    const onSelection = (opt: { selected?: PosterFabricObject[] }) => {
      if (route !== 'form' || isSyncingCanvasRef.current) return;
      const first = opt.selected?.[0];
      const id = first?.data?.layerId ?? null;
      if (useStudioStore.getState().sessions.form.doc.form.selectedId === id) return;
      useStudioStore.getState().previewUpdate('form', (d) => {
        d.form.selectedId = id;
        return d;
      });
    };

    const onSelectionCleared = () => {
      if (route !== 'form' || isSyncingCanvasRef.current) return;
      if (useStudioStore.getState().sessions.form.doc.form.selectedId === null) return;
      useStudioStore.getState().previewUpdate('form', (d) => {
        d.form.selectedId = null;
        return d;
      });
    };

    const snapValue = (v: number, targets: number[], threshold = 7): number => {
      for (const t of targets) {
        if (Math.abs(v - t) <= threshold) return t;
      }
      return v;
    };

    const onObjectMoving = (opt: { target?: PosterFabricObject }) => {
      if (route !== 'form' || !opt.target) return;
      const obj = opt.target;
      const curDoc = useStudioStore.getState().sessions.form.doc;
      if (curDoc.form.snapEnabled) {
        const xTargets = [36, PAPER_W / 2, PAPER_W - 36];
        const yTargets = [50, PAPER_H / 2, PAPER_H - 50];
        obj.set({
          left: snapValue(obj.left ?? 0, xTargets),
          top: snapValue(obj.top ?? 0, yTargets),
        });
      }
      setTransformHud(`X ${Math.round(obj.left ?? 0)} · Y ${Math.round(obj.top ?? 0)}`);
    };

    const onObjectScaling = (opt: { target?: PosterFabricObject }) => {
      if (route !== 'form' || !opt.target) return;
      const obj = opt.target;
      const w = Math.round(obj.getScaledWidth());
      const h = Math.round(obj.getScaledHeight());
      setTransformHud(`${w} × ${h} px`);
    };

    const onObjectRotating = (opt: { target?: PosterFabricObject }) => {
      if (route !== 'form' || !opt.target) return;
      setTransformHud(`${Math.round(opt.target.angle ?? 0)}°`);
    };

    const onObjectModified = (opt: { target?: PosterFabricObject }) => {
      if (route !== 'form' || !opt.target?.data) return;
      setTransformHud(null);
      const modifiedObj = opt.target;
      const targetId = opt.target.data.layerId;

      // Commit current rendered pose of ALL shapes as new base pose and reset explode to 0
      commitUpdate(
        'form',
        (d) => {
          const rendered = computeRenderedLayers(d);
          const renderedById = new Map(rendered.map((r) => [r.id, r]));

          d.layers = d.layers.map((layer) => {
            if (layer.isCaption) return layer;
            const currentPose = renderedById.get(layer.id);
            const base = currentPose
              ? {
                  ...layer,
                  x: Math.round(currentPose.x),
                  y: Math.round(currentPose.y),
                  angle: Math.round(currentPose.resolvedAngle),
                }
              : layer;

            if (layer.id !== targetId) return base;

            const nextX = Math.round(modifiedObj.left ?? base.x);
            const nextY = Math.round(modifiedObj.top ?? base.y);
            const nextAngle = Math.round(modifiedObj.angle ?? base.angle ?? 0);

            if (layer.kind === 'circle') {
              const avgScale = ((modifiedObj.scaleX ?? 1) + (modifiedObj.scaleY ?? 1)) / 2;
              const nextR = Math.max(12, Math.round((layer.radius ?? 50) * avgScale));
              return { ...base, x: nextX, y: nextY, angle: nextAngle, radius: nextR };
            }
            const nextW = Math.max(12, Math.round((layer.w ?? 100) * (modifiedObj.scaleX ?? 1)));
            const nextH = Math.max(12, Math.round((layer.h ?? 100) * (modifiedObj.scaleY ?? 1)));
            return { ...base, x: nextX, y: nextY, angle: nextAngle, w: nextW, h: nextH };
          });

          d.form.explode = 0;
          d.form.selectedId = targetId;
          return d;
        },
        CONTROL_INSIGHTS.formDrag
      );
    };

    canvas.on('mouse:dblclick', onDblClick);
    canvas.on('mouse:down', onMouseDown);
    canvas.on('selection:created', onSelection);
    canvas.on('selection:updated', onSelection);
    canvas.on('selection:cleared', onSelectionCleared);
    canvas.on('object:moving', onObjectMoving);
    canvas.on('object:scaling', onObjectScaling);
    canvas.on('object:rotating', onObjectRotating);
    canvas.on('object:modified', onObjectModified);

    return () => {
      ro.disconnect();
      canvas.dispose();
      fabricRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  // Update viewport on zoom or fullscreen change
  useEffect(() => {
    if (fabricRef.current && canvasHostRef.current) {
      applyViewportFit(fabricRef.current, canvasHostRef.current, zoom);
    }
  }, [zoom, fullscreen, applyViewportFit]);

  // Render active document (or original preset during hold-to-compare) onto the single Fabric canvas
  const originalDoc = useMemo(() => {
    const preset = getPresetBySlug(session.doc.slug) ?? lessonPresets[0];
    return createInitialDocument(preset);
  }, [session.doc.slug, lessonPresets]);

  const displayedDoc = comparing ? originalDoc : session.doc;

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas || !fontsReady) return;
    isSyncingCanvasRef.current = true;
    try {
      renderDocumentToFabricCanvas(canvas, displayedDoc, {
        interactive: !comparing,
        selectedLayerId: route === 'form' ? displayedDoc.form.selectedId : null,
        colourClickable: route === 'colour',
      });
    } finally {
      isSyncingCanvasRef.current = false;
    }
  }, [displayedDoc, fontsReady, comparing, route]);

  // Compare safe release on pointerup, pointercancel, blur, visibilitychange
  useEffect(() => {
    if (!comparing) return;
    const stopCompare = () => setComparing(false);
    window.addEventListener('pointerup', stopCompare);
    window.addEventListener('pointercancel', stopCompare);
    window.addEventListener('blur', stopCompare);
    document.addEventListener('visibilitychange', stopCompare);
    return () => {
      window.removeEventListener('pointerup', stopCompare);
      window.removeEventListener('pointercancel', stopCompare);
      window.removeEventListener('blur', stopCompare);
      document.removeEventListener('visibilitychange', stopCompare);
    };
  }, [comparing]);

  // Global keyboard shortcuts (Undo/Redo, Escape fullscreen, G-hold guides in /grid)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(route);
        else undo(route);
        return;
      }

      if (e.key === 'Escape') {
        if (fullscreen) {
          e.preventDefault();
          setFullscreen(false);
          return;
        }
        if (sheetState !== 'collapsed') {
          e.preventDefault();
          setSheetState('collapsed');
          return;
        }
      }

      if (route === 'grid' && (e.key === 'g' || e.key === 'G') && !e.metaKey && !e.ctrlKey) {
        setGKeyHeld(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (route === 'grid' && (e.key === 'g' || e.key === 'G')) {
        setGKeyHeld(false);
      }
    };

    const onBlur = () => setGKeyHeld(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [route, undo, redo, fullscreen, sheetState]);

  const handleSelectPreset = (slug: string) => {
    setFading(true);
    selectPreset(route, slug);
    router.replace(`/${route}/?preset=${slug}`, { scroll: false });
    window.setTimeout(() => setFading(false), 240);
  };

  const handleReset = () => {
    setFading(true);
    resetPreset(route);
    window.setTimeout(() => setFading(false), 380);
  };

  const cycleSheet = () => {
    setSheetState((prev) =>
      prev === 'collapsed' ? 'half' : prev === 'half' ? 'expanded' : 'collapsed'
    );
  };

  const handleSheetDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const startY = e.clientY;
    const onUp = (ev: PointerEvent) => {
      const dy = ev.clientY - startY;
      if (dy < -36) {
        setSheetState((prev) => (prev === 'collapsed' ? 'half' : 'expanded'));
      } else if (dy > 36) {
        setSheetState((prev) => (prev === 'expanded' ? 'half' : 'collapsed'));
      }
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const signatureUi = renderSignatureControl
    ? renderSignatureControl(session.doc)
    : route === 'type'
      ? <TypeSignatureControl doc={session.doc} />
      : null;

  const inspectorControlsUi = renderInspectorControls
    ? renderInspectorControls(session.doc)
    : route === 'type'
      ? <TypeInspector doc={session.doc} headlineInputRef={headlineInputRef} />
      : null;

  const effectiveDocForOverlay =
    route === 'grid' && gKeyHeld
      ? { ...displayedDoc, grid: { ...displayedDoc.grid, showGuides: true } }
      : displayedDoc;

  const isGrayscale = route === 'colour' && session.doc.colour.grayscale && !comparing;

  return (
    <div className="studio-shell">
      {/* 64px Studio Toolbar */}
      <header className="studio-toolbar">
        <div className="studio-toolbar__left">
          <Link href="/" className="studio-toolbar__home" aria-label="Back to PosterLab home">
            PosterLab.
          </Link>

          <nav className="studio-switcher" aria-label="Switch lesson">
            {LESSONS.map((l) => (
              <Link
                key={l.route}
                href={`/${l.route}`}
                className={`studio-switcher__link${
                  l.route === route ? ' studio-switcher__link--active' : ''
                }`}
                aria-current={l.route === route ? 'page' : undefined}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="studio-toolbar__right">
          <button
            type="button"
            className="icon icon--plain"
            aria-label="Undo"
            title="Undo (⌘Z)"
            disabled={session.past.length === 0}
            onClick={() => undo(route)}
          >
            <UndoIcon />
          </button>
          <button
            type="button"
            className="icon icon--plain"
            aria-label="Redo"
            title="Redo (⇧⌘Z)"
            disabled={session.future.length === 0}
            onClick={() => redo(route)}
          >
            <RedoIcon />
          </button>
          <button
            ref={exportBtnRef}
            type="button"
            className="pill primary pill--compact"
            onClick={() => setExportOpen(true)}
          >
            Export
          </button>
        </div>
      </header>

      {/* Mobile horizontal lesson switcher + preset strip */}
      <div className="mobile-studio-strip">
        <div className="mobile-lesson-pills" role="navigation" aria-label="Lessons">
          {LESSONS.map((l) => (
            <Link
              key={l.route}
              href={`/${l.route}`}
              className={`pill pill--compact${l.route === route ? ' primary' : ' pill--soft'}`}
              aria-current={l.route === route ? 'page' : undefined}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div ref={mobilePresetRowRef} className="mobile-preset-row" role="group" aria-label="Presets">
          {lessonPresets.map((preset) => {
            const active = session.doc.slug === preset.slug;
            return (
              <button
                key={preset.slug}
                type="button"
                aria-pressed={active}
                className={`mobile-preset-chip${active ? ' mobile-preset-chip--active' : ''}`}
                onClick={() => handleSelectPreset(preset.slug)}
              >
                <span className="mobile-preset-chip__thumb">
                  <PosterSvg preset={preset} decorative />
                </span>
                <span>{preset.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="pill pill--compact pill--soft"
            onClick={() => randomiseLesson(route)}
          >
            Randomise
          </button>
        </div>
      </div>

      {/* Main 3-column Desktop / Stacked Mobile Workspace */}
      <main className="studio-workspace">
        {/* Desktop Left Rail (200px) */}
        <aside className="studio-rail" aria-label="Lesson presets">
          <div className="studio-rail__head">
            <p className="eyebrow">{lesson.eyebrow}</p>
            <h1 className="studio-rail__title">{lesson.title}</h1>
            <p className="studio-rail__premise">{lesson.premise}</p>
          </div>

          <div className="preset-list">
            {lessonPresets.map((preset) => {
              const active = session.doc.slug === preset.slug;
              return (
                <button
                  key={preset.slug}
                  type="button"
                  aria-pressed={active}
                  className={`preset-thumb${active ? ' preset-thumb--active' : ''}`}
                  onClick={() => handleSelectPreset(preset.slug)}
                >
                  <span className="preset-thumb__frame">
                    <PosterSvg preset={preset} decorative />
                  </span>
                  <span className="preset-thumb__label">{preset.name}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="pill pill--compact"
            onClick={() => randomiseLesson(route)}
          >
            Randomise
          </button>
        </aside>

        {/* Center Stage (#f7f7f5) */}
        <section
          className={`studio-stage${fullscreen ? ' studio-stage--fullscreen' : ''}`}
          aria-label="Poster canvas stage"
        >
          {session.pendingResumeDraft && (
            <div className="draft-banner" role="status" aria-live="polite">
              <span>Saved draft found for this poster.</span>
              <div className="draft-banner__actions">
                <button
                  type="button"
                  className="pill primary pill--compact"
                  onClick={() => resumeDraft(route)}
                >
                  Resume draft
                </button>
                <button
                  type="button"
                  className="pill pill--compact pill--soft"
                  onClick={() => dismissResumeDraft(route)}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div
            ref={canvasHostRef}
            className={`stage-canvas-host${fading ? ' stage-canvas-host--fading' : ''}${
              isGrayscale ? ' stage-canvas-host--grayscale' : ''
            }`}
          >
            {comparing && <div className="stage-compare-badge">Original preset</div>}
            {transformHud && <div className="stage-transform-hud">{transformHud}</div>}

            <div className="stage-canvas-frame">
              <canvas ref={canvasElRef} aria-label={`${lesson.label} poster canvas`} />
              {renderStageOverlay && !comparing && renderStageOverlay(effectiveDocForOverlay, viewportInfo)}
            </div>
          </div>

          <div className="stage-controls" role="toolbar" aria-label="Canvas view controls">
            <button
              type="button"
              className="stage-controls__btn"
              onClick={() => setZoom(1)}
            >
              Fit
            </button>
            <button
              type="button"
              className="stage-controls__btn"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
            >
              −
            </button>
            <span className="stage-controls__zoom">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="stage-controls__btn"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
            >
              +
            </button>
            <button
              type="button"
              className={`stage-controls__btn${comparing ? ' stage-controls__btn--active' : ''}`}
              aria-pressed={comparing}
              onPointerDown={() => setComparing(true)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  setComparing(true);
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  setComparing(false);
                }
              }}
            >
              Compare
            </button>
            <button
              type="button"
              className="stage-controls__btn"
              onClick={handleReset}
            >
              Reset
            </button>
            <button
              type="button"
              className={`stage-controls__btn${fullscreen ? ' stage-controls__btn--active' : ''}`}
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              aria-pressed={fullscreen}
              onClick={() => setFullscreen((f) => !f)}
            >
              <FullscreenIcon active={fullscreen} />
            </button>
          </div>
        </section>

        {/* Desktop Right Inspector (300px) */}
        {!isMobile && (
          <aside className="studio-inspector" aria-label={`${lesson.label} controls`}>
            {signatureUi}
            <p className="inspector-insight" aria-live="polite">
              {session.insight}
            </p>
            {inspectorControlsUi}
          </aside>
        )}

        {/* Mobile Pinned Signature Control (keeps adjustment + poster visible together) */}
        {isMobile && (
          <div className="mobile-signature-bar">
            {signatureUi}
            <p className="inspector-insight" style={{ paddingBottom: 0, borderBottom: 0 }}>
              {session.insight}
            </p>
          </div>
        )}
      </main>

      {/* Mobile 3-detent Bottom Sheet (collapsed / half / expanded) */}
      {isMobile && (
        <section
          className={`mobile-sheet mobile-sheet--${sheetState}`}
          aria-label={`${lesson.label} detailed controls`}
        >
          <div
            className="mobile-sheet__handle-bar"
            onPointerDown={handleSheetDragStart}
          >
            <span className="mobile-sheet__drag-pill" aria-hidden="true" />
            <button
              type="button"
              className="pill pill--compact pill--soft"
              onClick={cycleSheet}
              aria-expanded={sheetState !== 'collapsed'}
            >
              {sheetState === 'collapsed'
                ? 'More controls'
                : sheetState === 'half'
                  ? 'Expand controls'
                  : 'Collapse controls'}
            </button>
            {sheetState !== 'collapsed' && (
              <button
                type="button"
                className="icon"
                aria-label="Close controls sheet"
                onClick={() => setSheetState('collapsed')}
              >
                <CloseIcon size={16} />
              </button>
            )}
          </div>

          {sheetState !== 'collapsed' && (
            <div className="mobile-sheet__body">{inspectorControlsUi}</div>
          )}
        </section>
      )}

      <ExportDialog
        open={exportOpen}
        doc={session.doc}
        onClose={() => setExportOpen(false)}
        returnFocusRef={exportBtnRef}
      />
    </div>
  );
}
