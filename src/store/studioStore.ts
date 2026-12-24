'use client';

import { create } from 'zustand';
import { clampFontWeight, POSTER_FONT_LIST } from '@/lib/fonts';
import { CONTROL_INSIGHTS, DEFAULT_INSIGHTS } from '@/lib/insights';
import { HARMONY_MODES, harmony, hexToHsl, safeTracks } from '@/lib/interactions';
import {
  createInitialDocument,
  getPresetBySlug,
  getPresetsByRoute,
  PRESETS,
  resolvePresetForRoute,
} from '@/lib/presets';
import { loadDraftForSlug, loadLastDraftForRoute, saveDraftForDoc } from '@/lib/storage';
import type { HarmonyMode, LessonRoute, PosterDocument, TextAlign } from '@/lib/types';

const MAX_HISTORY = 50;

function cloneDoc(doc: PosterDocument): PosterDocument {
  return {
    ...doc,
    palette: [...doc.palette] as [string, string, string, string],
    layers: doc.layers.map((l) => ({ ...l })),
    type: { ...doc.type },
    form: { ...doc.form },
    colour: {
      ...doc.colour,
      locks: [...doc.colour.locks] as [boolean, boolean, boolean, boolean],
    },
    grid: { ...doc.grid },
  };
}

function docsEqual(a: PosterDocument, b: PosterDocument): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

const saveTimers: Partial<Record<LessonRoute, number>> = {};

function scheduleDraftSave(doc: PosterDocument): void {
  if (typeof window === 'undefined') return;
  const route = doc.route;
  if (saveTimers[route]) {
    window.clearTimeout(saveTimers[route]);
  }
  saveTimers[route] = window.setTimeout(() => {
    saveDraftForDoc(doc);
    delete saveTimers[route];
  }, 350);
}

interface LessonSession {
  initialized: boolean;
  doc: PosterDocument;
  past: PosterDocument[];
  future: PosterDocument[];
  gestureBase: PosterDocument | null;
  pendingResumeDraft: PosterDocument | null;
  insight: string;
}

function makeDefaultSession(route: LessonRoute): LessonSession {
  const first = getPresetsByRoute(route)[0] ?? PRESETS[0];
  return {
    initialized: false,
    doc: createInitialDocument(first),
    past: [],
    future: [],
    gestureBase: null,
    pendingResumeDraft: null,
    insight: DEFAULT_INSIGHTS[route],
  };
}

interface StudioState {
  sessions: Record<LessonRoute, LessonSession>;
  initLesson: (route: LessonRoute, requestedSlug: string | null) => void;
  selectPreset: (route: LessonRoute, slug: string) => void;
  resumeDraft: (route: LessonRoute) => void;
  dismissResumeDraft: (route: LessonRoute) => void;
  beginGesture: (route: LessonRoute) => void;
  previewUpdate: (
    route: LessonRoute,
    updater: (doc: PosterDocument) => PosterDocument,
    insight?: string
  ) => void;
  commitGesture: (route: LessonRoute, insight?: string) => void;
  commitUpdate: (
    route: LessonRoute,
    updater: (doc: PosterDocument) => PosterDocument,
    insight?: string
  ) => void;
  undo: (route: LessonRoute) => void;
  redo: (route: LessonRoute) => void;
  resetPreset: (route: LessonRoute) => void;
  randomiseLesson: (route: LessonRoute) => void;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  sessions: {
    type: makeDefaultSession('type'),
    form: makeDefaultSession('form'),
    colour: makeDefaultSession('colour'),
    grid: makeDefaultSession('grid'),
  },

  initLesson: (route, requestedSlug) => {
    set((state) => {
      const current = state.sessions[route];

      if (requestedSlug) {
        const preset = resolvePresetForRoute(route, requestedSlug);
        const original = createInitialDocument(preset);
        const savedDraft = loadDraftForSlug(preset.slug);
        const hasDistinctDraft =
          savedDraft && savedDraft.route === route && !docsEqual(savedDraft, original);

        // Avoid blowing away history if already initialized on same slug without navigation change
        if (current.initialized && current.doc.slug === preset.slug && !hasDistinctDraft) {
          return state;
        }

        return {
          sessions: {
            ...state.sessions,
            [route]: {
              initialized: true,
              doc: original,
              past: [],
              future: [],
              gestureBase: null,
              pendingResumeDraft: hasDistinctDraft ? savedDraft : null,
              insight: DEFAULT_INSIGHTS[route],
            },
          },
        };
      }

      // Bare route: restore last valid draft if present, otherwise first preset
      const lastDraft = loadLastDraftForRoute(route);
      const firstPreset = getPresetsByRoute(route)[0];
      const doc = lastDraft ?? createInitialDocument(firstPreset);

      return {
        sessions: {
          ...state.sessions,
          [route]: {
            initialized: true,
            doc,
            past: [],
            future: [],
            gestureBase: null,
            pendingResumeDraft: null,
            insight: DEFAULT_INSIGHTS[route],
          },
        },
      };
    });
  },

