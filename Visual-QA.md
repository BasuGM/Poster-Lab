# PosterLab visual acceptance

Review screenshots at 1440 × 900, 1280 × 800, 1024 × 768, 390 × 844 and 360 × 740. Capture the hero and a lesson before duplicating the pattern. Repeat after fonts load. Test keyboard, pointer and touch.

- [ ] Match DESIGN-figma.md. White canvas, black type, no grey body copy, no faux shadows or glass. Each panel has a single pastel surface. Only the artwork introduces other colours.
- [ ] Check 1280px content maximum, 48/24px gutters, 96px section rhythm, 24px gaps and 48px desktop panel padding. Check optical alignment of type against artwork, including overshoots.
- [ ] Desktop display 86px/1 with −.02em tracking. Section heads 64px/1.1 with −.015em. Phone display 48–56px. No orphan punctuation or cropped descenders. Mono only for uppercase labels and captions.
- [ ] Check all 16 originals side by side with the gallery and exported files. Look for baseline drift, fallback fonts, cropped captions, misplaced centres or altered overlaps. Test long headlines and each signature control at 0%, 50%, 100% where applicable.
- [ ] Hover scales only the poster to 1.025 over 220ms. Buttons 150ms, preset fade 250ms, section entrance 350ms, reset 400ms, shuffle 500ms and initial settle 600ms. Drag and scrub follow input immediately. Reduced motion skips JS and CSS transitions.
- [ ] Tab order is predictable. Visible focus, named icons, 44px targets, Escape to dismiss, focus return and keyboard alternatives to dragging. Never intercept text-edit shortcuts. No hover-only instructions.
- [ ] Check phone portrait and landscape, safe areas, soft keyboard, sheet heights and narrow laptop fit. No horizontal page overflow or hidden export button.
- [ ] Check all deep links on a fresh static server. Test invalid preset, repeated shuffle, lock preservation, compare release outside canvas, undo after changing preset, reload, disabled storage and repeated navigation.
- [ ] Verify no extra canvas or animation loops accumulate. Test static production build, type checking and lint. Record actual test results, remaining issues and any metrics that were not measured.
