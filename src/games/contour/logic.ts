import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { note, round, seq, flat } from '../core/gen';
import { contourOf, shapeScore, type Dir } from '../../music/contour';

const STEPS: [number, number][] = [[5, 7], [4, 7], [3, 5], [2, 5], [2, 4], [1, 4], [1, 3], [1, 2]];
const countFor = (level: number) => (level <= 3 ? 3 : level <= 6 ? 4 : 5);

function dirs(level: number, n: number, rng: Rng): Dir[] {
  if (level <= 2) {
    const d: Dir = rng.chance(0.5) ? 'up' : 'down';
    return Array(n - 1).fill(d);
  }
  for (;;) {
    const ds = Array.from({ length: n - 1 }, (): Dir => (rng.chance(0.15) ? 'same' : rng.chance(0.5) ? 'up' : 'down'));
    if (ds.some((d) => d !== 'same') && (level < 4 || new Set(ds).size > 1 || rng.chance(0.3))) return ds;
  }
}

export function melodyFrom(start: number, ds: Dir[], level: number, rng: Rng): number[] {
  const [lo, hi] = STEPS[level - 1] ?? [1, 2];
  const out = [start];
  for (const d of ds) {
    const prev = out[out.length - 1];
    const size = rng.int(lo, hi);
    out.push(d === 'same' ? prev : d === 'up' ? prev + size : prev - size);
  }
  // Transpose (never flip) to stay in a comfortable register.
  const hiN = Math.max(...out), loN = Math.min(...out);
  const shift = hiN > 84 ? 84 - hiN : loN < 45 ? 45 - loN : 0;
  return out.map((x) => x + shift);
}

export function contourGenerate(level: number, rng: Rng): Round<number[]> {
  const n = countFor(level);
  const m = melodyFrom(60 + rng.int(-4, 4), dirs(level, n, rng), level, rng);
  const segments = m.map((x) => [note(x, 0, 0.5, 0.62)]);
  return round(level, segments, m, flat(segments, 0.12));
}

export function contourJudge(r: Round<number[]>, pts: { x: number; y: number }[]): Judgement {
  const s = shapeScore(pts, r.answer);
  const c = contourOf(r.answer);
  const words = c.map((d) => (d === 'up' ? 'up' : d === 'down' ? 'down' : 'stay')).join(', ');
  return { correct: s >= 0.75, score: Math.round(s * 100) / 100, detail: words };
}

export type TwinAnswer = number;

export function twinGenerate(level: number, rng: Rng): Round<TwinAnswer> {
  const n = level <= 5 ? 3 : 4;
  const lv = Math.min(8, level + 1);
  const promptDirs = dirs(Math.max(3, level), n, rng);
  const prompt = melodyFrom(60 + rng.int(-3, 3), promptDirs, lv, rng);
  const pc = contourOf(prompt).join();
  const shift = (rng.chance(0.5) ? 1 : -1) * rng.int(2, 7);
  const twin = prompt.map((x) => x + shift);
  const seen = new Set([pc]);
  const distractors: number[][] = [];
  let guard = 0;
  while (distractors.length < 2 && guard++ < 200) {
    const d = melodyFrom(60 + rng.int(-5, 5), dirs(Math.max(3, level), n, rng), lv, rng);
    const key = contourOf(d).join();
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(d);
  }
  const answer = rng.int(0, 2);
  const cands = [...distractors];
  cands.splice(answer, 0, twin);
  const segments = [seq(prompt, 0.38, 0.42), ...cands.map((c) => seq(c, 0.38, 0.42))];
  return round(level, segments, answer, flat([segments[0], segments[1 + answer]], 0.6), { cands });
}

export function twinJudge(r: Round<TwinAnswer>, pick: number): Judgement {
  const correct = pick === r.answer;
  return { correct, score: correct ? 1 : 0, detail: correct ? 'Same shape, new start' : `Twin was pad ${r.answer + 1}` };
}