  selectPreset: (route, slug) => {
    const preset = resolvePresetForRoute(route, slug);
    const nextDoc = createInitialDocument(preset);
    const savedDraft = loadDraftForSlug(preset.slug);
    const hasDistinctDraft =
      savedDraft && savedDraft.route === route && !docsEqual(savedDraft, nextDoc);

    set((state) => {
      const session = state.sessions[route];
      if (session.doc.slug === nextDoc.slug && docsEqual(session.doc, nextDoc)) {
        return state;
      }
      const past = [...session.past, cloneDoc(session.doc)].slice(-MAX_HISTORY);
      scheduleDraftSave(nextDoc);
      return {
        sessions: {
          ...state.sessions,
          [route]: {
            ...session,
            doc: nextDoc,
            past,
            future: [],
            gestureBase: null,
            pendingResumeDraft: hasDistinctDraft ? savedDraft : null,
            insight: CONTROL_INSIGHTS.preset,
          },
        },
      };
    });
  },

  resumeDraft: (route) => {
    set((state) => {
      const session = state.sessions[route];
      if (!session.pendingResumeDraft) return state;
      const past = [...session.past, cloneDoc(session.doc)].slice(-MAX_HISTORY);
      const resumed = cloneDoc(session.pendingResumeDraft);
      scheduleDraftSave(resumed);
      return {
        sessions: {
          ...state.sessions,
          [route]: {
            ...session,
            doc: resumed,
            past,
            future: [],
            pendingResumeDraft: null,
            insight: 'Restored your saved local draft.',
          },
        },
      };
    });
  },

  dismissResumeDraft: (route) => {
    set((state) => ({
      sessions: {
        ...state.sessions,
        [route]: {
          ...state.sessions[route],
          pendingResumeDraft: null,
        },
      },
    }));
  },

  beginGesture: (route) => {
    set((state) => {
      const session = state.sessions[route];
      if (session.gestureBase) return state;
      return {
        sessions: {
          ...state.sessions,
          [route]: {
            ...session,
            gestureBase: cloneDoc(session.doc),
          },
        },
      };
    });
  },

  previewUpdate: (route, updater, insight) => {
    set((state) => {
      const session = state.sessions[route];
      const nextDoc = updater(cloneDoc(session.doc));
      return {
        sessions: {
          ...state.sessions,
          [route]: {
            ...session,
            doc: nextDoc,
            insight: insight ?? session.insight,
          },
        },
      };
    });
  },

  commitGesture: (route, insight) => {
    set((state) => {
      const session = state.sessions[route];
      const base = session.gestureBase;
      if (!base) {
        scheduleDraftSave(session.doc);
        return state;
      }
      if (docsEqual(base, session.doc)) {
        return {
          sessions: {
            ...state.sessions,
            [route]: {
              ...session,
              gestureBase: null,
            },
          },
        };
      }
      const past = [...session.past, base].slice(-MAX_HISTORY);
      scheduleDraftSave(session.doc);
      return {
        sessions: {
          ...state.sessions,
          [route]: {
            ...session,
            past,
            future: [],
            gestureBase: null,
            pendingResumeDraft: null,
            insight: insight ?? session.insight,
          },
        },
      };
    });
  },

  commitUpdate: (route, updater, insight) => {
    set((state) => {
      const session = state.sessions[route];
      const snapshot = cloneDoc(session.doc);
      const nextDoc = updater(cloneDoc(session.doc));
      if (docsEqual(snapshot, nextDoc)) return state;
      const past = [...session.past, snapshot].slice(-MAX_HISTORY);
      scheduleDraftSave(nextDoc);
      return {
        sessions: {
          ...state.sessions,
          [route]: {
            ...session,
            doc: nextDoc,
            past,
            future: [],
            gestureBase: null,
            pendingResumeDraft: null,
            insight: insight ?? session.insight,
          },
        },
      };
    });
  },

  undo: (route) => {
    set((state) => {
      const session = state.sessions[route];
      if (session.past.length === 0) return state;
      const previous = session.past[session.past.length - 1];
      const past = session.past.slice(0, -1);
      const future = [cloneDoc(session.doc), ...session.future].slice(0, MAX_HISTORY);
      scheduleDraftSave(previous);
      return {
        sessions: {
          ...state.sessions,
          [route]: {
            ...session,
            doc: cloneDoc(previous),
            past,
            future,
            gestureBase: null,
          },
        },
      };
    });
  },

