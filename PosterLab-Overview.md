# PosterLab
## Design is a playground.

A visitor drags a poster, opens it, changes one thing and sees why the composition feels different. Four focused lessons share one editor. The first interaction should take less than ten seconds. All work stays in the browser.

**Start here.** Unpack PosterLab-Kit.zip. Read DESIGN-figma.md for the interface and Visual-QA.md for acceptance. Open Poster-Index.png to see the starting compositions. Run `node helpers/check.mjs` from the kit root with Node 24. This regenerates previews from source, overwriting generated SVGs. Edit the layer data first.

## Five routes

| Route | Lesson | Signature control | Presets in default order |
|---|---|---|---|
| / | Discover | Drag, rotate and shuffle four posters | One from each lesson |
| /type | Words have shape. | Quiet → Loud | Helvetica Study, Loud, Editorial, Compression |
| /form | Everything starts with a shape. | Assembled → Exploded | Bauhaus 23, Orbital, Equilibrium, Playground |
| /colour | Same design. Different feeling. | Live harmony wheel | Afterglow, Chromatic, Daybreak, Spectrum |
| /grid | Order beneath the surface. | Chaos → Order | Swiss Order, Modular, Offset, Exhibition |

Use the supplied URL on each preset, e.g. `/form?preset=orbital`. Unknown or mismatched slugs fall back to the first preset in the current lesson. Read search parameters on the client behind a Suspense boundary for static export. Direct links open the selected original with an explicit Resume option if a draft exists. A bare lesson route restores its last valid draft. Browser back should restore the gallery filter and scroll.

## Home, in reading order

1. **72px sticky header.** PosterLab. wordmark, four lesson links and a black Surprise me pill opening a different random preset. Add a hairline on scroll. Collapse links into a labelled menu on phones.
2. **Hero.** Use a 40/60 split and roughly 680–760px of height on roomy screens. Place the eyebrow “An interactive design playground” above the two-line title “Design is / a playground.” Follow with “Explore typography, colour, shapes and grids through sixteen interactive posters.” Start exploring scrolls to the lessons. Shuffle posters animates to a new arrangement. On the right overlap four 3:4 posters, keeping each identifiable. Start with Helvetica Study, Bauhaus 23, Afterglow and Swiss Order. A small “Drag me” hint disappears on first use. Select brings forward, drag moves, handle rotates. Keep a corner reachable and provide Reset and Open selected. Provide equivalent keyboard actions.
3. **Learn by playing.** Four horizontal panels, each 480–540px tall on desktop, with alternating artwork sides, a numbered eyebrow, title, one line and an Explore link. Use 48px padding, 24px corners and white space between panels. Give each panel one lightweight SVG demonstration. Type on lime changes tracking. Form on lilac separates shapes. Colour on coral switches palettes. Grid on mint reveals guides. Support focus and tap alongside hover. Keep visual effects inside the artwork.
4. **Start somewhere.** Filter pills All 16, Type 4, Form 4, Colour 4 and Grid 4. Show 4/3/2 columns across desktop/tablet/phone. Use 3:4 previews, name and category below, no card frame. Reveal the circular open arrow on hover and focus. Whole tile is a link.
5. **Footer.** Hairline, wordmark, lessons, Built with Fabric.js and Back to top. Include GitHub only if a real repository URL exists.

## Shared studio

Use a 64px toolbar with Home, lesson switcher, Undo, Redo and Export. On desktop use 200px / flexible / 300px columns. Left rail holds the lesson premise, four preset thumbnails and Randomise. Centre the poster on #f7f7f5 with Fit, zoom, hold-to-compare, Reset and Fullscreen below. Use a black outline for the current thumbnail. The white inspector has 24px padding, the signature control first, then labelled groups with hairlines. Match slider and numeric inputs. Explain the active decision in one short sentence. Example — “A wider gutter makes the columns read as separate groups.”

On narrow screens retain the toolbar, a horizontal preset strip, fitted poster, signature control and bottom sheet with collapsed, half and expanded states. Keep the active adjustment and its effect visible together. Use safe-area insets, scrollable sheet contents and an explicit close button. Preserve page scrolling outside drag handles. Never shrink the desktop rails onto a phone.

