import type { Rng } from '../../music/rng';
import type { NoteEvent } from '../../audio/engine';
import type { Judgement, Round } from '../core/types';
import { chord, hits, note, round, seq } from '../core/gen';
import { buildChord, type Quality } from '../../music/chord';

export type EchoKind = 'pitch' | 'shape' | 'rhythm' | 'quality' | 'interval';
export type EchoAnswer = { pairs: number[]; labels: string[] };
export type EchoResponse = { flips: number };

const pairsFor = (level: number) => (level <= 2 ? 3 : level <= 5 ? 4 : 6);
const PITCH_GAP = [7, 5, 4, 3, 2, 2, 1, 1];

const SHAPES: number[][] = [
  [0, 4, 7], [7, 4, 0], [0, 5, 2], [5, 0, 3], [0, 0, 5], [5, 5, 0], [0, 4, 4], [4, 0, 0],
];
const SHAPE_NAMES = ['rise', 'fall', 'arch', 'dip', 'hold-up', 'hold-down', 'up-hold', 'down-hold'];
const RHYTHMS: number[][] = [
  [0, 1, 2], [0, 0.5, 1], [0, 1.5, 2], [0, 0.5, 2], [0, 1, 1.5], [0, 2, 2.5], [0, 0.75, 1], [0, 1.5, 1.75],
];
const INTERVALS = [12, 7, 5, 4, 3, 2, 9, 1];

/** Build pairs of distinct "sounds" and lay them out shuffled. */
function board(level: number, rng: Rng, kinds: { label: string; make: (twin: 0 | 1) => NoteEvent[] }[]): { segments: NoteEvent[][]; answer: EchoAnswer } {
  const n = Math.min(pairsFor(level), kinds.length);
  const chosen = rng.shuffle(kinds).slice(0, n);
  const pads = rng.shuffle(chosen.flatMap((k, p) => [{ p, ev: k.make(0) }, { p, ev: k.make(1) }]));
  return { segments: pads.map((x) => x.ev), answer: { pairs: pads.map((x) => x.p), labels: chosen.map((c) => c.label) } };
}

export function echoGenerate(kind: EchoKind) {
  return (level: number, rng: Rng): Round<EchoAnswer> => {
    let b: ReturnType<typeof board>;
    if (kind === 'pitch') {
      const gap = PITCH_GAP[level - 1] ?? 1;
      const n = pairsFor(level);
      const start = 60 - Math.floor(((n - 1) * gap) / 2) + rng.int(-2, 2);
      const notes = Array.from({ length: n }, (_, i) => start + i * gap);
      b = board(level, rng, notes.map((m) => ({ label: String(m), make: () => [note(m, 0, 0.9, 0.6)] })));
    } else if (kind === 'shape') {
      b = board(level, rng, SHAPES.map((s, i) => ({
        label: SHAPE_NAMES[i],
        make: (twin) => {
          const base = level >= 3 && twin ? 60 + rng.int(-5, 5) : 60;
          return seq(s.map((x) => base + x), 0.32, 0.36);
        },
      })));
    } else if (kind === 'rhythm') {
      b = board(level, rng, RHYTHMS.map((r) => ({ label: r.join(' '), make: () => hits(67, r, 100, 0.2) })));
    } else if (kind === 'interval') {
      const pool = INTERVALS.slice(0, Math.min(INTERVALS.length, 3 + level));
      b = board(level, rng, pool.map((iv) => ({
        label: String(iv),
        make: (twin) => {
          const s = twin && level >= 2 ? 55 + rng.int(0, 9) : 60;
          return seq([s, s + iv], 0.45, 0.6);
        },
      })));
    } else {
      const qs: Quality[] = level <= 4 ? ['maj', 'min'] : ['maj', 'min', 'dim', 'aug'];
      b = board(level, rng, qs.map((q) => ({
        label: q,
        make: (twin) => chord(buildChord(twin ? 55 + rng.int(0, 9) : 60, q, level >= 6 && twin ? 1 : 0), 0, 1.3),
      })));
    }
    const reveal = b.segments.flatMap((s, i) => s.map((e) => ({ ...e, time: e.time + i * 1.2 })));
    return round(level, b.segments, b.answer, reveal, { kind });
  };
}

export function echoJudge(r: Round<EchoAnswer>, resp: EchoResponse): Judgement {
  const ideal = r.answer.pairs.length;
  const score = Math.max(0, Math.min(1, ideal / Math.max(ideal, resp.flips)) ** 1.3);
  return { correct: score >= 0.5, score: Math.round(score * 100) / 100, detail: `${resp.flips} flips` };
}
