'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LESSONS, PRESETS } from '@/lib/presets';
import { ArrowRightIcon } from './Icons';

export function Header() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastSurpriseRef = useRef<string | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleSurpriseMe = () => {
    const candidates = PRESETS.filter((p) => p.slug !== lastSurpriseRef.current);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? PRESETS[0];
    lastSurpriseRef.current = chosen.slug;
    setMenuOpen(false);
    router.push(chosen.url);
  };

  return (
    <>
      <header className={`site-header${scrolled ? ' site-header--scrolled' : ''}`}>
        <div className="wrap site-header__inner">
          <Link href="/" className="wordmark">
            PosterLab.
          </Link>

          <nav className="site-nav" aria-label="Lessons">
            {LESSONS.map((lesson) => (
              <Link key={lesson.route} href={`/${lesson.route}`} className="site-nav__link">
                {lesson.label}
              </Link>
            ))}
          </nav>

          <div className="site-header__actions">
            <button
              type="button"
              className="pill primary"
              onClick={handleSurpriseMe}
            >
              <span className="site-header__surprise-text">Surprise me</span>
            </button>

            <button
              ref={menuBtnRef}
              type="button"
              className="pill mobile-menu-btn"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          className="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Lesson navigation"
        >
          <p className="eyebrow">Lessons</p>
          {LESSONS.map((lesson) => (
            <Link
              key={lesson.route}
              href={`/${lesson.route}`}
              className="mobile-drawer__link"
              onClick={() => setMenuOpen(false)}
            >
              <span>
                <span className="caption" style={{ marginRight: 12 }}>
                  {lesson.number}
                </span>
                {lesson.label}
              </span>
              <ArrowRightIcon size={20} />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
