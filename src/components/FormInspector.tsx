'use client';

import React from 'react';
import { CONTROL_INSIGHTS } from '@/lib/insights';
import type { LayerKind, PosterDocument, PosterLayer } from '@/lib/types';
import { useStudioStore } from '@/store/studioStore';

export function FormSignatureControl({ doc }: { doc: PosterDocument }) {
  const beginGesture = useStudioStore((s) => s.beginGesture);
  const previewUpdate = useStudioStore((s) => s.previewUpdate);
  const commitGesture = useStudioStore((s) => s.commitGesture);

  const pct = Math.round(doc.form.explode * 100);

  return (
    <div className="inspector-signature" style={{ ['--theme' as string]: 'var(--form)' }}>
      <div className="control-field__top">
        <label htmlFor="form-explode-slider" className="control-field__label">
          Assembled → Exploded
        </label>
        <span className="caption">{pct}%</span>
      </div>
      <input
        id="form-explode-slider"
        type="range"
        className="control-range"
        min={0}
        max={1}
        step={0.01}
        value={doc.form.explode}
        onPointerDown={() => beginGesture('form')}
        onFocus={() => beginGesture('form')}
        onChange={(e) => {
          const val = Math.max(0, Math.min(1, Number(e.target.value)));
          const insight =
            val < 0.15
              ? CONTROL_INSIGHTS.explodeAssembled
              : val > 0.7
                ? CONTROL_INSIGHTS.explodeFull
                : CONTROL_INSIGHTS.explodeMid;
          previewUpdate(
            'form',
            (next) => {
              next.form.explode = val;
              return next;
            },
            insight
          );
        }}
        onPointerUp={() => commitGesture('form')}
        onBlur={() => commitGesture('form')}
      />
      <div className="inspector-signature__ends">
        <span>Assembled</span>
        <span>Exploded</span>
      </div>
    </div>
  );
}

