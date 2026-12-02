import type { Judgement, Phase, Round } from './types';

export type PlanItem = { game: string; range: [number, number]; guided: boolean; seed?: number };

export type RunState = {
  phase: Phase | 'idle';
  items: PlanItem[];
  index: number; // index into items
  total: number; // scored rounds
  lives: number | null;
  streak: number;
  best: number;
  multiplier: number;
  score: number;
  judged: boolean;
  history: { round?: Round; judgement: Judgement; item: PlanItem }[];
};

export type RunAction =
  | { type: 'start'; items: PlanItem[]; lives?: number; demo?: boolean }
  | { type: 'judged'; j: Judgement; round?: Round }
  | { type: 'next' }
  | { type: 'finish' };

export const initialRun: RunState = {
  phase: 'idle', items: [], index: 0, total: 0, lives: null, streak: 0, best: 0, multiplier: 1, score: 0, judged: false, history: [],
};

const phaseAt = (items: PlanItem[], i: number): Phase => (i >= items.length ? 'review' : items[i].guided ? 'guided' : 'scored');

export function runnerReducer(s: RunState, a: RunAction): RunState {
  switch (a.type) {
    case 'start':
      return {
        ...initialRun,
        items: a.items,
        total: a.items.filter((i) => !i.guided).length,
        lives: a.lives ?? null,
        phase: a.demo ? 'demo' : phaseAt(a.items, 0),
      };
    case 'judged': {
      if (s.judged || s.phase === 'review' || s.phase === 'idle' || s.phase === 'demo') return s;
      if (s.phase === 'guided') return { ...s, judged: true };
      const item = s.items[s.index];
      if (a.j.correct) {
        const streak = s.streak + 1;
        const multiplier = Math.min(4, 1 + Math.floor(streak / 3));
        return {
          ...s, judged: true, streak, best: Math.max(s.best, streak), multiplier,
          score: s.score + Math.round(100 * a.j.score * s.multiplier),
          history: [...s.history, { round: a.round, judgement: a.j, item }],
        };
      }
      return {
        ...s, judged: true, streak: 0, multiplier: 1,
        score: s.score + Math.round(25 * a.j.score),
        lives: s.lives === null ? null : Math.max(0, s.lives - 1),
        history: [...s.history, { round: a.round, judgement: a.j, item }],
      };
    }
    case 'next': {
      if (s.phase === 'demo') return { ...s, phase: phaseAt(s.items, 0), judged: false };
      if (!s.judged) return s;
      const index = s.index + 1;
      const out = s.lives === 0 || index >= s.items.length;
      return { ...s, index, judged: false, phase: out ? 'review' : phaseAt(s.items, index) };
    }
    case 'finish':
      return { ...s, phase: 'review' };
  }
}

export function accuracy(s: RunState): number {
  if (s.history.length === 0) return 0;
  const sum = s.history.reduce((a, h) => a + (h.judgement.correct ? Math.max(h.judgement.score, 0.75) : h.judgement.score * 0.5), 0);
  // Lesson score: correct answers weigh fully; missed rounds not played (lives out) count as 0.
  return Math.min(1, sum / Math.max(s.total, s.history.length));
}