  redo: (route) => {
    set((state) => {
      const session = state.sessions[route];
      if (session.future.length === 0) return state;
      const next = session.future[0];
      const future = session.future.slice(1);
      const past = [...session.past, cloneDoc(session.doc)].slice(-MAX_HISTORY);
      scheduleDraftSave(next);
      return {
        sessions: {
          ...state.sessions,
          [route]: {
            ...session,
            doc: cloneDoc(next),
            past,
            future,
            gestureBase: null,
          },
        },
      };
    });
  },

  resetPreset: (route) => {
    const session = get().sessions[route];
    const preset = getPresetBySlug(session.doc.slug) ?? getPresetsByRoute(route)[0];
    const fresh = createInitialDocument(preset);
    get().commitUpdate(route, () => fresh, CONTROL_INSIGHTS.reset);
  },

  randomiseLesson: (route) => {
    get().commitUpdate(
      route,
      (doc) => {
        if (route === 'type') {
          const randFont = POSTER_FONT_LIST[Math.floor(Math.random() * POSTER_FONT_LIST.length)];
          const randMorph = Number((0.12 + Math.random() * 0.84).toFixed(2));
          const aligns: TextAlign[] = ['left', 'center', 'right'];
          const curatedPairs: [string, string][] = [
            ['#ffe22f', '#101010'],
            ['#f4381b', '#141212'],
            ['#f6e9d8', '#1f2240'],
            ['#231d54', '#e2ff52'],
            ['#133c36', '#f1facf'],
            ['#eafe71', '#171717'],
            ['#faf5eb', '#f33f1c'],
            ['#1925a9', '#fbe05e'],
          ];
          const [paper, ink] = curatedPairs[Math.floor(Math.random() * curatedPairs.length)];
          const randWeight = clampFontWeight(
            randFont.id,
            Math.round((randFont.minWeight + Math.random() * (randFont.maxWeight - randFont.minWeight)) / 50) * 50
          );
          doc.type = {
            ...doc.type,
            morph: randMorph,
            family: randFont.id,
            weight: randWeight,
            trackingEm: Number((-0.05 + Math.random() * 0.16).toFixed(3)),
            rotation: Math.round(-8 + Math.random() * 16),
            align: aligns[Math.floor(Math.random() * aligns.length)],
            paperColor: paper,
            inkColor: ink,
            customEdited: true,
          };
          return doc;
        }

        if (route === 'form') {
          const randExplode = Number((0.18 + Math.random() * 0.72).toFixed(2));
          // Shuffle artwork colours across palette slots 1..3
          const shifted = [doc.palette[0], doc.palette[2], doc.palette[3], doc.palette[1]] as [
            string,
            string,
            string,
            string,
          ];
          doc.palette = shifted;
          doc.form = {
            ...doc.form,
            explode: randExplode,
          };
          return doc;
        }

        if (route === 'colour') {
          const modeObj = HARMONY_MODES[Math.floor(Math.random() * HARMONY_MODES.length)];
          const mode: HarmonyMode = modeObj.id;
          const hue = Math.floor(Math.random() * 360);
          const saturation = 58 + Math.floor(Math.random() * 34);
          const lightness = 42 + Math.floor(Math.random() * 20);
          const lockValues = doc.colour.locks.map((locked, i) => (locked ? doc.palette[i] : undefined));
          const nextPalette = harmony(mode, hue, saturation, lightness, lockValues);
          doc.palette = nextPalette;
          const derived = hexToHsl(nextPalette[1]);
          doc.colour = {
            ...doc.colour,
            hasEdited: true,
            mode,
            hue,
            saturation,
            lightness: derived.l || lightness,
          };
          return doc;
        }

        // grid
        const cols = 3 + Math.floor(Math.random() * 6);
        const rows = 4 + Math.floor(Math.random() * 6);
        const margin = 24 + Math.floor(Math.random() * 5) * 12;
        const gutter = 8 + Math.floor(Math.random() * 4) * 8;
        const baseline = [8, 12, 16, 20][Math.floor(Math.random() * 4)];
        const aligns: TextAlign[] = ['left', 'center', 'right'];
        const clampedX = safeTracks(600, cols, margin, gutter, 16);
        doc.grid = {
          ...doc.grid,
          columns: clampedX.count,
          rows,
          margin: clampedX.margin,
          gutter: clampedX.gap,
          baseline,
          align: aligns[Math.floor(Math.random() * aligns.length)],
          order: Number((0.45 + Math.random() * 0.55).toFixed(2)),
          hasEditedGrid: true,
        };
        return doc;
      },
      CONTROL_INSIGHTS.randomise
    );
  },
}));
