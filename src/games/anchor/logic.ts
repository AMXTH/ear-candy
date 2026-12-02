import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { chord, note, round, flat } from '../core/gen';
import { buildChord, rootOf, type Quality } from '../../music/chord';
import { pcName } from '../../music/pitch';

export function anchorGenerate(level: number, rng: Rng): Round<number> {
  const q = level >= 3 ? rng.pick<Quality>(['maj', 'min']) : 'maj';
  const inv = (level <= 3 ? 0 : level <= 5 ? rng.pick([1, 1, 0]) : rng.int(0, 2)) as 0 | 1 | 2;
  const notes = buildChord(rng.int(53, 64), q, inv);
  const root = rootOf(notes)!;
  const pads = rng.shuffle(notes);
  const answer = pads.findIndex((m) => (m - root) % 12 === 0);
  const segments = [chord(notes, 0, 1.6), ...pads.map((m) => [note(m, 0, 1, 0.6)])];
  return round(level, segments, answer, flat([segments[0], [note(root, 0, 1.2)]], 0.4), { chord: notes, pads, quality: q, inv });
}

export function anchorJudge(r: Round<number>, pick: number): Judgement {
  const { chord, quality, inv } = r.meta as { chord: number[]; quality: Quality; inv: number };
  const correct = pick === r.answer;
  const name = `${pcName(rootOf(chord)!)} ${quality === 'maj' ? 'major' : 'minor'}`;
  return { correct, score: correct ? 1 : 0, detail: inv ? `${name}, root not in the bass` : `${name}, root in the bass` };
}
