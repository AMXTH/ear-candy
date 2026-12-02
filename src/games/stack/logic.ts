import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { chord, note, round, flat } from '../core/gen';
import { buildChord, qualityOf, type Quality } from '../../music/chord';

type Want = 'top' | 'middle' | 'bottom';
const DYADS: [number, number][] = [[7, 12], [4, 9], [3, 7]];

export function unstackGenerate(level: number, rng: Rng): Round<number> {
  let notes: number[];
  if (level <= 3) {
    const [lo, hi] = DYADS[level - 1];
    const b = rng.int(55, 64);
    notes = [b, b + rng.int(lo, hi)];
  } else {
    const inv = (level >= 6 ? rng.int(0, 2) : 0) as 0 | 1 | 2;
    notes = buildChord(rng.int(55, 62), rng.pick<Quality>(['maj', 'min']), inv);
  }
  const sorted = [...notes].sort((a, b) => a - b);
  const want: Want = rng.pick<Want>(level >= 6 ? ['top', 'middle', 'bottom'] : ['top', 'bottom']);
  const target = want === 'top' ? sorted[sorted.length - 1] : want === 'bottom' ? sorted[0] : sorted[1];
  const others = sorted.filter((m) => m !== target);
  if (others.length < 2) {
    for (const d of rng.shuffle([2, -2, 3, -3])) {
      const c = target + d;
      if (!sorted.includes(c) && !others.includes(c)) { others.push(c); break; }
    }
  }
  const cands = rng.shuffle([target, ...others.slice(0, 2)]);
  const segments = [chord(notes, 0, 1.6), ...cands.map((c) => [note(c, 0, 1, 0.6)])];
  return round(level, segments, cands.indexOf(target), flat([segments[0], [note(target, 0, 1)]], 0.4), { chord: notes, want, cands });
}

export function unstackJudge(r: Round<number>, pick: number): Judgement {
  const want = (r.meta as { want: Want }).want;
  const correct = pick === r.answer;
  return { correct, score: correct ? 1 : 0, detail: `The ${want} note was pad ${r.answer + 1}` };
}

export function completeGenerate(level: number, rng: Rng): Round<number> {
  const quality: Quality = level <= 4 ? 'maj' : rng.pick<Quality>(['maj', 'min']);
  const inv = (level >= 7 ? rng.int(0, 2) : 0) as 0 | 1 | 2;
  const full = buildChord(rng.int(55, 62), quality, inv);
  const missingIdx = level <= 2 ? 2 : level <= 5 ? rng.int(1, 2) : rng.int(0, 2);
  const target = full[missingIdx];
  const given = full.filter((_, i) => i !== missingIdx);
  const wrong: number[] = [];
  for (const d of rng.shuffle([1, -1, 2, -2, 3, -3])) {
    const c = target + d;
    if (wrong.length >= 2) break;
    if (given.includes(c) || qualityOf([...given, c]) === quality) continue;
    wrong.push(c);
  }
  const choices = rng.shuffle([target, ...wrong]);
  const segments = [chord(given, 0, 1.4), ...choices.map((c) => chord([...given, c], 0, 1.4))];
  return round(level, segments, choices.indexOf(target), chord(full, 0, 1.6), { given, choices, quality });
}

export function completeJudge(r: Round<number>, pick: number): Judgement {
  const q = (r.meta as { quality: Quality }).quality;
  const correct = pick === r.answer;
  return { correct, score: correct ? 1 : 0, detail: correct ? `A full ${q === 'maj' ? 'major' : 'minor'} chord` : `Pad ${r.answer + 1} completed it` };
}
