'use client';

import React from 'react';
import { PAPER_H, PAPER_W } from '@/lib/gridSpans';
import { CONTROL_INSIGHTS } from '@/lib/insights';
import { safeTracks } from '@/lib/interactions';
import type { GridControlState, PosterDocument, TextAlign } from '@/lib/types';
import { useStudioStore } from '@/store/studioStore';

export function GridSignatureControl({ doc }: { doc: PosterDocument }) {
  const beginGesture = useStudioStore((s) => s.beginGesture);
  const previewUpdate = useStudioStore((s) => s.previewUpdate);
  const commitGesture = useStudioStore((s) => s.commitGesture);

  const pct = Math.round(doc.grid.order * 100);

  return (
    <div className="inspector-signature" style={{ ['--theme' as string]: 'var(--grid)' }}>
      <div className="control-field__top">
        <label htmlFor="grid-order-slider" className="control-field__label">
          Chaos → Order
        </label>
        <span className="caption">{pct}%</span>
      </div>
      <input
        id="grid-order-slider"
        type="range"
        className="control-range"
        min={0}
        max={1}
        step={0.01}
        value={doc.grid.order}
        onPointerDown={() => beginGesture('grid')}
        onFocus={() => beginGesture('grid')}
        onChange={(e) => {
          const val = Math.max(0, Math.min(1, Number(e.target.value)));
          const insight =
            val < 0.35
              ? CONTROL_INSIGHTS.orderChaos
              : val > 0.85
                ? CONTROL_INSIGHTS.orderFull
                : CONTROL_INSIGHTS.orderMid;
          previewUpdate(
            'grid',
            (next) => {
              next.grid.order = val;
              return next;
            },
            insight
          );
        }}
        onPointerUp={() => commitGesture('grid')}
        onBlur={() => commitGesture('grid')}
      />
      <div className="inspector-signature__ends">
        <span>Chaos</span>
        <span>Order</span>
      </div>
    </div>
  );
}

function clampGridPatch(
  current: GridControlState,
  patch: Partial<GridControlState>
): GridControlState {
  const merged = { ...current, ...patch, hasEditedGrid: true };
  const colAxis = safeTracks(PAPER_W, merged.columns, merged.margin, merged.gutter, 16);
  const rowAxis = safeTracks(PAPER_H - 96, merged.rows, Math.max(24, colAxis.margin), colAxis.gap, 16);
  return {
    ...merged,
    columns: colAxis.count,
    rows: rowAxis.count,
    margin: colAxis.margin,
    gutter: colAxis.gap,
    baseline: Math.max(4, Math.min(24, Math.round(merged.baseline))),
  };
}

