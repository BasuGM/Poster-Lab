'use client';

import React, { useEffect, useRef, useState } from 'react';
import { exportPosterPngBlob, triggerFileDownload } from '@/lib/fabric-renderer';
import { ensurePosterFontsLoaded } from '@/lib/fonts';
import { renderStandaloneSvg } from '@/lib/svg-renderer';
import type { PosterDocument } from '@/lib/types';
import { CloseIcon } from './Icons';

interface ExportDialogProps {
  open: boolean;
  doc: PosterDocument;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
}

export function ExportDialog({ open, doc, onClose, returnFocusRef }: ExportDialogProps) {
  const [busy, setBusy] = useState<'png' | 'svg' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setStatusMessage(null);
        onClose();
        returnFocusRef?.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, returnFocusRef]);

  if (!open) return null;

  const handlePngExport = async () => {
    setBusy('png');
    setStatusMessage(null);
    try {
      await ensurePosterFontsLoaded(doc.layers);
      const blob = await exportPosterPngBlob(doc);
      const filename = `posterlab-${doc.slug}.png`;
      triggerFileDownload(blob, filename);
      setStatusMessage(`Downloaded ${filename} (1800 × 2400 px).`);
    } catch {
      setStatusMessage('PNG export failed. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const handleSvgExport = async () => {
    setBusy('svg');
    setStatusMessage(null);
    try {
      const svgMarkup = await renderStandaloneSvg(doc, { embedFonts: true });
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const filename = `posterlab-${doc.slug}.svg`;
      triggerFileDownload(blob, filename);
      setStatusMessage(`Downloaded ${filename} (600 × 800 viewBox, self-contained fonts).`);
    } catch {
      setStatusMessage('SVG export failed. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
          returnFocusRef?.current?.focus();
        }
      }}
    >
      <div
        className="dialog-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-dialog-title"
      >
        <div className="dialog-head">
          <h2 id="export-dialog-title" className="dialog-title">
            Export poster
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon"
            aria-label="Close export dialog"
            onClick={() => {
              onClose();
              returnFocusRef?.current?.focus();
            }}
          >
            <CloseIcon />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 15 }}>
          Exports are rendered from a clean isolated artboard without selection handles, viewport
          zoom, or grid overlays.
        </p>

        <div className="export-option">
          <div className="export-option__info">
            <span className="export-option__title">High-res PNG</span>
            <span className="export-option__desc">1800 × 2400 px · posterlab-{doc.slug}.png</span>
          </div>
          <button
            type="button"
            className="pill primary pill--compact"
            disabled={busy !== null}
            onClick={handlePngExport}
          >
            {busy === 'png' ? 'Rendering…' : 'Download PNG'}
          </button>
        </div>

        <div className="export-option">
          <div className="export-option__info">
            <span className="export-option__title">Portable SVG</span>
            <span className="export-option__desc">
              600 × 800 viewBox · embedded fonts · posterlab-{doc.slug}.svg
            </span>
          </div>
          <button
            type="button"
            className="pill pill--compact"
            disabled={busy !== null}
            onClick={handleSvgExport}
          >
            {busy === 'svg' ? 'Building…' : 'Download SVG'}
          </button>
        </div>

        {statusMessage && (
          <p className="caption" role="status" aria-live="polite">
            {statusMessage}
          </p>
        )}
      </div>
    </div>
  );
}
