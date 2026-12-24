export type LessonRoute = 'type' | 'form' | 'colour' | 'grid';

export type HarmonyMode =
  | 'mono'
  | 'analogous'
  | 'complementary'
  | 'triadic'
  | 'split'
  | 'tetradic';

export type LayerKind = 'rect' | 'circle' | 'text' | 'triangle';

export type TextAlign = 'left' | 'center' | 'right';

export type PosterFontId = 'Inter' | 'Archivo' | 'Playfair Display' | 'Geist Mono';

export interface PosterLayer {
  id: string;
  kind: LayerKind;
  x: number;
  y: number;
  slot: 0 | 1 | 2 | 3;
  fill?: string;
  opacity?: number;
  w?: number;
  h?: number;
  radius?: number;
  angle?: number;
  text?: string;
  size?: number;
  family?: string;
  weight?: number;
  trackingEm?: number;
  lineHeight?: number;
  align?: TextAlign;
  isCaption?: boolean;
  stableIndex: number;
}

export interface ResolvedLayer extends PosterLayer {
  resolvedFill: string;
  resolvedOpacity: number;
  resolvedAngle: number;
  resolvedTrackingEm: number;
  resolvedScale: number;
}

export interface Preset {
  index: number;
  name: string;
  slug: string;
  route: LessonRoute;
  url: string;
  palette: [string, string, string, string];
  layers: PosterLayer[];
}

export interface TypeControlState {
  morph: number;
  headline: string;
  family: PosterFontId;
  weight: number;
  size: number;
  trackingEm: number;
  lineHeight: number;
  rotation: number;
  align: TextAlign;
  inkColor: string;
  paperColor: string;
  /** True once user manually edits typography fields directly instead of pure authored defaults */
  customEdited: boolean;
}

export interface FormControlState {
  explode: number;
  selectedId: string | null;
  showGuides: boolean;
  snapEnabled: boolean;
  nextStableIndex: number;
}

export interface ColourControlState {
  hasEdited: boolean;
  mode: HarmonyMode;
  hue: number;
  saturation: number;
  lightness: number;
  locks: [boolean, boolean, boolean, boolean];
  grayscale: boolean;
  selectedSlot: 0 | 1 | 2 | 3;
}

export interface GridControlState {
  order: number;
  columns: number;
  rows: number;
  margin: number;
  gutter: number;
  baseline: number;
  align: TextAlign;
  showGuides: boolean;
  hasEditedGrid: boolean;
}

export interface PosterDocument {
  slug: string;
  route: LessonRoute;
  palette: [string, string, string, string];
  layers: PosterLayer[];
  type: TypeControlState;
  form: FormControlState;
  colour: ColourControlState;
  grid: GridControlState;
}

export interface LessonMeta {
  route: LessonRoute;
  number: string;
  label: string;
  eyebrow: string;
  title: string;
  premise: string;
  signatureLabel: string;
  themeToken: string;
  themeHex: string;
}
