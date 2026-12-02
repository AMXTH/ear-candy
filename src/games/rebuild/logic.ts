import type { Rng } from '../../music/rng';
import type { NoteEvent } from '../../audio/engine';
import type { Judgement, Round } from '../core/types';
import { note, round } from '../core/gen';
import { scaleNotes } from '../../music/scale';

export type Grid = (number | null)[];
export type RebuildMeta = { rows: number[]; step: number; twoPass: boolean };

export const gridToEvents = (grid: Grid, rows: number[], step: number): NoteEvent[] =>
  grid.flatMap((s, i) => (s === null ? [] : [note(rows[s], i * step, step * 0.9, 0.62)]));

export function rebuildGenerate(level: number, rng: Rng): Round<Grid> {
  const twoPass = level >= 3;
  const rows = !twoPass ? [67] : scaleNotes(60, 'major', level <= 4 ? 5 : 8);
  const step = level <= 4 ? 0.32 : 0.27;
  const grid: Grid = Array(8).fill(null);
  grid[0] = twoPass ? rng.int(0, Math.min(4, rows.length - 1)) : 0;
  let row = grid[0]!;
  for (let i = 1; i < 8; i++) {
    if (rng.chance(level <= 2 ? 0.35 : 0.25)) continue;
    if (twoPass) row = Math.max(0, Math.min(rows.length - 1, row + rng.pick([-2, -1, -1, 0, 1, 1, 2])));
    grid[i] = twoPass ? row : 0;
  }
  while (grid.filter((s) => s !== null).length < 4) grid[grid.lastIndexOf(null)] = twoPass ? row : 0;
  const ev = gridToEvents(grid, rows, step);
  const meta: RebuildMeta = { rows, step, twoPass };
  return round(level, [ev], grid, ev, meta);
}

export function rebuildJudge(r: Round<Grid>, grid: Grid): Judgement {
  const same = r.answer.filter((s, i) => s === (grid[i] ?? null)).length;
  const rhythmOk = r.answer.every((s, i) => (s === null) === ((grid[i] ?? null) === null));
  const correct = same === 8;
  return {
    correct,
    score: same / 8,
    detail: correct ? 'Rebuilt exactly' : rhythmOk ? `Rhythm right, ${8 - same} pitch${8 - same > 1 ? 'es' : ''} off` : `${8 - same} step${8 - same > 1 ? 's' : ''} off`,
  };
}