export function GridInspector({ doc }: { doc: PosterDocument }) {
  const beginGesture = useStudioStore((s) => s.beginGesture);
  const previewUpdate = useStudioStore((s) => s.previewUpdate);
  const commitGesture = useStudioStore((s) => s.commitGesture);
  const commitUpdate = useStudioStore((s) => s.commitUpdate);

  const applyGrid = (
    patch: Partial<GridControlState>,
    insight: string,
    immediateCommit = false
  ) => {
    const updater = (next: PosterDocument) => {
      next.grid = clampGridPatch(next.grid, patch);
      return next;
    };
    if (immediateCommit) commitUpdate('grid', updater, insight);
    else previewUpdate('grid', updater, insight);
  };

  return (
    <>
      <div className="inspector-group">
        <h3 className="inspector-group__title">Construction Guides</h3>
        <button
          type="button"
          className="chip-btn"
          aria-pressed={doc.grid.showGuides}
          onClick={() =>
            commitUpdate(
              'grid',
              (next) => {
                next.grid.showGuides = !next.grid.showGuides;
                return next;
              },
              CONTROL_INSIGHTS.guides
            )
          }
        >
          {doc.grid.showGuides ? 'Hide guides (or hold G)' : 'Show guides (or hold G)'}
        </button>
      </div>

      <div className="inspector-group">
        <h3 className="inspector-group__title">Tracks & Spacing</h3>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="grid-cols-range" className="control-field__label">
              Columns
            </label>
            <input
              aria-label="Columns count"
              type="number"
              className="control-number"
              min={2}
              max={12}
              value={doc.grid.columns}
              onChange={(e) =>
                applyGrid({ columns: Number(e.target.value) || 2 }, CONTROL_INSIGHTS.columns, true)
              }
            />
          </div>
          <input
            id="grid-cols-range"
            type="range"
            className="control-range"
            min={2}
            max={12}
            step={1}
            value={doc.grid.columns}
            onPointerDown={() => beginGesture('grid')}
            onChange={(e) =>
              applyGrid({ columns: Number(e.target.value) }, CONTROL_INSIGHTS.columns)
            }
            onPointerUp={() => commitGesture('grid', CONTROL_INSIGHTS.columns)}
          />
        </div>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="grid-rows-range" className="control-field__label">
              Rows
            </label>
            <input
              aria-label="Rows count"
              type="number"
              className="control-number"
              min={2}
              max={12}
              value={doc.grid.rows}
              onChange={(e) =>
                applyGrid({ rows: Number(e.target.value) || 2 }, CONTROL_INSIGHTS.rows, true)
              }
            />
          </div>
          <input
            id="grid-rows-range"
            type="range"
            className="control-range"
            min={2}
            max={12}
            step={1}
            value={doc.grid.rows}
            onPointerDown={() => beginGesture('grid')}
            onChange={(e) =>
              applyGrid({ rows: Number(e.target.value) }, CONTROL_INSIGHTS.rows)
            }
            onPointerUp={() => commitGesture('grid', CONTROL_INSIGHTS.rows)}
          />
        </div>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="grid-margin-range" className="control-field__label">
              Margin (px)
            </label>
            <input
              aria-label="Margin pixels"
              type="number"
              className="control-number"
              min={12}
              max={96}
              step={2}
              value={doc.grid.margin}
              onChange={(e) =>
                applyGrid({ margin: Number(e.target.value) || 12 }, CONTROL_INSIGHTS.margin, true)
              }
            />
          </div>
          <input
            id="grid-margin-range"
            type="range"
            className="control-range"
            min={12}
            max={96}
            step={2}
            value={doc.grid.margin}
            onPointerDown={() => beginGesture('grid')}
            onChange={(e) =>
              applyGrid({ margin: Number(e.target.value) }, CONTROL_INSIGHTS.margin)
            }
            onPointerUp={() => commitGesture('grid', CONTROL_INSIGHTS.margin)}
          />
        </div>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="grid-gutter-range" className="control-field__label">
              Gutter (px)
            </label>
            <input
              aria-label="Gutter pixels"
              type="number"
              className="control-number"
              min={0}
              max={48}
              step={2}
              value={doc.grid.gutter}
              onChange={(e) =>
                applyGrid({ gutter: Number(e.target.value) || 0 }, CONTROL_INSIGHTS.gutter, true)
              }
            />
          </div>
          <input
            id="grid-gutter-range"
            type="range"
            className="control-range"
            min={0}
            max={48}
            step={2}
            value={doc.grid.gutter}
            onPointerDown={() => beginGesture('grid')}
            onChange={(e) =>
              applyGrid({ gutter: Number(e.target.value) }, CONTROL_INSIGHTS.gutter)
            }
            onPointerUp={() => commitGesture('grid', CONTROL_INSIGHTS.gutter)}
          />
        </div>
      </div>

      <div className="inspector-group">
        <h3 className="inspector-group__title">Baseline & Alignment</h3>

        <div className="control-field">
          <div className="control-field__top">
            <label htmlFor="grid-baseline-range" className="control-field__label">
              Baseline (px)
            </label>
            <input
              aria-label="Baseline unit"
              type="number"
              className="control-number"
              min={4}
              max={24}
              step={2}
              value={doc.grid.baseline}
              onChange={(e) =>
                applyGrid({ baseline: Number(e.target.value) || 8 }, CONTROL_INSIGHTS.baseline, true)
              }
            />
          </div>
          <input
            id="grid-baseline-range"
            type="range"
            className="control-range"
            min={4}
            max={24}
            step={2}
            value={doc.grid.baseline}
            onPointerDown={() => beginGesture('grid')}
            onChange={(e) =>
              applyGrid({ baseline: Number(e.target.value) }, CONTROL_INSIGHTS.baseline)
            }
            onPointerUp={() => commitGesture('grid', CONTROL_INSIGHTS.baseline)}
          />
        </div>

        <div className="control-field">
          <span className="control-field__label">Alignment</span>
          <div className="segmented" role="group" aria-label="Grid alignment">
            {(['left', 'center', 'right'] as TextAlign[]).map((align) => (
              <button
                key={align}
                type="button"
                className="segmented__btn"
                aria-pressed={doc.grid.align === align}
                onClick={() => applyGrid({ align }, CONTROL_INSIGHTS.gridAlign, true)}
              >
                {align[0].toUpperCase() + align.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