export function FormInspector({ doc }: { doc: PosterDocument }) {
  const beginGesture = useStudioStore((s) => s.beginGesture);
  const previewUpdate = useStudioStore((s) => s.previewUpdate);
  const commitGesture = useStudioStore((s) => s.commitGesture);
  const commitUpdate = useStudioStore((s) => s.commitUpdate);

  const editableLayers = doc.layers.filter((l) => !l.isCaption);
  const selectedLayer = editableLayers.find((l) => l.id === doc.form.selectedId) ?? null;

  const addShape = (kind: Exclude<LayerKind, 'text'>) => {
    commitUpdate(
      'form',
      (next) => {
        const idx = next.form.nextStableIndex;
        const id = `${next.slug}-added-${idx}`;
        const slot = ((idx % 3) + 1) as 1 | 2 | 3;
        const offset = ((idx % 5) - 2) * 22;
        const newLayer: PosterLayer = {
          id,
          kind,
          x: 300 + offset,
          y: 400 + offset,
          slot,
          opacity: 1,
          angle: 0,
          stableIndex: idx,
          ...(kind === 'circle'
            ? { radius: 68 }
            : kind === 'triangle'
              ? { w: 140, h: 122 }
              : { w: 136, h: 136 }),
        };
        // Insert just before the final two caption layers
        const captionIdx = next.layers.findIndex((l) => l.isCaption);
        if (captionIdx >= 0) {
          next.layers.splice(captionIdx, 0, newLayer);
        } else {
          next.layers.push(newLayer);
        }
        next.form.nextStableIndex = idx + 1;
        next.form.selectedId = id;
        return next;
      },
      CONTROL_INSIGHTS.formAdd
    );
  };

  const updateSelected = (
    updater: (layer: PosterLayer) => PosterLayer,
    insight: string,
    liveOnly = false
  ) => {
    if (!selectedLayer) return;
    const fn = (next: PosterDocument) => {
      next.layers = next.layers.map((l) =>
        l.id === selectedLayer.id ? updater({ ...l }) : l
      );
      return next;
    };
    if (liveOnly) previewUpdate('form', fn, insight);
    else commitUpdate('form', fn, insight);
  };

  const duplicateSelected = () => {
    if (!selectedLayer) return;
    commitUpdate(
      'form',
      (next) => {
        const idx = next.form.nextStableIndex;
        const copy: PosterLayer = {
          ...selectedLayer,
          id: `${next.slug}-dup-${idx}`,
          x: Math.min(540, selectedLayer.x + 28),
          y: Math.min(720, selectedLayer.y + 28),
          stableIndex: idx,
        };
        const captionIdx = next.layers.findIndex((l) => l.isCaption);
        if (captionIdx >= 0) next.layers.splice(captionIdx, 0, copy);
        else next.layers.push(copy);
        next.form.nextStableIndex = idx + 1;
        next.form.selectedId = copy.id;
        return next;
      },
      CONTROL_INSIGHTS.formDuplicate
    );
  };

  const deleteSelected = () => {
    if (!selectedLayer) return;
    commitUpdate(
      'form',
      (next) => {
        next.layers = next.layers.filter((l) => l.id !== selectedLayer.id);
        next.form.selectedId = null;
        return next;
      },
      CONTROL_INSIGHTS.formDelete
    );
  };

  const reorderSelected = (dir: 'up' | 'down' | 'front' | 'back') => {
    if (!selectedLayer) return;
    commitUpdate(
      'form',
      (next) => {
        const artwork = next.layers.filter((l) => !l.isCaption);
        const captions = next.layers.filter((l) => l.isCaption);
        const idx = artwork.findIndex((l) => l.id === selectedLayer.id);
        if (idx < 0) return next;
        const [item] = artwork.splice(idx, 1);
        if (dir === 'front') artwork.push(item);
        else if (dir === 'back') artwork.unshift(item);
        else if (dir === 'up') artwork.splice(Math.min(artwork.length, idx + 1), 0, item);
        else artwork.splice(Math.max(0, idx - 1), 0, item);
        next.layers = [...artwork, ...captions];
        return next;
      },
      CONTROL_INSIGHTS.formReorder
    );
  };

  const activeFill = selectedLayer
    ? selectedLayer.fill ?? doc.palette[selectedLayer.slot] ?? doc.palette[1]
    : doc.palette[1];

  return (
    <>
      <div className="inspector-group">
        <h3 className="inspector-group__title">Add Shape</h3>
        <div className="chip-grid chip-grid--3">
          <button type="button" className="chip-btn" onClick={() => addShape('circle')}>
            ● Circle
          </button>
          <button type="button" className="chip-btn" onClick={() => addShape('rect')}>
            ■ Rect
          </button>
          <button type="button" className="chip-btn" onClick={() => addShape('triangle')}>
            ▲ Tri
          </button>
        </div>
      </div>

      <div className="inspector-group">
        <h3 className="inspector-group__title">Guides & Snapping</h3>
        <div className="chip-grid">
          <button
            type="button"
            className="chip-btn"
            aria-pressed={doc.form.showGuides}
            onClick={() =>
              commitUpdate('form', (next) => {
                next.form.showGuides = !next.form.showGuides;
                return next;
              })
            }
          >
            Guides {doc.form.showGuides ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            className="chip-btn"
            aria-pressed={doc.form.snapEnabled}
            onClick={() =>
              commitUpdate('form', (next) => {
                next.form.snapEnabled = !next.form.snapEnabled;
                return next;
              })
            }
          >
            Snap {doc.form.snapEnabled ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      <div className="inspector-group">
        <h3 className="inspector-group__title">
          Selected Shape ({editableLayers.length} layers)
        </h3>

        <div className="control-field">
          <label htmlFor="form-layer-select" className="sr-only">
            Select shape layer
          </label>
          <select
            id="form-layer-select"
            className="control-select"
            value={doc.form.selectedId ?? ''}
            onChange={(e) => {
              const id = e.target.value || null;
              previewUpdate('form', (next) => {
                next.form.selectedId = id;
                return next;
              });
            }}
          >
            <option value="">Click a shape on canvas…</option>
            {editableLayers.map((layer, i) => (
              <option key={layer.id} value={layer.id}>
                #{i + 1} · {layer.kind[0].toUpperCase() + layer.kind.slice(1)} ({Math.round(layer.x)},{' '}
                {Math.round(layer.y)})
              </option>
            ))}
          </select>
        </div>

        {selectedLayer ? (
          <>
            <div className="control-field">
              <span className="control-field__label">Colour</span>
              <div className="swatch-row">
                {doc.palette.map((hex, slotIdx) => (
                  <button
                    key={`${hex}-${slotIdx}`}
                    type="button"
                    className={`swatch-btn${
                      activeFill.toLowerCase() === hex.toLowerCase() ? ' swatch-btn--active' : ''
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Set shape colour to ${hex}`}
                    onClick={() =>
                      updateSelected(
                        (l) => ({ ...l, slot: slotIdx as 0 | 1 | 2 | 3, fill: hex }),
                        CONTROL_INSIGHTS.formColor
                      )
                    }
                  />
                ))}
                <input
                  type="color"
                  aria-label="Custom shape fill colour"
                  className="color-input-native"
                  value={activeFill}
                  onChange={(e) =>
                    updateSelected(
                      (l) => ({ ...l, fill: e.target.value }),
                      CONTROL_INSIGHTS.formColor
                    )
                  }
                />
              </div>
            </div>

            <div className="control-field">
              <div className="control-field__top">
                <label htmlFor="form-opacity-range" className="control-field__label">
                  Opacity (%)
                </label>
                <input
                  aria-label="Opacity percentage"
                  type="number"
                  className="control-number"
                  min={10}
                  max={100}
                  step={5}
                  value={Math.round((selectedLayer.opacity ?? 1) * 100)}
                  onChange={(e) => {
                    const pct = Math.max(10, Math.min(100, Number(e.target.value) || 100));
                    updateSelected(
                      (l) => ({ ...l, opacity: pct / 100 }),
                      CONTROL_INSIGHTS.formOpacity
                    );
                  }}
                />
              </div>
              <input
                id="form-opacity-range"
                type="range"
                className="control-range"
                min={0.1}
                max={1}
                step={0.05}
                value={selectedLayer.opacity ?? 1}
                onPointerDown={() => beginGesture('form')}
                onChange={(e) =>
                  updateSelected(
                    (l) => ({ ...l, opacity: Number(e.target.value) }),
                    CONTROL_INSIGHTS.formOpacity,
                    true
                  )
                }
                onPointerUp={() => commitGesture('form', CONTROL_INSIGHTS.formOpacity)}
              />
            </div>

            <div className="control-field">
              <span className="control-field__label">Layer Order</span>
              <div className="chip-grid">
                <button type="button" className="chip-btn" onClick={() => reorderSelected('up')}>
                  Forward
                </button>
                <button type="button" className="chip-btn" onClick={() => reorderSelected('down')}>
                  Backward
                </button>
                <button type="button" className="chip-btn" onClick={() => reorderSelected('front')}>
                  To front
                </button>
                <button type="button" className="chip-btn" onClick={() => reorderSelected('back')}>
                  To back
                </button>
              </div>
            </div>

            <div className="chip-grid">
              <button type="button" className="chip-btn" onClick={duplicateSelected}>
                Duplicate
              </button>
              <button type="button" className="chip-btn" onClick={deleteSelected}>
                Delete
              </button>
            </div>
          </>
        ) : (
          <p className="caption">Select any shape on the poster to recolour, reorder or duplicate.</p>
        )}
      </div>
    </>
  );
}
