import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { note, round, flat } from '../core/gen';

export type Dir = 'up' | 'down' | 'same';
const GAPS = [12, 9, 7, 5, 4, 3, 2, 1];

function pair(level: number, rng: Rng, gap: number, same: boolean) {
  const centre = level <= 4 ? 60 : rng.int(50, 74);
  const first = centre + rng.int(-5, 5);
  const dir = same ? 0 : rng.chance(0.5) ? 1 : -1;
  const second = first + dir * gap;
  const v1 = level >= 5 ? 0.45 + rng.next() * 0.35 : 0.6;
  const v2 = level >= 5 ? 0.45 + rng.next() * 0.35 : 0.6;
  return { first, second, segments: [[note(first, 0, 0.9, v1)], [note(second, 0, 0.9, v2)]] };
}

export function liftGenerate(level: number, rng: Rng): Round<Dir> {
  const same = level >= 4 && rng.chance(0.25);
  const { first, second, segments } = pair(level, rng, GAPS[level - 1] ?? 1, same);
  const answer: Dir = second > first ? 'up' : second < first ? 'down' : 'same';
  return round(level, segments, answer, flat(segments, 0.25), { first, second });
}

export function liftJudge(r: Round<Dir>, response: Dir): Judgement {
  const correct = response === r.answer;
  const detail = r.answer === 'up' ? 'The second sound was higher' : r.answer === 'down' ? 'The second sound was lower' : 'Both sounds were the same';
  return { correct, score: correct ? 1 : 0, detail };
}

export type SD = 'same' | 'different';
const SD_GAPS = [12, 7, 5, 3, 2, 1, 1, 1];

export function sameDiffGenerate(level: number, rng: Rng): Round<SD> {
  const same = rng.chance(0.5);
  const { first, second, segments } = pair(level, rng, SD_GAPS[level - 1] ?? 1, same);
  return round(level, segments, same ? 'same' : 'different', flat(segments, 0.25), { first, second });
}

export function sameDiffJudge(r: Round<SD>, response: SD): Judgement {
  const correct = response === r.answer;
  return { correct, score: correct ? 1 : 0, detail: r.answer === 'same' ? 'They were the same' : 'They were different' };
}
