import type { LessonRoute, PosterDocument } from './types';

const DRAFTS_KEY = 'posterlab:v1:drafts';
const LAST_PRESET_KEY = 'posterlab:v1:last-preset';
const GALLERY_NAV_KEY = 'posterlab:v1:gallery-nav';

interface DraftEnvelope {
  version: 1;
  updatedAt: number;
  doc: PosterDocument;
}

type DraftMap = Record<string, DraftEnvelope>;
type LastPresetMap = Partial<Record<LessonRoute, string>>;

function readJson<T>(storage: Storage | undefined, key: string): T | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(storage: Storage | undefined, key: string, value: unknown): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function getLocalStorage(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function getSessionStorage(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

function isValidDraftDoc(doc: unknown): doc is PosterDocument {
  if (!doc || typeof doc !== 'object') return false;
  const candidate = doc as Partial<PosterDocument>;
  return (
    typeof candidate.slug === 'string' &&
    typeof candidate.route === 'string' &&
    Array.isArray(candidate.palette) &&
    candidate.palette.length === 4 &&
    Array.isArray(candidate.layers) &&
    Boolean(candidate.type) &&
    Boolean(candidate.form) &&
    Boolean(candidate.colour) &&
    Boolean(candidate.grid)
  );
}

export function loadDraftForSlug(slug: string): PosterDocument | null {
  const map = readJson<DraftMap>(getLocalStorage(), DRAFTS_KEY);
  const entry = map?.[slug];
  if (!entry || entry.version !== 1 || !isValidDraftDoc(entry.doc)) {
    return null;
  }
  return entry.doc;
}

export function saveDraftForDoc(doc: PosterDocument): void {
  const ls = getLocalStorage();
  if (!ls) return;
  const map = readJson<DraftMap>(ls, DRAFTS_KEY) ?? {};
  map[doc.slug] = {
    version: 1,
    updatedAt: Date.now(),
    doc,
  };
  writeJson(ls, DRAFTS_KEY, map);

  const last = readJson<LastPresetMap>(ls, LAST_PRESET_KEY) ?? {};
  last[doc.route] = doc.slug;
  writeJson(ls, LAST_PRESET_KEY, last);
}

export function clearDraftForSlug(slug: string): void {
  const ls = getLocalStorage();
  if (!ls) return;
  const map = readJson<DraftMap>(ls, DRAFTS_KEY);
  if (!map || !(slug in map)) return;
  delete map[slug];
  writeJson(ls, DRAFTS_KEY, map);
}

export function loadLastDraftForRoute(route: LessonRoute): PosterDocument | null {
  const ls = getLocalStorage();
  const last = readJson<LastPresetMap>(ls, LAST_PRESET_KEY);
  const slug = last?.[route];
  if (!slug) return null;
  const draft = loadDraftForSlug(slug);
  if (!draft || draft.route !== route) return null;
  return draft;
}

export interface GalleryNavState {
  filter: 'all' | LessonRoute;
  scrollY: number;
  savedAt: number;
}

export function saveGalleryNavState(filter: 'all' | LessonRoute, scrollY: number): void {
  writeJson(getSessionStorage(), GALLERY_NAV_KEY, {
    filter,
    scrollY,
    savedAt: Date.now(),
  } satisfies GalleryNavState);
}

export function loadGalleryNavState(): GalleryNavState | null {
  const state = readJson<GalleryNavState>(getSessionStorage(), GALLERY_NAV_KEY);
  if (!state) return null;
  // Expire stale nav memory after 30 minutes
  if (Date.now() - state.savedAt > 30 * 60 * 1000) return null;
  return state;
}

export function clearGalleryNavState(): void {
  const ss = getSessionStorage();
  if (!ss) return;
  try {
    ss.removeItem(GALLERY_NAV_KEY);
  } catch {
    // ignore
  }
}
