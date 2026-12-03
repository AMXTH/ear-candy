import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { step, type Skill } from './adaptive';
import { schedule, type ReviewItem } from './review';

export type LearnMode = 'listen' | 'write' | 'both';
export type Settings = { reverb: number; keyFinish: 'ivory' | 'black'; ghToken: string; unlockAll: boolean; surface: 'charcoal' | 'milk' };
export type SavedPiece = { id: string; title: string; at: number; score: unknown };
export type LessonRecord = { best: number; done: boolean };

export const PASS = 0.7;

export type AppState = {
  learnMode: LearnMode;
  onboarded: boolean;
  skills: Record<string, Skill>;
  lessons: Record<string, LessonRecord>;
  reviews: ReviewItem[];
  settings: Settings;
  pieces: SavedPiece[];
  streak: { days: number; last: string };
};

type Actions = {
  recordAnswer(game: string, level: number, seed: number, correct: boolean, maxLevel?: number): void;
  completeLesson(id: string, score: number): void;
  setSetting<K extends keyof Settings>(k: K, v: Settings[K]): void;
  setLearnMode(m: LearnMode): void;
  savePiece(p: SavedPiece): void;
  deletePiece(id: string): void;
  touchStreak(today: string): void;
  reset(): void;
};

export const DEFAULTS: AppState = {
  learnMode: 'listen',
  onboarded: false,
  skills: {},
  lessons: {},
  reviews: [],
  settings: { reverb: 0, keyFinish: 'ivory', ghToken: '', unlockAll: false, surface: 'charcoal' },
  pieces: [],
  streak: { days: 0, last: '' },
};

/** localStorage that never throws (private mode, quota) and falls back to memory. */
const mem = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k) ?? mem.get(k) ?? null;
    } catch {
      return mem.get(k) ?? null;
    }
  },
  setItem: (k, v) => {
    mem.set(k, v);
    try {
      localStorage.setItem(k, v);
    } catch {
      /* memory only */
    }
  },
  removeItem: (k) => {
    mem.delete(k);
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  },
};

/** JSON storage that treats unparseable data as empty. */
const jsonStorage = createJSONStorage(() => ({
  ...safeStorage,
  getItem: (k: string) => {
    const raw = safeStorage.getItem(k) as string | null;
    if (raw == null) return null;
    try {
      JSON.parse(raw);
      return raw;
    } catch {
      return null;
    }
  },
}));

const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export const useApp = create<AppState & Actions>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      recordAnswer(game, level, seed, correct, maxLevel = 8) {
        set((s) => {
          const prev = s.skills[game] ?? { level: 1, recent: [] };
          const skills = { ...s.skills, [game]: step(prev, correct, maxLevel) };
          const key = `${game}:${level}:${seed}`;
          const existing = s.reviews.find((r) => r.key === key);
          let reviews = s.reviews;
          if (existing) reviews = s.reviews.map((r) => (r.key === key ? schedule(r, correct, Date.now()) : r));
          else if (!correct) reviews = [...s.reviews, { key, game, level, seed, box: 0 as const, due: Date.now() }].slice(-200);
          return { skills, reviews };
        });
      },
      completeLesson(id, score) {
        set((s) => {
          const prev = s.lessons[id];
          const best = Math.max(prev?.best ?? 0, score);
          return { lessons: { ...s.lessons, [id]: { best, done: best >= PASS } } };
        });
      },
      setSetting(k, v) {
        set((s) => ({ settings: { ...s.settings, [k]: v } }));
      },
      setLearnMode(m) {
        set({ learnMode: m, onboarded: true });
      },
      savePiece(p) {
        set((s) => ({ pieces: [p, ...s.pieces.filter((x) => x.id !== p.id)] }));
      },
      deletePiece(id) {
        set((s) => ({ pieces: s.pieces.filter((x) => x.id !== id) }));
      },
      touchStreak(today) {
        set((s) => {
          if (s.streak.last === today) return {};
          const d = s.streak.last ? dayDiff(s.streak.last, today) : 99;
          return { streak: { days: d === 1 ? s.streak.days + 1 : 1, last: today } };
        });
      },
      reset() {
        set({ ...DEFAULTS });
      },
    }),
    {
      name: 'ec.v1',
      version: 1,
      storage: jsonStorage,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return { ...current, ...p, settings: { ...DEFAULTS.settings, ...(p.settings ?? {}) } };
      },
    },
  ),
);
