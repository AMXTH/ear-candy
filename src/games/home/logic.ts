import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import type { NoteEvent } from '../../audio/engine';
import { note, round, seq, flat } from '../core/gen';
import { degreeNote, diatonicTriad, spellingFor, type Mode } from '../../music/scale';
import { pc, pcName } from '../../music/pitch';

export type GravityMeta = { tonic: number; mode: Mode; slots: number[]; phrase: number[]; relative: boolean };

function keyFor(level: number, rng: Rng): { tonic: number; mode: Mode; relative: boolean } {
  if (level <= 3) return { tonic: rng.int(57, 65), mode: 'major', relative: false };
  if (level <= 6) return { tonic: rng.int(57, 65), mode: rng.pick<Mode>(['major', 'minor']), relative: false };
  const major = rng.int(60, 67);
  return rng.chance(0.6) ? { tonic: major - 3, mode: 'minor', relative: true } : { tonic: major, mode: 'major', relative: true };
}

export function gravityGenerate(level: number, rng: Rng): Round<number> {
  const { tonic, mode, relative } = keyFor(level, rng);
  const len = rng.int(5, 7);
  const degs: number[] = [rng.pick([1, 3, 5])];
  while (degs.length < len - 1) {
    const prev = degs[degs.length - 1];
    let d = prev + rng.pick([-2, -1, -1, 1, 1, 2]);
    d = Math.max(1, Math.min(8, d));
    degs.push(d);
  }
  if (!degs.some((d) => d === 1 || d === 8)) degs[0] = 1; // establish home early
  degs.push(rng.pick([2, 7, 5, 2, 7, 4]));
  const phrase = degs.map((d) => degreeNote(tonic, mode, d));
  const last = phrase[phrase.length - 1];
  const nearest = (p: number) => {
    let best = p;
    for (let o = -24; o <= 24; o += 12) if (Math.abs(p + o - last) < Math.abs(best - last)) best = p + o;
    return best;
  };
  const home = nearest(tonic);
  const count = level <= 3 ? 3 : level <= 6 ? 4 : 5;
  const others: number[] = [];
  for (const d of rng.shuffle([2, 3, 5, 7, 4, 6])) {
    if (others.length >= count - 1) break;
    const n = nearest(degreeNote(tonic, mode, d));
    if (pc(n) !== pc(tonic) && !others.some((o) => pc(o) === pc(n))) others.push(n);
  }
  const slots = rng.shuffle([home, ...others]);
  const step = 0.42;
  const melody: NoteEvent[] = seq(phrase, step, 0.46, 0.62);
  const bed: NoteEvent[] = level <= 5 ? diatonicTriad(tonic - 12, mode, 1).notes.map((n) => note(n, 0, step * 3, 0.32)) : [];
  const tail = phrase.slice(-3);
  const segments = [[...bed, ...melody], ...slots.map((s) => [...seq(tail, step, 0.46, 0.55), note(s, tail.length * step, 1.1, 0.62)])];
  const meta: GravityMeta = { tonic, mode, slots, phrase, relative };
  return round(level, segments, slots.indexOf(home), flat([melody, [note(home, 0, 1.2)]], 0.05), meta);
}

export function gravityJudge(r: Round<number>, pick: number): Judgement {
  const m = r.meta as GravityMeta;
  const correct = pick === r.answer;
  const key = `${pcName(m.tonic, spellingFor(m.tonic, m.mode))} ${m.mode}`;
  return { correct, score: correct ? 1 : 0, detail: m.relative && m.mode === 'minor' ? `Home was ${key}, not its major twin` : `Home was ${key}` };
}

export function lanesGenerate(level: number, rng: Rng): Round<'maj' | 'min'> {
  const tonic = rng.int(57, 64);
  const ans = rng.pick<'maj' | 'min'>(['maj', 'min']);
  const mode: Mode = ans === 'maj' ? 'major' : 'minor';
  let degs: number[];
  if (level <= 3) degs = [1, 2, 3, 4, 5, 6, 7, 8];
  else if (level <= 5) degs = [8, 7, 6, 5, 4, 3, 2, 1];
  else if (level === 6) degs = [1, 2, 3, 4, 5, 4, 3, 2, 1];
  else {
    degs = [1];
    while (degs.length < 8) degs.push(Math.max(1, Math.min(8, degs[degs.length - 1] + rng.pick([-2, -1, 1, 2]))));
    if (!degs.includes(3)) degs[3] = 3;
    degs[7] = 1;
  }
  const seg = seq(degs.map((d) => degreeNote(tonic, mode, d)), level >= 7 ? 0.36 : 0.3, 0.34, 0.6);
  return round(level, [seg], ans, seg, { tonic });
}

export function lanesJudge(r: Round<'maj' | 'min'>, pick: 'maj' | 'min'): Judgement {
  const correct = pick === r.answer;
  return { correct, score: correct ? 1 : 0, detail: r.answer === 'maj' ? 'Major: bright third' : 'Minor: lowered third' };
}
