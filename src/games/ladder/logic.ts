import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { note, round, seq, flat } from '../core/gen';
import { scaleNotes, degreeNote, spellingFor } from '../../music/scale';
import { noteName } from '../../music/pitch';
import { intervalClass } from '../../music/interval';

const TONICS = [60, 62, 55, 57, 53, 64, 59, 58];
/** Natural-note keys only until sharps and flats are taught (Unit 5). */
const tonicFor = (level: number, rng: Rng) => (level <= 6 ? 60 : rng.pick(TONICS));

export function ladderGenerate(level: number, rng: Rng): Round<number> {
  const tonic = tonicFor(level, rng);
  const rungs = scaleNotes(tonic, 'major', 8);
  const maxMove = level <= 2 ? 1 : level <= 4 ? 2 : level <= 6 ? 4 : 7;
  let from: number, to: number;
  do {
    from = rng.int(0, 7);
    const octave = level <= 2 ? rng.chance(0.2) : rng.chance(0.08);
    if (octave) {
      from = rng.chance(0.5) ? 0 : 7;
      to = 7 - from;
    } else {
      to = from + (rng.chance(0.5) ? 1 : -1) * rng.int(1, maxMove);
    }
  } while (to < 0 || to > 7 || to === from);
  const segments = [[note(rungs[from], 0, 0.8)], [note(rungs[to], 0, 0.9)]];
  return round(level, segments, to, flat(segments, 0.2), { from, rungs, tonic, names: level >= 5, spell: spellingFor(tonic, 'major') });
}

export function ladderJudge(r: Round<number>, rung: number): Judgement {
  const { from, rungs } = r.meta as { from: number; rungs: number[] };
  const d = r.answer - from;
  const cls = intervalClass(rungs[from], rungs[r.answer]);
  const dir = d > 0 ? 'up' : 'down';
  const detail = cls === 'octave' ? `An octave ${dir}` : Math.abs(d) === 1 ? `A step ${dir}` : `${Math.abs(d)} rungs ${dir}`;
  return { correct: rung === r.answer, score: rung === r.answer ? 1 : Math.abs(rung - r.answer) === 1 ? 0.3 : 0, detail };
}

const PATTERNS: number[][] = [
  [1, 2, 3, 4], [5, 4, 3, 2], [1, 2, 3, 2], [3, 2, 1, 2], [1, 3, 5, 3], [5, 3, 1, 3],
  [1, 2, 3, 4, 5], [5, 4, 3, 2, 1], [1, 3, 2, 4, 3], [5, 6, 5, 4, 3], [1, 2, 3, 5, 3, 1], [3, 4, 5, 6, 5, 3],
];

export function fillGenerate(level: number, rng: Rng): Round<number> {
  const tonic = level <= 6 ? 60 : rng.pick([60, 62, 57, 55, 65]);
  const pool = PATTERNS.filter((p) => (level <= 3 ? p.length === 4 : level <= 5 ? p.length <= 5 : true));
  const degrees = rng.pick(pool);
  const notes = degrees.map((d) => degreeNote(tonic, 'major', d));
  const missing = rng.int(1, notes.length - 1);
  const target = notes[missing];
  const nChoices = level <= 4 ? 3 : 4;
  const opts = new Set<number>([target]);
  const deg = degrees[missing];
  for (const off of rng.shuffle([1, -1, 2, -2, 3, -3])) {
    if (opts.size >= nChoices) break;
    opts.add(degreeNote(tonic, 'major', deg + off));
  }
  const choices = rng.shuffle([...opts]);
  const step = 0.42;
  const prompt = notes.flatMap((m, i) => (i === missing ? [] : [note(m, i * step, 0.46)]));
  const full = (c: number) => seq(notes.map((m, i) => (i === missing ? c : m)), step, 0.46);
  const segments = [prompt, ...choices.map(full)];
  return round(level, segments, choices.indexOf(target), full(target), {
    notes, missing, choices, first: noteName(notes[0], spellingFor(tonic, 'major')), names: level >= 3, spell: spellingFor(tonic, 'major'),
  });
}

export function fillJudge(r: Round<number>, pick: number): Judgement {
  const { choices, spell } = r.meta as { choices: number[]; spell: 'sharp' | 'flat' };
  const correct = pick === r.answer;
  return { correct, score: correct ? 1 : 0, detail: `The missing note was ${noteName(choices[r.answer], spell).replace(/\d/, '')}` };
}
