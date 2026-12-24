'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PRESETS } from '@/lib/presets';
import {
  clearGalleryNavState,
  loadGalleryNavState,
  saveGalleryNavState,
} from '@/lib/storage';
import type { LessonRoute } from '@/lib/types';
import { ArrowUpRightIcon } from './Icons';
import { PosterSvg } from './PosterSvg';

type GalleryFilter = 'all' | LessonRoute;

const FILTERS: { id: GalleryFilter; label: string }[] = [
  { id: 'all', label: 'All 16' },
  { id: 'type', label: 'Type 4' },
  { id: 'form', label: 'Form 4' },
  { id: 'colour', label: 'Colour 4' },
  { id: 'grid', label: 'Grid 4' },
];

export function PresetGallery() {
  const [filter, setFilter] = useState<GalleryFilter>('all');

  // Restore saved filter & scroll position when returning via browser back
  useEffect(() => {
    const saved = loadGalleryNavState();
    if (!saved) return;
    const raf = window.requestAnimationFrame(() => {
      setFilter(saved.filter);
      if (saved.scrollY > 0) {
        window.scrollTo({ top: saved.scrollY, behavior: 'auto' });
      }
      clearGalleryNavState();
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const visiblePresets = useMemo(() => {
    if (filter === 'all') return PRESETS;
    return PRESETS.filter((p) => p.route === filter);
  }, [filter]);

  return (
    <section id="gallery" className="wrap gallery-section" aria-label="Start somewhere">
      <div className="gallery-head">
        <p className="eyebrow">Sixteen editable originals</p>
        <h2 className="section-title">Start somewhere.</h2>

        <div className="gallery-filters" role="group" aria-label="Filter posters by lesson">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="pill pill--compact"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="gallery">
        {visiblePresets.map((preset) => (
          <Link
            key={preset.slug}
            href={preset.url}
            className="gallery-tile"
            data-gallery-slug={preset.slug}
            onClick={() => saveGalleryNavState(filter, window.scrollY)}
          >
            <div className="gallery-tile__media">
              <PosterSvg
                preset={preset}
                className="gallery-tile__svg"
                ariaLabel={`${preset.name} poster preview`}
              />
              <span className="gallery-tile__arrow" aria-hidden="true">
                <ArrowUpRightIcon size={17} />
              </span>
            </div>
            <div className="gallery-tile__meta">
              <span className="gallery-tile__name">{preset.name}</span>
              <span className="caption">{preset.route}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
