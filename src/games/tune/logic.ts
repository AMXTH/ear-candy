import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { note, round } from '../core/gen';
import { noteName } from '../../music/pitch';

export const OFFSETS = [100, 60, 40, 25, 15, 10, 8, 6];
export const RANGE = 120;

export type TuneMeta = { target: number; start: number };

export function tuneGenerate(level: number, rng: Rng): Round<number> {
  const target = rng.int(55, 72);
  const start = (rng.chance(0.5) ? 1 : -1) * (OFFSETS[level - 1] ?? 6);
  const ref = [note(target, 0, 2.2, 0.6)];
  return round(level, [ref], 0, ref, { target, start } satisfies TuneMeta);
}

export function tuneJudge(r: Round<number>, cents: number): Judgement {
  const off = Math.round(cents);
  const a = Math.abs(off);
  const detail = a <= 3 ? `In tune (${off >= 0 ? '+' : ''}${off}¢)` : `${a}¢ ${off > 0 ? 'sharp' : 'flat'} of ${noteName((r.meta as TuneMeta).target)}`;
  return { correct: a <= 5, score: Math.max(0, Math.round((1 - a / 30) * 100) / 100), detail };
}
