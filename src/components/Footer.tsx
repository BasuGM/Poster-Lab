'use client';

import React from 'react';
import Link from 'next/link';
import { LESSONS } from '@/lib/presets';

export function Footer() {
  const scrollToTop = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <footer className="site-footer">
      <div className="wrap site-footer__inner">
        <Link href="/" className="wordmark">
          PosterLab.
        </Link>

        <nav className="site-footer__links" aria-label="Footer lesson links">
          {LESSONS.map((lesson) => (
            <Link key={lesson.route} href={`/${lesson.route}`} className="site-footer__link">
              {lesson.label}
            </Link>
          ))}
        </nav>

        <div className="site-footer__right">
          <span className="caption">Built with Fabric.js</span>
          <button type="button" className="pill pill--compact pill--soft" onClick={scrollToTop}>
            Back to top ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
