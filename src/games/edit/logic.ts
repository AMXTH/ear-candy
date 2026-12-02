import type { Rng } from '../../music/rng';
import type { NoteEvent } from '../../audio/engine';
import type { Judgement, Round } from '../core/types';
import { note, round, flat } from '../core/gen';
import { degreeNote, spellingFor } from '../../music/scale';
import { noteName } from '../../music/pitch';

const lenFor = (level: number) => (level <= 2 ? 4 : level <= 4 ? 5 : level <= 6 ? 6 : 8);

export function phrase(level: number, rng: Rng, tonic: number, n: number): { pitches: number[]; durs: number[] } {
  let deg = rng.int(1, 5);
  const pitches: number[] = [];
  for (let i = 0; i < n; i++) {
    pitches.push(degreeNote(tonic, 'major', deg));
    deg += rng.pick([-2, -1, -1, 1, 1, 2]);
    deg = Math.max(1, Math.min(9, deg));
  }
  const durs = pitches.map(() => (level >= 5 ? rng.pick([0.4, 0.4, 0.8]) : 0.45));
  return { pitches, durs };
}

export const toEvents = (pitches: number[], durs: number[]): NoteEvent[] => {
  let t = 0;
  return pitches.map((m, i) => {
    const e = note(m, t, durs[i] * 0.92, 0.6);
    t += durs[i];
    return e;
  });
};

export type EditMeta = { orig: number[]; edited: number[]; origDur: number[]; editedDur: number[]; kind: 'pitch' | 'dur'; dir: number; spell: 'sharp' | 'flat' };

export function editGenerate(level: number, rng: Rng): Round<number> {
  const tonic = level <= 4 ? 60 : rng.pick([60, 62, 65, 67, 57]);
  const n = lenFor(level);
  const { pitches, durs } = phrase(level, rng, tonic, n);
  const k = rng.int(1, n - 1);
  const kind: 'pitch' | 'dur' = level >= 5 && rng.chance(0.4) ? 'dur' : 'pitch';
  const edited = [...pitches];
  const editedDur = [...durs];
  let dir = 0;
  if (kind === 'pitch') {
    dir = rng.chance(0.5) ? 1 : -1;
    edited[k] += dir;
  } else {
    editedDur[k] = durs[k] >= 0.8 ? 0.4 : 0.8;
    dir = editedDur[k] > durs[k] ? 1 : -1;
  }
  const segments = [toEvents(pitches, durs), toEvents(edited, editedDur)];
  const meta: EditMeta = { orig: pitches, edited, origDur: durs, editedDur, kind, dir, spell: spellingFor(tonic, 'major') };
  return round(level, segments, k, flat(segments, 0.7), meta);
}

export function editJudge(r: Round<number>, pick: number): Judgement {
  const m = r.meta as EditMeta;
  const correct = pick === r.answer;
  const what = m.kind === 'pitch' ? `went ${m.dir > 0 ? 'up' : 'down'} a half step` : m.dir > 0 ? 'got longer' : 'got shorter';
  return { correct, score: correct ? 1 : Math.abs(pick - r.answer) === 1 ? 0.3 : 0, detail: `Note ${r.answer + 1} ${what}` };
}

export type NudgeMeta = { orig: number[]; durs: number[]; index: number; wrong: number; spell: 'sharp' | 'flat' };

export function nudgeGenerate(level: number, rng: Rng): Round<number> {
  const tonic = level <= 4 ? 60 : rng.pick([60, 62, 65, 67, 57]);
  const { pitches, durs } = phrase(Math.min(level, 4), rng, tonic, lenFor(level));
  const index = rng.int(1, pitches.length - 1);
  const off = (rng.chance(0.5) ? 1 : -1) * (level >= 5 ? rng.int(1, 2) : 1);
  const wrong = pitches[index] + off;
  const wrongPhrase = pitches.map((p, i) => (i === index ? wrong : p));
  const segments = [toEvents(pitches, durs), toEvents(wrongPhrase, durs)];
  const meta: NudgeMeta = { orig: pitches, durs, index, wrong, spell: spellingFor(tonic, 'major') };
  return round(level, segments, pitches[index], toEvents(pitches, durs), meta);
}

export function nudgeJudge(r: Round<number>, final: number): Judgement {
  const m = r.meta as NudgeMeta;
  const off = final - r.answer;
  const correct = off === 0;
  const detail = correct ? `Back to ${noteName(r.answer, m.spell).replace(/\d/, '')}` : `${Math.abs(off)} half step${Math.abs(off) > 1 ? 's' : ''} too ${off > 0 ? 'high' : 'low'}`;
  return { correct, score: correct ? 1 : Math.abs(off) === 1 ? 0.3 : 0, detail };
}
