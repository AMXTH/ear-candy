import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { note, round, flat } from '../core/gen';
import { parseNote } from '../../music/pitch';

export const POOLS = [
  ['C', 'G'],
  ['C', 'E', 'G'],
  ['C', 'D', 'E'],
  ['C', 'D', 'E', 'F', 'G'],
  ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
];

export type NamesMeta = { options: string[]; pitches: number[]; ref: { name: string; midi: number }; audition: boolean };

export function namesGenerate(level: number, rng: Rng): Round<number> {
  const options = POOLS[Math.min(level, 8) - 1];
  const octave = level >= 6 ? rng.pick([4, 4, 5]) : 4;
  const pitches = options.map((l) => parseNote(`${l}${octave}`));
  const refName = level >= 7 ? rng.pick(options) : 'C';
  const ref = { name: refName, midi: parseNote(`${refName}4`) };
  let answer = rng.int(0, options.length - 1);
  if (options.length > 2 && pitches[answer] === ref.midi) answer = (answer + 1) % options.length;
  const segments = [[note(ref.midi, 0, 0.9, 0.55)], [note(pitches[answer], 0, 1.1, 0.62)]];
  const meta: NamesMeta = { options, pitches, ref, audition: level <= 4 };
  return round(level, segments, answer, flat(segments, 0.3), meta);
}

export function namesJudge(r: Round<number>, pick: number): Judgement {
  const m = r.meta as NamesMeta;
  const correct = pick === r.answer;
  return { correct, score: correct ? 1 : 0, detail: correct ? `That's ${m.options[r.answer]}` : `It was ${m.options[r.answer]}` };
}