### Type
Double-click or tap Edit headline. Include family, weight, size, tracking, line height, rotation, alignment, ink and paper. Group repeated words for Loud and Compression. Apply morph to the group about its centre. Keep small captions fixed. Measure loaded fonts and fit long edits before drawing. Intentional overlap in Compression is part of the design. Use a true variable display face for the continuous weight axis or limit the range to available weights.

### Form
Select, drag, rotate, resize, recolour, change opacity, duplicate, delete, reorder and add a circle, rectangle or triangle. Show dimensions during transforms. Offer guides and snapping. Explode uses stable per-object indices. Commit direct manipulation as a new base pose and reset the explode slider, keeping the current appearance. Preserve captions and clip artwork at the paper edge.

### Colour
Keep geometry fixed. Drag the hue handle or use numeric HSL fields. Show monochromatic, analogous, complementary, triadic, split complementary and tetradic modes. Secondary handles follow the chosen offsets. Show four palette slots with locks, shuffle unlocked assignments, copy HEX and a temporary grayscale preview. Start with authored colours until the first edit. Retain readable captions by choosing contrasting ink. Locks survive wheel edits. Grayscale is view-only.

### Grid
Anchor headline, supporting type and artwork to column/row spans using the source design as a reference. Define explicit spans per preset before implementing reflow. Adjust rows, columns, margins, gutters, baseline and alignment. Clamp invalid combinations before computing tracks. Snap the text baseline separately. Order interpolates toward the newly computed aligned positions. Hold G or use a toggle to reveal construction lines. Ignore shortcuts while typing. Guides never appear in the export.

## Implementation notes

Use static Next.js App Router, TypeScript, Fabric.js loaded client-side, CSS and a small store such as Zustand. No server, accounts, uploads, remote font requests or additional routes. Target an 8 GB M1 Air. Reuse a single editor component and keep one active Fabric canvas. Use SVG thumbnails and previews elsewhere. Dispose listeners, canvas and pending frames on unmount. Cap interactive pixel density at 2×. Resize through a viewport transform, keeping authored coordinates unchanged.

| Included file | Contract |
|---|---|
| helpers/presets.mjs | Ordered layers on 600 × 800 paper. Palette slot 0 is background. Rectangles and circles use centres. Text x/y is left alphabetic baseline. Angles in degrees. Final two text layers are fixed labels. |
| helpers/interactions.mjs | Pure math. Sliders use 0–1. Morph returns relative scale, tracking in em and offsets. Explode and order accept centre poses. Tracks returns starts and widths. Harmony returns four HEX values with optional locks by slot. |
| helpers/posterlab.css | Import once. Connect local fonts and set each story’s --theme. Add component styles, alternating columns and mobile sheet behaviour. |
| helpers/check.mjs | Dependency-free smoke tests and source-to-SVG generator. Builds previews for the original three layer kinds only. |
| previews/ and Poster-Index.png | Starting illustrations and alphabetical contact sheet. The PNG is a reference snapshot. |

Build a typed adapter or port the helpers to TypeScript. Instantiate editable objects from layer data. Convert text baselines using measured ascent and Fabric text metrics. Set explicit origins. Wait for fonts before measuring. The SVGs use generic fonts and are starting references. Regenerate with matching production families and weights after art direction. Convert tracking from em to thousandths of an em for Fabric charSpacing. Always sample from the immutable base pose during scrubbing to avoid drift. Preserve authored poses on load. Calibrate morph relative to its starting value. Grid defaults to Order and Form to Assembled.

Keep transient pointer moves outside React renders. Commit one history entry per gesture, including reset, randomise and preset changes. Retain 50 snapshots per lesson, clear redo on divergent edits and debounce versioned localStorage writes. Recover gracefully from unavailable storage. Compare temporarily shows the original without changing state. Restore on pointer release, cancellation or window blur.

Export the current poster at 1800 × 2400 PNG and 600 × 800 viewBox SVG from an isolated artboard. Exclude selection handles, grid overlays, viewport transforms and UI. Embed fonts if licensing permits or outline text for portable SVG. Verify output in a second viewer. Use filenames like posterlab-orbital.png. Free temporary export resources immediately.
