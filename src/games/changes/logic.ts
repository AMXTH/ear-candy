import type { Rng } from '../../music/rng';
import type { NoteEvent } from '../../audio/engine';
import type { Judgement, Round } from '../core/types';
import { note, round } from '../core/gen';
import { voiceProgression } from '../../music/progression';

const NEXT: Record<number, number[]> = { 1: [4, 5, 6, 2], 2: [5, 4], 4: [5, 1, 2], 5: [1, 6, 4], 6: [4, 2, 5] };

function progression(level: number, rng: Rng, bars: number): number[] {
  const degs = [1];
  while (degs.length < bars - 1) {
    const prev = degs[degs.length - 1];
    if (level >= 5 && rng.chance(0.3)) { degs.push(prev); continue; }
    degs.push(rng.pick(NEXT[prev]));
  }
  const n = degs.length;
  if (degs[n - 1] === 1) degs[n - 1] = n >= 2 && degs[n - 2] === 5 ? 4 : 5;
  degs.push(1);
  return degs;
}

export function arrange(tonic: number, degrees: number[], barSec: number, level: number, rng: Rng): NoteEvent[] {
  const chords = voiceProgression({ tonic, mode: 'major', degrees }, 43);
  const ev: NoteEvent[] = [];
  chords.forEach((c, k) => {
    const t = k * barSec;
    ev.push(note(c[0], t, barSec * 0.95, 0.5));
    c.slice(1).forEach((n) => ev.push(note(n, t, barSec * (level >= 3 ? 0.45 : 0.9), 0.38)));
    if (level >= 3) c.slice(1).forEach((n) => ev.push(note(n, t + barSec / 2, barSec * 0.45, 0.3)));
    if (level >= 2) {
      const beats = level >= 6 ? 4 : 2;
      for (let b = 0; b < beats; b++) ev.push(note(rng.pick(c.slice(1)) + 12, t + (b * barSec) / beats, (barSec / beats) * 0.9, 0.5));
    }
  });
  return ev;
}

export type SwitchMeta = { degrees: number[]; changes: number[]; barSec: number; total: number };

export function switchGenerate(level: number, rng: Rng): Round<number[]> {
  const bars = level <= 2 ? 4 : level <= 4 ? 6 : 8;
  const barSec = level <= 2 ? 2 : level <= 5 ? 1.6 : 1.2;
  const degrees = progression(level, rng, bars);
  const changes = degrees.map((d, k) => (k > 0 && d !== degrees[k - 1] ? k * barSec : -1)).filter((t) => t >= 0);
  const ev = arrange(rng.int(57, 64), degrees, barSec, level, rng);
  const meta: SwitchMeta = { degrees, changes, barSec, total: bars * barSec };
  return round(level, [ev], changes, ev, meta);
}

export function matchFlips(changes: number[], flips: number[], tol = 0.25): { f1: number; hits: number } {
  if (!flips.length || !changes.length) return { f1: 0, hits: 0 };
  const used = new Set<number>();
  let hits = 0;
  for (const c of changes) {
    let best = -1, err = Infinity;
    flips.forEach((f, i) => {
      if (used.has(i)) return;
      const e = Math.abs(f - c);
      if (e <= tol && e < err) { err = e; best = i; }
    });
    if (best >= 0) { used.add(best); hits++; }
  }
  const p = hits / flips.length, r = hits / changes.length;
  return { f1: p + r === 0 ? 0 : (2 * p * r) / (p + r), hits };
}

export function switchJudge(r: Round<number[]>, flips: number[]): Judgement {
  const { f1, hits } = matchFlips(r.answer, flips);
  return { correct: f1 >= 0.75, score: Math.round(f1 * 100) / 100, detail: `${hits} of ${r.answer.length} changes caught` };
}

export type Ending = 'settled' | 'moving';

export function settledGenerate(level: number, rng: Rng): Round<Ending> {
  const ans: Ending = rng.pick<Ending>(['settled', 'moving']);
  const ends = level >= 6 ? [5, 4, 6] : level >= 4 ? [5, 4] : [5];
  const start = rng.pick([[1, 4], [1, 6], [1, 2], [6, 4]]);
  const degrees = ans === 'settled' ? [...start, 5, 1] : [...start, start[1] === 5 ? 4 : 1, rng.pick(ends)];
  if (ans === 'moving' && degrees[2] === degrees[3]) degrees[2] = 1;
  const barSec = 1.3;
  const ev = arrange(rng.int(57, 64), degrees, barSec, Math.min(level, 3), rng);
  return round(level, [ev], ans, ev, { degrees });
}

export function settledJudge(r: Round<Ending>, pick: Ending): Judgement {
  const correct = pick === r.answer;
  const last = (r.meta as { degrees: number[] }).degrees.at(-1);
  const detail = r.answer === 'settled' ? 'It came home' : last === 6 ? 'A surprise: it dodged home' : 'It was left hanging';
  return { correct, score: correct ? 1 : 0, detail };
}
