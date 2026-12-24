# PosterLab

![Node.js 22](https://img.shields.io/badge/Node.js-22-43853D?logo=nodedotjs&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-111827?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Fabric.js 7](https://img.shields.io/badge/Fabric.js-7-D9381E)
![Zustand 5](https://img.shields.io/badge/Zustand-5-443E38)
![Playwright](https://img.shields.io/badge/Playwright-Chromium-2EAD33?logo=playwright&logoColor=white)
[![Next.js CI](https://github.com/BasuGM/Poster-Lab/actions/workflows/nextjs.yml/badge.svg)](https://github.com/BasuGM/Poster-Lab/actions/workflows/nextjs.yml)

**Design is a playground.** PosterLab is a local-first interactive graphic design museum and poster studio built around four foundational visual principles and sixteen editable Swiss, Bauhaus, chromatic, and grid compositions.

- **Play directly on the poster.** Drag, rotate, recolour, morph, explode, and align real editable vector and type layers on a live Fabric.js canvas.
- **Learn four principles by touch.** Explore **Typography**, **Form**, **Colour**, and **Grid** through dedicated signature controls, live design insights, and hold-to-compare baselines.
- **Keep everything offline and portable.** Zero external font or API requests, automatic local drafts with 50-step Undo/Redo, high-resolution `1800×2400` PNG downloads, and self-contained `600×800` SVG exports with embedded WOFF2 fonts.

**Live site:** [basugm.github.io/Poster-Lab](https://basugm.github.io/Poster-Lab/)

![PosterLab home hero showing the monochrome editorial layout, display typography, and interactive draggable poster stack](docs/images/hero.png)

**Home.** Drag, rotate, shuffle, or reset the stacked posters directly on the landing canvas—by pointer or keyboard—or jump straight into any lesson or preset.

## Quick start

Use Node.js 22 or later. All fonts, presets, and interactions are self-hosted and bundled for offline use.

```sh
npm ci
npm run dev
```

Open [PosterLab in development](http://127.0.0.1:3000). Build and preview the static production export locally with:

```sh
npm run build
npm run serve
```

Open [the static preview](http://127.0.0.1:8080/). The build writes a pure static bundle to `out/` with trailing-slash directory indexes for all five routes (`/`, `/type/`, `/form/`, `/colour/`, `/grid/`).

## Screens

![Four principles story panels featuring the pastel Typography panel with an interactive tracking and weight preview](docs/images/stories.png)

**Four Principles, Sixteen Posters.** Four single-pastel editorial story panels introduce **Type**, **Form**, **Colour**, and **Grid** with lightweight interactive inline-SVG micro-demos before you enter the full canvas workspace.

![Filterable sixteen-poster gallery with category chips and art-directed Type presets](docs/images/gallery.png)

**Filterable Preset Gallery.** Browse all 16 original posters or filter by principle (`All 16`, `Type 4`, `Form 4`, `Colour 4`, `Grid 4`). Opening a poster deep-links straight into its studio route, and browser back restores your active filter.

![Type studio editing Helvetica Study with the Quiet to Loud morph slider and live typeface controls](docs/images/studio-type.png)

**01 / Type — Words have shape.** Sweep the **Quiet → Loud** morph slider to modulate weight, scale, and tracking simultaneously; edit poster headlines directly; switch between four bundled variable typefaces (`Inter`, `Archivo`, `Playfair Display`, `Geist Mono`); and auto-fit long copy cleanly.

![Form studio showing Bauhaus 23 with the Explode slider separating geometric layers along radial vectors](docs/images/studio-form.png)

**02 / Form — Everything starts with a shape.** Use the **Assembled → Exploded** slider to separate geometric forms along calibrated radial vectors, add circles, rectangles, or triangles, toggle alignment guides and snapping, and drag, rotate, reorder, or duplicate layers on canvas.

![Colour studio showing Afterglow with the interactive HSL Harmony Wheel and six harmony modes](docs/images/studio-colour.png)

**03 / Colour — Same design, different feeling.** Spin the **Live Harmony Wheel** across six colour harmonies (`Mono`, `Analogous`, `Complementary`, `Triadic`, `Split`, `Tetradic`), lock anchor swatches across shuffles, inspect luminance balance with view-only grayscale mode, and keep caption inks contrast-checked automatically.

![Grid studio showing Swiss Order with active column, row, and baseline construction guides](docs/images/studio-grid.png)

**04 / Grid — Order beneath the surface.** Slide **Chaos → Order** to pull scattered elements onto a live Swiss column-and-row modular grid, adjust columns, rows, margins, and gutters with safe clamping, and toggle or hold `G` at any time to reveal the underlying construction guides.

## Architecture

### Single-source rendering & export pipeline

PosterLab resolves every composition through a single deterministic layout engine (`computeRenderedLayers` in `src/lib/presets.ts`) so inline SVG thumbnails, the interactive Fabric.js v7 stage, print-ready PNGs, and standalone SVGs stay visually consistent.

```mermaid
flowchart LR
    Source["helpers/presets.mjs\n16 authored compositions"] --> Engine["computeRenderedLayers(doc)\nsrc/lib/presets.ts"]
    Math["src/lib/interactions.ts\nmorphRelative · explode\nharmony · order · gridSpans"] --> Engine
    Fonts["public/fonts/*.woff2\n5 self-hosted variable fonts"] --> Engine

    Engine --> SvgThumb["Inline SVG Thumbnails\nPosterSvg.tsx\nHome · Gallery · Preset Rail"]
    Engine --> FabricStage["Live Fabric.js v7 Canvas\nfabric-renderer.ts\nAlphabetic baseline math"]
    Engine --> PngExport["Print PNG Export\n1800 × 2400 px (3×)"]
    Engine --> SvgExport["Portable SVG Export\n600 × 800 viewBox\nXML-escaped + base64 WOFF2"]
```

### Studio state, history & draft persistence

Direct canvas manipulation, inspector sliders, and keyboard shortcuts all flow through a unified Zustand store (`src/store/studioStore.ts`) with gesture coalescing so continuous drags record a single clean Undo entry.

```mermaid
flowchart TD
    Input["User Interaction\nCanvas Drag / Sliders / Shortcuts / Preset Switch"] --> Store["Zustand Studio Store\nsrc/store/studioStore.ts"]
    Store --> Coalesce["Gesture Coalescing\n50-step per-lesson Undo / Redo"]
    Store --> Compare["Hold-to-Compare Overlay\nNon-destructive baseline preview"]
    Store --> Render["Fabric.js Stage Sync\nisSyncingCanvasRef guard"]
    Store --> Debounce["Debounced Draft Writer\nsrc/lib/storage.ts"]
    Debounce --> LocalStorage["Versioned localStorage\nGraceful no-op if storage disabled"]
    LocalStorage --> Restore{"Route Entry Mode"}
    Restore -->|"Bare route (/type)"| AutoRestore["Auto-restore latest valid draft"]
    Restore -->|"Deep link (?preset=slug)"| Banner["Load preset + show Resume draft banner"]
```

### Five-route structure & sixteen presets

```mermaid
flowchart LR
    Home["/  Home\nDraggable Hero · 4 Story Panels · 16-Poster Gallery"]
    Home --> Type["/type\nHelvetica Study · Loud\nEditorial · Compression"]
    Home --> Form["/form\nBauhaus 23 · Orbital\nEquilibrium · Playground"]
    Home --> Colour["/colour\nAfterglow · Chromatic\nDaybreak · Spectrum"]
    Home --> Grid["/grid\nSwiss Order · Modular\nEditorial Grid · Exhibition"]
```

## Stack

| Area | Tools |
| --- | --- |
| Application | Next.js 16 (App Router, `output: 'export'`), React 19, Node.js 22 |
| Language & styling | TypeScript 5, editorial design tokens (`helpers/posterlab.css`, `src/styles/posterlab.css`), CSS transitions with `prefers-reduced-motion` |
| Canvas & vector engine | Fabric.js 7, custom inline SVG renderer, Canvas 2D text measurement |
| State & persistence | Zustand 5, 50-step per-lesson Undo/Redo, debounced versioned `localStorage` |
| Self-hosted typography | `@fontsource-variable/*` WOFF2 bundles (`Instrument Sans`, `Geist Mono`, `Inter`, `Archivo`, `Playfair Display` — SIL OFL 1.1) |
| Testing & delivery | ESLint 9, TypeScript (`tsc --noEmit`), `helpers/check.mjs`, Playwright (Chromium), GitHub Actions, GitHub Pages |

## Project layout

```text
.
├── .github/workflows/     # CI verification (origin + Pages) and GitHub Pages deployment
├── docs/images/           # Showcase screenshots used in this README
├── helpers/               # Starter kit tokens, preset source, interaction math, and validator
├── previews/              # 16 generated SVG previews from `npm run check:kit`
├── public/fonts/          # 5 self-hosted variable WOFF2 font files (zero remote requests)
├── scripts/               # Static export preview server supporting NEXT_PUBLIC_BASE_PATH
├── src/
│   ├── app/               # Five static routes: /, /type, /form, /colour, /grid
│   ├── components/        # Hero, Story Panels, Gallery, StudioWorkspace, Inspectors, ExportDialog
│   ├── lib/               # Preset engine, interactions, grid spans, fonts, SVG/Fabric renderers
│   ├── store/             # Zustand store with per-lesson history and local draft persistence
│   └── styles/            # Editorial design system and responsive desktop/mobile layout CSS
└── tests/                 # End-to-end Playwright suite covering all 16 presets and exports
```

## Verification

```sh
npm run check:kit
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

- **`npm run check:kit`** runs `helpers/check.mjs` to validate preset definitions and interaction helpers and regenerate all 16 `previews/*.svg`.
- **`npm run test:e2e`** serves `out/` on loopback with zero external network requests allowed. It verifies all 16 preset deep links, invalid/cross-lesson slug fallbacks, self-hosted font loading, Hero drag/shuffle/reset/keyboard controls, gallery filter restore, Undo across preset switches, Compare release outside canvas, `1800×2400` PNG export, portable `600×800` SVG export with XML escaping and embedded WOFF2 fonts (checked in a separate viewer tab), `/form` Explode and shape creation, `/colour` swatch locks and grayscale preview, `/grid` `G`-hold guides and value clamping, disabled `localStorage` resilience, `prefers-reduced-motion`, and zero horizontal overflow across desktop, tablet, phone portrait, and phone landscape viewports.

## GitHub Actions and Pages

[Next.js CI](.github/workflows/nextjs.yml) runs kit validation, ESLint, TypeScript checks, static builds, and the full Chromium E2E suite on pushes and pull requests to `main`, verifying both origin-root (`''`) and Pages project-path (`/Poster-Lab`) targets.

[Deploy PosterLab to Pages](.github/workflows/pages.yml) builds `out/` with GitHub Pages’ configured base path and deploys it through the `github-pages` environment on pushes to `main` (and via manual `workflow_dispatch`). Configure the repository under **Settings → Pages → Build and deployment → Source → GitHub Actions**.

To preview the GitHub Pages project-path export locally:

```sh
NEXT_PUBLIC_BASE_PATH=/Poster-Lab npm run build
NEXT_PUBLIC_BASE_PATH=/Poster-Lab npm run serve
```

Open [the project-site preview](http://127.0.0.1:8080/Poster-Lab/). Omit `NEXT_PUBLIC_BASE_PATH` for an origin-root export, or set `POSTERLAB_PORT` to use a different local port.
