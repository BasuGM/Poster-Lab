# Build PosterLab

Unpack PosterLab-Kit.zip and read PosterLab-Overview.md for behaviour, DESIGN-figma.md for the UI and Visual-QA.md for acceptance. Inspect Poster-Index.png and previews/ before coding. Use helpers/posterlab.css, helpers/presets.mjs and helpers/interactions.mjs as starting implementation. Run node helpers/check.mjs under Node 24 from the kit root. It regenerates previews, so make artwork changes in the source. Preserve unrelated project files.

Build the complete static Next.js App Router experience in TypeScript and Fabric.js with exactly five routes and all 16 editable presets. Work through implementation and verification. Keep it local-first and lightweight for an 8 GB M1 Air.

**Visual polish is a release requirement.** Spend time on spacing, padding, font loading, kerning, line breaks, optical centring and animation timing. Use the supplied monochrome frame, single pastel story panels, pill actions and circular icon controls. Hold the 1280px content width, 48/24px gutters, 96px section rhythm, 48px panel padding and 24px gaps. Match the 86px and 64px light display styles. Use licensed figmaSans and figmaMono if supplied, otherwise self-host Instrument Sans and Geist Mono. Give the poster artwork its own deliberate type choices. Refine every composition at thumbnail and export sizes.

1. Build the draggable hero and /type as a complete first pass. Load fonts before measuring text. Check desktop and phone screenshots, fix misalignment and verify direct manipulation before reusing the workspace.
2. Finish the four interactive homepage panels and filterable gallery. Build /form, /colour and /grid with Explode, Live Harmony Wheel and Chaos to Order. Use real editable layer objects and connect every visible control. Keep gestures immediate. Use short transitions for state changes, with reduced-motion support.
3. Complete history, local drafts, compare, responsive sheets, keyboard access and clean PNG/SVG export. Test each lesson and all 16 links. Compare the gallery, live canvas and exported artwork.
4. Run production build, type checks, lint, helper checks and browser QA from Visual-QA.md. Inspect screenshots, correct visible defects and rerun affected checks. Report run commands, results, font substitutions and remaining limitations. Do not claim untested behaviour.
