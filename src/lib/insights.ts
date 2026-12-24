import type { LessonRoute } from './types';

export const DEFAULT_INSIGHTS: Record<LessonRoute, string> = {
  type: 'Drag Quiet → Loud or double-click the headline to see how weight and spacing reshape the voice.',
  form: 'Drag any shape directly or pull Assembled → Exploded to feel tension and negative space.',
  colour: 'Spin the harmony wheel or lock an anchor colour to change mood without moving a single shape.',
  grid: 'Slide Chaos → Order or hold G to reveal the invisible column tracks and baselines.',
};

export const CONTROL_INSIGHTS = {
  // Type
  morphQuiet: 'Lighter weight and wider tracking give the letterforms room to breathe.',
  morphMid: 'Balanced weight and natural spacing keep the poster poised and legible.',
  morphLoud: 'Heavier strokes, tighter tracking and negative tilt turn typography into impact.',
  family: 'Switching typeface changes the emotional era before a single word changes.',
  weight: 'Modulating weight shifts visual loudness while keeping the layout footprint steady.',
  size: 'Larger display scale turns letters from reading copy into architectural form.',
  tracking: 'Tighter tracking binds letters into a single silhouette; looser tracking slows the eye.',
  lineHeight: 'Compressed leading locks stacked lines into a dense block; open leading separates ideas.',
  rotation: 'A subtle diagonal slant injects kinetic motion into a static Swiss grid.',
  align: 'Changing alignment shifts where the eye enters and anchors the negative space.',
  ink: 'Foreground ink contrast sets how forcefully the headline commands the paper.',
  paper: 'Changing the paper ground alters temperature across the entire poster at once.',
  headline: 'Longer edits auto-scale to respect the poster margins without breaking rhythm.',

  // Form
  explodeAssembled: 'Assembled forms read as one unified emblem with shared visual gravity.',
  explodeMid: 'Separating shapes along radial vectors reveals how each piece balances the whole.',
  explodeFull: 'Full dispersion turns a compact composition into an open constellation of parts.',
  formDrag: 'Moving one shape changes the counterweight of every negative space around it.',
  formAdd: 'Introducing a new primitive shifts focal weight and creates fresh figure-ground tension.',
  formDuplicate: 'Repetition turns an isolated form into a visual rhythm.',
  formDelete: 'Removing an element often strengthens the hierarchy of what remains.',
  formOpacity: 'Lowering opacity lets overlapping shapes blend into secondary tones.',
  formReorder: 'Changing layer order rewrites depth and decides which form commands the foreground.',
  formColor: 'Recolouring a single shape redirects visual priority without changing geometry.',

  // Colour
  wheel: 'Rotating the primary hue preserves harmonic relationships while shifting emotional climate.',
  harmonyMode: 'Each harmony geometry balances calm similarity against complementary contrast.',
  saturation: 'Higher chroma energises the poster; muted saturation reads calm and archival.',
  lightness: 'Value contrast between paper and ink carries readability more than hue alone.',
  lock: 'Locking a swatch anchors the palette while unlocked slots adapt around it.',
  shuffle: 'Reassigning palette roles alters hierarchy even when the exact same four colours remain.',
  grayscale: 'Grayscale strips hue away so you can test pure tonal contrast at a glance.',

  // Grid
  orderChaos: 'Without a shared grid, every element competes independently for attention.',
  orderMid: 'As elements pull toward shared tracks, hidden visual alignments begin to emerge.',
  orderFull: 'Snapping typography and form onto one grid turns separate parts into a Swiss system.',
  columns: 'More columns increase layout precision; fewer columns create bolder, simpler divisions.',
  rows: 'Row subdivisions establish vertical tempo from headline down to the bottom margin.',
  margin: 'Generous margins frame the composition like a gallery mat around a print.',
  gutter: 'A wider gutter makes the columns read as separate groups.',
  baseline: 'Snapping type to a baseline grid keeps uneven sizes aligned to one vertical pulse.',
  gridAlign: 'Shifting column alignment changes whether energy pulls left, centers, or anchors right.',
  guides: 'Construction lines expose the invisible scaffolding beneath every calm layout.',

  // Shared
  reset: 'Returned to the original authored composition.',
  randomise: 'A fresh combination lets you discover unexpected balances quickly.',
  preset: 'Every preset starts from a deliberate proportion you can dissect and reshape.',
} as const;
