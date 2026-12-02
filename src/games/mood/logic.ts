import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { chord, round, flat } from '../core/gen';
import { buildChord, type Quality } from '../../music/chord';
import { pcName } from '../../music/pitch';

export const CLOCK = [6, 6, 5, 5, 4, 4, 3, 3];
export type Mood = 'maj' | 'min';

export function brightGenerate(level: number, rng: Rng): Round<Mood> {
  const q = rng.pick<Mood>(['maj', 'min']);
  const root = level <= 2 ? 60 : level <= 4 ? rng.int(55, 66) : rng.int(45, 72);
  const inv = (level >= 7 ? rng.int(0, 2) : 0) as 0 | 1 | 2;
  const notes = buildChord(root, q, inv);
  const seg = chord(notes, 0, 1.5);
  return round(level, [seg], q, seg, { clock: CLOCK[level - 1], root });
}

export function brightJudge(r: Round<Mood>, pick: Mood | 'timeout'): Judgement {
  const correct = pick === r.answer;
  const name = `${pcName((r.meta as { root: number }).root)} ${r.answer === 'maj' ? 'major' : 'minor'}`;
  return { correct, score: correct ? 1 : 0, detail: pick === 'timeout' ? `Time! It was ${name}` : name };
}

export function flipGenerate(level: number, rng: Rng): Round<number> {
  const root = level === 1 ? 60 : rng.int(55, 64);
  const inv = (level >= 4 ? rng.int(0, 2) : 0) as 0 | 1 | 2;
  const firstQ = rng.pick<Quality>(['maj', 'min']);
  const a = buildChord(root, firstQ, inv);
  const b = buildChord(root, firstQ === 'maj' ? 'min' : 'maj', inv);
  const moved = a.findIndex((x, k) => x !== b[k]);
  const segments = [chord(a, 0, 1.4), chord(b, 0, 1.4)];
  return round(level, segments, moved, flat(segments, 0.4), { a, b, dir: b[moved] - a[moved] });
}

const VOICE = ['bottom', 'middle', 'top'];

export function flipJudge(r: Round<number>, pick: number): Judgement {
  const dir = (r.meta as { dir: number }).dir;
  const correct = pick === r.answer;
  return { correct, score: correct ? 1 : 0, detail: `The ${VOICE[r.answer]} note, the third, moved ${dir > 0 ? 'up' : 'down'}` };
}
