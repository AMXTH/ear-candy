import type { Rng } from '../music/rng';
import type { Judgement } from '../games/core/types';
import type { Dur } from '../music/rhythm';
import { degreeNote, diatonicTriad, spellingFor, scaleNotes } from '../music/scale';
import { buildChord, qualityOf, rootOf, type Quality } from '../music/chord';
import { contourOf } from '../music/contour';
import { pc, pcName, noteName, parseNote } from '../music/pitch';
import { diff, fillsMeter, itemBeats, barBeats, keyName, midiToStaffPos, type NItem, type Score, type Clef } from './model';
import { KEYS_BY_UNIT, type KeyId } from './keypad';

export type ExMode = 'dots' | 'write' | 'pick-note' | 'name';
export type Task = {
  mode: ExMode;
  play?: Score;
  show: Score;
  target?: Score;
  solution: Score | number;
  options?: string[];
  /** dots mode: how many half steps a dot may be off and still count (early levels forgive a little) */
  tolerance?: number;
  /** name mode: early levels let the learner hear each choice before locking in */
  audition?: boolean;
  /** name mode: the pitch each option sounds when auditioned */
  optionPitches?: number[];
  /** name mode: each option plays its own score */
  optionPlays?: Score[];
  keys: KeyId[];
  slots?: number;
  editFrom?: number;
  rhythmPitch?: number;
  piano?: boolean;
  placeOnStaff?: boolean;
  freeform?: boolean;
  /** Show the target staff before checking (reading exercises). */
  showTarget?: boolean;
  tonic?: number;
  prompt?: string;
};
export type ExerciseDef = { id: string; unit: number; name: string; generate(level: number, rng: Rng): Task; check(t: Task, r: Score | number): Judgement };

// ---------- helpers ----------
const it = (p: number | number[] | null, dur: Dur = 'q', extra: Partial<NItem> = {}): NItem => ({ pitches: p === null ? [] : Array.isArray(p) ? p : [p], dur, dots: 0, staff: 'treble', ...extra });
const sc = (items: NItem[], over: Partial<Score> = {}): Score => ({ clef: 'treble', keyFifths: 0, meter: [4, 4], items, bpm: 84, ...over });
const empty = (over: Partial<Score> = {}) => sc([], over);
const pitchesOf = (s: Score) => s.items.filter((i) => i.pitches.length).map((i) => i.pitches[0]);
const ok = (correct: boolean, score: number, detail: string): Judgement => ({ correct, score: Math.max(0, Math.min(1, score)), detail });
const FIFTHS: Record<number, number> = { 0: 0, 7: 1, 2: 2, 9: 3, 4: 4, 5: -1, 10: -2, 3: -3 };

function exact(t: Task, r: Score | number): Judgement {
  const user = r as Score;
  const target = t.target!;
  const d = diff(target, user);
  const len = Math.max(1, target.items.length);
  const score = 1 - d.length / len;
  return ok(d.length === 0, score, d.length === 0 ? 'Matches' : `${d.length} to fix`);
}

function walk(rng: Rng, tonic: number, n: number, maxStep = 2, startDeg = 1): number[] {
  let d = startDeg;
  return Array.from({ length: n }, (_, i) => {
    if (i > 0) d = Math.max(1, Math.min(9, d + rng.pick([-maxStep, -1, -1, 1, 1, maxStep].filter((x) => Math.abs(x) <= maxStep))));
    return degreeNote(tonic, 'major', d);
  });
}

/** One bar of rhythm in a meter, as durations (null pitch = rest). */
function rhythmBar(rng: Rng, beatsInBar: number, level: number): { dur: Dur; rest: boolean }[] {
  const out: { dur: Dur; rest: boolean }[] = [];
  let left = beatsInBar;
  while (left > 0) {
    const opts: { dur: Dur; len: number; pair?: boolean }[] = [{ dur: 'q', len: 1 }];
    if (level >= 1) opts.push({ dur: '8', len: 1, pair: true });
    if (level >= 2 && left >= 2) opts.push({ dur: 'h', len: 2 });
    if (level >= 3 && left >= 4) opts.push({ dur: 'w', len: 4 });
    const o = rng.pick(opts.filter((x) => x.len <= left));
    const rest = level >= 2 && rng.chance(0.18) && !o.pair;
    if (o.pair) out.push({ dur: '8', rest: false }, { dur: '8', rest: false });
    else out.push({ dur: o.dur, rest });
    left -= o.len;
  }
  return out;
}

const meterFor = (level: number, rng: Rng): [number, number] => (level <= 1 ? [4, 4] : rng.pick<[number, number]>([[2, 4], [3, 4], [4, 4]]));

function melodyScore(rng: Rng, tonic: number, bars: number, level: number, over: Partial<Score> = {}): Score {
  const meter = (over.meter ?? [4, 4]) as [number, number];
  const bb = meter[0] * (4 / meter[1]);
  const items: NItem[] = [];
  let deg = rng.pick([1, 3, 5]);
  for (let b = 0; b < bars; b++) {
    for (const r of rhythmBar(rng, bb, Math.min(level, 2))) {
      if (r.rest && items.length) { items.push(it(null, r.dur)); continue; }
      items.push(it(degreeNote(tonic, 'major', deg), r.dur));
      deg = Math.max(1, Math.min(8, deg + rng.pick([-2, -1, 1, 1, 2, -1])));
    }
  }
  const lastNote = [...items].reverse().find((i) => i.pitches.length)!;
  lastNote.pitches = [tonic];
  return sc(items, { meter, keyFifths: FIFTHS[pc(tonic)] ?? 0, ...over });
}

const keysFor = (unit: number) => KEYS_BY_UNIT[unit];
const dotTolerance = (level: number) => [2, 1, 0][Math.min(level, 3) - 1];
const closeness = (err: number) => Math.max(0, 1 - err / 8);
const offBy = (errs: number[]) => {
  const worst = Math.max(0, ...errs);
  return worst === 0 ? 'Right on' : `Off by up to ${worst} half step${worst > 1 ? 's' : ''}`;
};
const letterOptions = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

// ---------- exercises ----------
const defs: ExerciseDef[] = [];
const add = (d: ExerciseDef) => defs.push(d);

// Unit 1
add({
  id: 'dots-height', unit: 1, name: 'Higher, lower, same',
  generate(level, rng) {
    const a = rng.int(62, 70);
    const gap = [7, 5, 3][Math.min(level, 3) - 1];
    const dir = rng.pick([1, -1, 0]);
    const target = sc([it(a), it(a + dir * gap)], { clef: 'dots' });
    return { mode: 'dots', play: target, show: sc([it(a), it(null)], { clef: 'dots' }), target, solution: target, keys: [], slots: 2, editFrom: 1, tolerance: dotTolerance(level) };
  },
  check(t, r) {
    const tp = pitchesOf(t.target!), up = (r as Score).items.map((i) => i.pitches[0]);
    if (up[1] === undefined) return ok(false, 0, 'Place the second dot');
    const want = Math.sign(tp[1] - tp[0]), got = Math.sign(up[1] - up[0]);
    const err = Math.abs(up[1] - tp[1]);
    const dirOk = want === got;
    const tol = t.tolerance ?? 0;
    const score = !dirOk ? 0 : err <= tol ? 1 - err * 0.05 : Math.max(0.2, closeness(err));
    const dirWord = want > 0 ? 'Higher' : want < 0 ? 'Lower' : 'The same';
    return ok(dirOk && err <= tol, score, dirOk ? `${dirWord}. ${offBy([err])}` : dirWord);
  },
});
add({
  id: 'dots-play', unit: 1, name: 'Draw the dots',
  generate(level, rng) {
    const n = level >= 3 ? 4 : 3;
    const notes = walk(rng, 60, n, 2, rng.int(2, 5));
    const target = sc(notes.map((m) => it(m)), { clef: 'dots' });
    return { mode: 'dots', play: target, show: sc(notes.map((m, i) => it(i === 0 ? m : null)), { clef: 'dots' }), target, solution: target, keys: [], slots: n, editFrom: 1, tolerance: dotTolerance(level) };
  },
  check(t, r) {
    const tgt = pitchesOf(t.target!), usr = (r as Score).items.map((i) => i.pitches[0] ?? -99);
    const shapeOk = contourOf(tgt).join() === contourOf(usr).join();
    const errs = tgt.slice(1).map((m, i) => Math.abs((usr[i + 1] ?? -99) - m));
    const tol = t.tolerance ?? 0;
    const close = errs.reduce((a, e) => a + closeness(e), 0) / Math.max(1, errs.length);
    const correct = shapeOk && errs.every((e) => e <= tol);
    return ok(correct, correct ? 1 - Math.max(...errs) * 0.05 : shapeOk ? Math.max(0.2, close) : close * 0.5, shapeOk ? `Same shape. ${offBy(errs)}` : 'Shape differs');
  },
});

// Unit 2: first steps on the staff (before any writing)
const STAFF_WHITES = [64, 65, 67, 69, 71, 72, 74, 76, 77]; // E4..F5: the five lines and four spaces
const LEDGER_WHITES = [60, 62, 79, 81]; // C4, D4, G5, A5
add({
  id: 'line-or-space', unit: 2, name: 'Line or space',
  generate(level, rng) {
    const m = rng.pick(level >= 3 ? [...STAFF_WHITES, ...LEDGER_WHITES] : STAFF_WHITES);
    const show = sc([it(m, 'w')]);
    const onLine = midiToStaffPos(m, 'treble') % 2 === 0;
    return { mode: 'name', play: show, show, solution: onLine ? 0 : 1, options: ['Line', 'Space'], keys: [], showTarget: true };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, t.solution === 0 ? 'On a line' : 'In a space');
  },
});
add({
  id: 'staff-steps', unit: 2, name: 'Up or down',
  generate(level, rng) {
    const gaps = level >= 3 ? [1, 2] : level >= 2 ? [2, 3] : [3, 4];
    const i = rng.int(0, STAFF_WHITES.length - 1);
    const dir = rng.pick([1, -1, 0, 1, -1]);
    const j = dir === 0 ? i : Math.max(0, Math.min(STAFF_WHITES.length - 1, i + dir * rng.pick(gaps)));
    const a = STAFF_WHITES[i], b = STAFF_WHITES[j];
    const show = sc([it(a, 'h'), it(b, 'h')]);
    return { mode: 'name', play: show, show, solution: b > a ? 0 : b < a ? 1 : 2, options: ['↑', '↓', '='], keys: [], showTarget: true };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, ['Higher on the staff, higher in sound', 'Lower on the staff, lower in sound', 'Same place, same note'][t.solution as number]);
  },
});

// Unit 3: what notes, rests and meters mean (before writing rhythms)
const LENGTHS: { dur: Dur; beats: string }[] = [{ dur: '8', beats: '½' }, { dur: 'q', beats: '1' }, { dur: 'h', beats: '2' }, { dur: 'w', beats: '4' }];
add({
  id: 'how-long', unit: 3, name: 'How long?',
  generate(level, rng) {
    const k = rng.int(0, LENGTHS.length - 1);
    const rest = level >= 2 && rng.chance(0.5);
    const show = sc([it(rest ? null : 71, LENGTHS[k].dur)]);
    // Each answer sounds a note that long, so the learner can match by ear while learning the shapes.
    const optionPlays = level <= 2 ? LENGTHS.map((l) => sc([it(71, l.dur)])) : undefined;
    return { mode: 'name', play: rest ? undefined : show, show, solution: k, options: LENGTHS.map((l) => l.beats), optionPlays, keys: [], showTarget: true };
  },
  check(t, r) {
    const c = r === t.solution;
    const b = LENGTHS[t.solution as number].beats;
    const rest = t.show.items[0]?.pitches.length === 0;
    return ok(c, c ? 1 : 0, `${b} beat${b === '1' || b === '½' ? '' : 's'}${rest ? ' of silence' : ''}`);
  },
});
add({
  id: 'beats-in-bar', unit: 3, name: 'Beats in a bar',
  generate(level, rng) {
    const n = rng.pick([2, 3, 4]);
    const meter: [number, number] = [n, 4];
    const show = level >= 2 ? melodyScore(rng, 60, 1, level >= 3 ? 2 : 1, { meter }) : sc(Array.from({ length: n }, () => it(71)), { meter });
    return { mode: 'name', play: show, show, solution: n - 2, options: ['2', '3', '4'], keys: [], showTarget: true };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `The top number: ${(t.solution as number) + 2} beats in each bar`);
  },
});

// Unit 4: writing on the staff, once the letters are known
add({
  id: 'place-three', unit: 4, name: 'Three on the staff',
  generate(level, rng) {
    const notes = walk(rng, 60, 3, level >= 2 ? 2 : 1, rng.int(1, 5));
    const target = sc([...notes.map((m) => it(m)), it(null)]);
    return { mode: 'write', play: target, show: empty(), target, solution: target, keys: keysFor(2), placeOnStaff: true, prompt: 'shape' };
  },
  check(t, r) {
    const tp = pitchesOf(t.target!), up = pitchesOf(r as Score);
    if (up.length < 3) return ok(false, up.length / 3 / 2, 'Place three notes');
    const shape = contourOf(tp).join() === contourOf(up.slice(0, 3)).join();
    const exactN = tp.filter((m, i) => m === up[i]).length;
    return ok(shape, shape ? 0.6 + (0.4 * exactN) / 3 : (0.3 * exactN) / 3, shape ? (exactN === 3 ? 'Exactly right' : 'Right shape') : 'Shape differs');
  },
});
add({
  id: 'follow-along', unit: 4, name: 'Follow along',
  generate(level, rng) {
    const n = level >= 3 ? 6 : 4;
    const notes = walk(rng, 60, n, 2, rng.int(1, 5));
    const show = sc([...notes.map((m) => it(m)), ...(n === 6 ? [it(null, 'h')] : [])]);
    const k = rng.int(1, n - 1);
    const heard = notes.map((m, i) => (i === k ? m + rng.pick([2, -2, 3, -3]) : m));
    const play = sc([...heard.map((m) => it(m)), ...(n === 6 ? [it(null, 'h')] : [])]);
    return { mode: 'pick-note', play, show, solution: k, keys: [], showTarget: true };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `Note ${(t.solution as number) + 1} sounded different`);
  },
});
add({
  id: 'fix-one', unit: 4, name: 'Fix one note',
  generate(level, rng) {
    const notes = walk(rng, 60, 4, 2, rng.int(1, 5));
    const target = sc(notes.map((m) => it(m)));
    const k = rng.int(1, 3);
    const given = sc(notes.map((m, i) => it(i === k ? m + rng.pick([2, -2, 4]) : m)));
    return { mode: 'write', play: target, show: given, target, solution: target, keys: keysFor(2), placeOnStaff: true };
  },
  check: exact,
});

// Unit 3
add({
  id: 'rhythm-write', unit: 3, name: 'Write the rhythm',
  generate(level, rng) {
    const meter = meterFor(level, rng);
    const bars = level >= 3 ? 2 : 1;
    const bb = meter[0] * (4 / meter[1]);
    const items = Array.from({ length: bars }, () => rhythmBar(rng, bb, level)).flat().map((r) => it(r.rest ? null : 71, r.dur));
    if (!items[0].pitches.length) items[0] = it(71, items[0].dur);
    const target = sc(items, { meter });
    return { mode: 'write', play: target, show: empty({ meter }), target, solution: target, keys: keysFor(3), rhythmPitch: 71 };
  },
  check(t, r) {
    const a = t.target!.items, b = (r as Score).items;
    const n = Math.max(a.length, b.length);
    let same = 0;
    for (let i = 0; i < n; i++) if (a[i] && b[i] && itemBeats(a[i]) === itemBeats(b[i]) && !a[i].pitches.length === !b[i].pitches.length) same++;
    return ok(same === n, same / n, same === n ? 'Rhythm matches' : `${n - same} to fix`);
  },
});
add({
  id: 'count-meter', unit: 3, name: 'Which meter?',
  generate(level, rng) {
    const meter = rng.pick<[number, number]>([[2, 4], [3, 4], [4, 4]]);
    const s = melodyScore(rng, 60, 2, 1, { meter });
    const opts = ['2⁄4', '3⁄4', '4⁄4'];
    return { mode: 'name', play: s, show: { ...s, meter }, solution: [2, 3, 4].indexOf(meter[0]), options: opts, keys: [], showTarget: false };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `${[2, 3, 4][t.solution as number]} beats in a bar`);
  },
});

// Unit 4
add({
  id: 'name-notes', unit: 4, name: 'Name the note',
  generate(level, rng) {
    const clef: Clef = level >= 3 && rng.chance(0.5) ? 'bass' : 'treble';
    const pool = clef === 'treble' ? scaleNotes(60, 'major', level >= 2 ? 15 : 8) : scaleNotes(43, 'major', 10);
    const m = rng.pick(pool);
    const show = sc([it(m, 'w', { staff: clef === 'bass' ? 'bass' : 'treble' })], { clef, meter: [4, 4] });
    const oct = Math.floor(m / 12) - 1;
    return { mode: 'name', play: show, show, solution: letterOptions.indexOf(noteName(m)[0]), options: letterOptions, keys: [], showTarget: true, audition: level <= 2, optionPitches: letterOptions.map((l) => parseNote(`${l}${oct}`)) };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `It was ${letterOptions[t.solution as number]}`);
  },
});
add({
  id: 'staff-to-keys', unit: 4, name: 'Staff to keys',
  generate(level, rng) {
    const m = rng.pick(scaleNotes(60, 'major', 8));
    const show = sc([it(m, 'w')]);
    return { mode: 'name', play: show, show, solution: pc(m), options: ['keys'], keys: [], showTarget: true, audition: level <= 2 };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `That was ${pcName(t.solution as number)}`);
  },
});
add({
  id: 'write-from-first', unit: 4, name: 'Write from the first note',
  generate(level, rng) {
    const n = level >= 3 ? 8 : 4;
    const notes = walk(rng, 60, n, level >= 2 ? 2 : 1, rng.int(1, 5));
    const target = sc(notes.map((m) => it(m, n === 8 ? '8' : 'q')));
    return { mode: 'write', play: target, show: sc([target.items[0]]), target, solution: target, keys: keysFor(4), placeOnStaff: true, piano: true };
  },
  check: exact,
});

// Unit 5
add({
  id: 'accidentals', unit: 5, name: 'Add the accidentals',
  generate(level, rng) {
    const base = walk(rng, 60, 4, 1, rng.int(1, 4));
    const k = rng.int(1, 3);
    const alt = rng.pick([1, -1]);
    const truth = base.map((m, i) => (i === k ? m + alt : m));
    const target = sc(truth.map((m, i) => it(m, 'q', i === k ? { spell: [alt > 0 ? 'sharp' : 'flat'] } : {})));
    return { mode: 'write', play: target, show: sc(base.map((m) => it(m))), target, solution: target, keys: keysFor(5), placeOnStaff: true };
  },
  check: exact,
});
add({
  id: 'enharmonic', unit: 5, name: 'Which spelling?',
  generate(level, rng) {
    const pairs: [number, number, number][] = [[62, 61, 0], [65, 61, 1], [67, 66, 0], [65, 63, 1], [69, 68, 0], [70, 68, 1], [64, 63, 0], [63, 70, 1]];
    const [tonic, black, flatKey] = rng.pick(pairs);
    const fifths = FIFTHS[pc(tonic)] ?? 0;
    const show = sc([it(black, 'w')], { keyFifths: fifths });
    const sharpName = pcName(black, 'sharp'), flatName = pcName(black, 'flat');
    const want = spellingFor(tonic, 'major') === 'flat' ? 1 : 0;
    void flatKey;
    return { mode: 'name', play: show, show: { ...show, items: [] }, solution: want, options: [sharpName.replace('#', '♯'), flatName.replace('b', '♭')], keys: [], tonic, showTarget: true, prompt: keyName(fifths) };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `In ${keyName(t.show.keyFifths)} it is ${t.options![t.solution as number]}`);
  },
});

// Unit 6
const chordTask = (notes: number[], keys: KeyId[]): Task => {
  const target = sc([it(notes, 'w')]);
  return { mode: 'write', play: target, show: empty(), target, solution: target, keys, placeOnStaff: true, piano: true };
};
add({
  id: 'stack-two', unit: 6, name: 'Two at once',
  generate(level, rng) {
    const lo = rng.pick(scaleNotes(60, 'major', 5));
    return chordTask([lo, degreeNote(60, 'major', scaleNotes(60, 'major', 8).indexOf(lo) + 1 + rng.pick([2, 4]))], keysFor(6));
  },
  check: exact,
});
add({
  id: 'stack-three', unit: 6, name: 'Three at once',
  generate(level, rng) {
    const deg = rng.pick([1, 2, 4, 5, 6]);
    return chordTask(diatonicTriad(60, 'major', deg).notes, keysFor(6));
  },
  check: exact,
});
add({
  id: 'inspect-stack', unit: 6, name: 'Top of the stack',
  generate(level, rng) {
    const notes = diatonicTriad(60, 'major', rng.pick([1, 2, 4, 5, 6])).notes;
    const show = sc([it(notes, 'w')]);
    return { mode: 'name', play: show, show, solution: letterOptions.indexOf(noteName(notes[2])[0]), options: letterOptions, keys: [], showTarget: true, audition: level <= 2, optionPitches: letterOptions.map((l) => parseNote(`${l}5`)) };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `Top note: ${letterOptions[t.solution as number]}`);
  },
});

// Unit 7
add({
  id: 'build-major', unit: 7, name: 'Build a major chord',
  generate(level, rng) {
    const root = rng.pick([60, 62, 64, 65, 67, 69]);
    const target = sc([it(buildChord(root, 'maj'), 'w')]);
    return { mode: 'write', play: target, show: sc([it(root, 'w')]), target, solution: target, keys: keysFor(7), placeOnStaff: true, piano: true, freeform: true };
  },
  check(t, r) {
    const u = (r as Score).items[0]?.pitches ?? [];
    const root = t.target!.items[0].pitches[0];
    const q = qualityOf(u);
    const c = q === 'maj' && rootOf(u) !== null && pc(rootOf(u)!) === pc(root);
    return ok(c, c ? 1 : q ? 0.4 : 0, c ? 'Major' : q ? `That is ${q}` : 'Needs three chord notes');
  },
});
add({
  id: 'lower-third', unit: 7, name: 'Major to minor',
  generate(level, rng) {
    const root = rng.pick([60, 62, 65, 67]);
    const target = sc([it(buildChord(root, 'min'), 'w')]);
    return { mode: 'write', play: target, show: sc([it(buildChord(root, 'maj'), 'w')]), target, solution: target, keys: keysFor(7), placeOnStaff: true, freeform: true };
  },
  check(t, r) {
    const u = (r as Score).items.map((i) => i.pitches).find((p) => p.length === 3) ?? [];
    const want = t.target!.items[0].pitches;
    const c = qualityOf(u) === 'min' && pc(rootOf(u) ?? -1) === pc(want[0]);
    return ok(c, c ? 1 : 0, c ? 'Now minor' : 'Lower the middle note a half step');
  },
});
add({
  id: 'repair-chord', unit: 7, name: 'Repair the chord',
  generate(level, rng) {
    const root = rng.pick([60, 62, 64, 65, 67]);
    const q = rng.pick<Quality>(['maj', 'min']);
    const target = sc([it(buildChord(root, q), 'w')]);
    return { mode: 'write', play: target, show: sc([it(buildChord(root, q === 'maj' ? 'min' : 'maj'), 'w')]), target, solution: target, keys: keysFor(7), placeOnStaff: true, freeform: true };
  },
  check(t, r) {
    const u = (r as Score).items.map((i) => i.pitches).find((p) => p.length === 3) ?? [];
    const want = t.target!.items[0].pitches;
    const c = u.length === 3 && qualityOf(u) === qualityOf(want) && pc(rootOf(u) ?? -1) === pc(want[0]);
    return ok(c, c ? 1 : 0, c ? 'Matches the recording' : `It should be ${qualityOf(want) === 'maj' ? 'major' : 'minor'}`);
  },
});

// Unit 8
add({
  id: 'inversions', unit: 8, name: 'Write the inversion',
  generate(level, rng) {
    const root = rng.pick([60, 62, 65, 67]);
    const q = rng.pick<Quality>(['maj', 'min']);
    const inv = rng.pick([1, 2]) as 1 | 2;
    const target = sc([it(buildChord(root, q, inv), 'w')]);
    return { mode: 'write', play: target, show: sc([it(buildChord(root, q), 'w')]), target, solution: target, keys: keysFor(8), placeOnStaff: true, piano: true, freeform: true };
  },
  check(t, r) {
    const u = [...((r as Score).items.map((i) => i.pitches).find((p) => p.length === 3) ?? [])].sort((a, b) => a - b);
    const want = t.target!.items[0].pitches;
    const c = u.length === 3 && pc(u[0]) === pc(want[0]) && qualityOf(u) === qualityOf(want);
    return ok(c, c ? 1 : 0, c ? 'Right inversion' : `Put ${pcName(want[0])} in the bass`);
  },
});
add({
  id: 'mark-root-bass', unit: 8, name: 'Find the root',
  generate(level, rng) {
    const root = rng.pick([60, 62, 64, 65, 67, 69]);
    const notes = buildChord(root, rng.pick<Quality>(['maj', 'min']), rng.pick([1, 2]) as 1 | 2);
    const show = sc([it(notes, 'w')]);
    return { mode: 'name', play: show, show, solution: letterOptions.indexOf(noteName(root)[0]), options: letterOptions, keys: [], showTarget: true };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `Root: ${letterOptions[t.solution as number]}`);
  },
});
add({
  id: 'grand-staff-split', unit: 8, name: 'Bass and melody',
  generate(level, rng) {
    const prog = [1, 4, 5, 1];
    const mel = prog.map((d) => rng.pick(diatonicTriad(72, 'major', d).notes));
    const bass = prog.map((d) => diatonicTriad(48, 'major', d).root);
    const items = [...mel.map((m) => it(m, 'q')), ...bass.map((m) => it(m, 'q', { staff: 'bass' }))];
    const target = sc(items, { clef: 'grand' });
    const given = sc([...mel.map((m) => it(m, 'q'))], { clef: 'grand' });
    return { mode: 'write', play: target, show: given, target, solution: target, keys: keysFor(8), placeOnStaff: true, piano: true };
  },
  check(t, r) {
    const want = t.target!.items.filter((i) => i.staff === 'bass').map((i) => pc(i.pitches[0]));
    const got = (r as Score).items.filter((i) => i.staff === 'bass').map((i) => pc(i.pitches[0] ?? -1));
    const same = want.filter((p, i) => p === got[i]).length;
    return ok(same === want.length && got.length === want.length, same / want.length, `${same} of ${want.length} bass notes`);
  },
});

// Unit 9
add({
  id: 'home-melody', unit: 9, name: 'Leave and come home',
  generate(level, rng) {
    const tonic = rng.pick([60, 67, 62, 65]);
    const fifths = FIFTHS[pc(tonic)] ?? 0;
    const sol = melodyScore(rng, tonic, 2, 1, { keyFifths: fifths });
    return { mode: 'write', show: sc([it(tonic)], { keyFifths: fifths }), target: sol, solution: sol, keys: keysFor(9), placeOnStaff: true, piano: true, freeform: true, tonic };
  },
  check(t, r) {
    const s = r as Score;
    const ps = pitchesOf(s);
    const leaves = ps.some((p) => pc(p) !== pc(t.tonic!));
    const home = ps.length > 2 && pc(ps[ps.length - 1]) === pc(t.tonic!);
    const full = fillsMeter(s);
    const pts = (leaves ? 1 : 0) + (home ? 1 : 0) + (full ? 1 : 0);
    return ok(pts === 3, pts / 3, !home ? 'End on home' : !full ? 'Fill the bars' : !leaves ? 'Wander away first' : 'Home again');
  },
});
add({
  id: 'key-signature', unit: 9, name: 'Read the key',
  generate(level, rng) {
    const pool = level >= 2 ? [0, 1, 2, -1, -2, 3, -3] : [0, 1, -1, 2];
    const f = rng.pick(pool);
    const others = rng.shuffle(pool.filter((x) => x !== f)).slice(0, 2);
    const opts = rng.shuffle([f, ...others]);
    const tonic = 60 + (((f * 7) % 12) + 12) % 12;
    const show = sc([it(tonic >= 66 ? tonic - 12 : tonic, 'w')], { keyFifths: f });
    return { mode: 'name', play: show, show: { ...show, items: [] }, solution: opts.indexOf(f), options: opts.map((x) => keyName(x)), keys: [], showTarget: true };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `${t.options![t.solution as number]} major`);
  },
});
add({
  id: 'transpose', unit: 9, name: 'Move it home',
  generate(level, rng) {
    const notes = walk(rng, 60, 4, 2, 1);
    const shift = rng.pick([7, 5, 2]);
    const fifths = FIFTHS[(60 + shift) % 12] ?? 0;
    const target = sc(notes.map((m) => it(m + shift)), { keyFifths: fifths });
    const show = sc([it(notes[0] + shift)], { keyFifths: fifths });
    const original = sc(notes.map((m) => it(m)));
    return { mode: 'write', play: original, show, target, solution: target, keys: keysFor(9), placeOnStaff: true, piano: true };
  },
  check: exact,
});

// Unit 10
add({
  id: 'add-bass', unit: 10, name: 'Add the bass',
  generate(level, rng) {
    const prog = rng.pick([[1, 4, 5, 1], [1, 6, 4, 5], [1, 5, 6, 4]]);
    const mel = prog.map((d) => rng.pick(diatonicTriad(72, 'major', d).notes));
    const bass = prog.map((d) => diatonicTriad(48, 'major', d).root);
    const target = sc([...mel.map((m) => it(m)), ...bass.map((m) => it(m, 'q', { staff: 'bass' }))], { clef: 'grand' });
    return { mode: 'write', play: target, show: sc(mel.map((m) => it(m)), { clef: 'grand' }), target, solution: target, keys: keysFor(10), placeOnStaff: true, piano: true };
  },
  check(t, r) {
    const want = t.target!.items.filter((i) => i.staff === 'bass').map((i) => pc(i.pitches[0]));
    const got = (r as Score).items.filter((i) => i.staff === 'bass').map((i) => pc(i.pitches[0] ?? -1));
    const same = want.filter((p, i) => p === got[i]).length;
    return ok(same === want.length && got.length === want.length, same / want.length, `${same} of ${want.length} roots`);
  },
});
add({
  id: 'two-endings', unit: 10, name: 'Two endings',
  generate(level, rng) {
    const s = melodyScore(rng, 60, 2, 1);
    const settle = rng.chance(0.5);
    const last = s.items.length - 1 - [...s.items].reverse().findIndex((i) => i.pitches.length);
    const items = s.items.map((x, i) => (i === last ? { ...x, pitches: [settle ? 60 : 67] } : x));
    const sol = sc(items);
    return { mode: 'write', play: sol, show: sc(s.items.slice(0, last)), target: sol, solution: sol, keys: keysFor(10), placeOnStaff: true, piano: true, freeform: true, tonic: 60, prompt: settle ? 'settle' : 'open' };
  },
  check(t, r) {
    const ps = pitchesOf(r as Score);
    const lastP = ps[ps.length - 1];
    const wantSettle = t.prompt === 'settle';
    const homeEnd = lastP !== undefined && pc(lastP) === 0;
    const c = fillsMeter(r as Score) && (wantSettle ? homeEnd : lastP !== undefined && !homeEnd);
    return ok(c, c ? 1 : 0.3, wantSettle ? (homeEnd ? 'Settled' : 'End on C to settle') : homeEnd ? 'That settled; leave it open' : 'Left open');
  },
});

// Unit 11
add({
  id: 'transcribe-passes', unit: 11, name: 'Transcribe',
  generate(level, rng) {
    const target = melodyScore(rng, 60, level >= 3 ? 2 : 1, level);
    return { mode: 'write', play: target, show: sc([target.items[0]], { meter: target.meter }), target, solution: target, keys: keysFor(11), placeOnStaff: true, piano: true };
  },
  check: exact,
});
add({
  id: 'spot-the-edit-page', unit: 11, name: 'Page vs sound',
  generate(level, rng) {
    const show = melodyScore(rng, 60, 2, level);
    const idxs = show.items.map((x, i) => (x.pitches.length && i > 0 ? i : -1)).filter((i) => i >= 0);
    const k = rng.pick(idxs);
    const play = { ...show, items: show.items.map((x, i) => (i === k ? { ...x, pitches: [x.pitches[0] + rng.pick([1, -1, 2, -2])] } : x)) };
    return { mode: 'pick-note', play, show, solution: k, keys: [], showTarget: true };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `Note ${(t.solution as number) + 1} was different`);
  },
});

// Unit 12
add({
  id: 'follow-excerpt', unit: 12, name: 'Where did it stop?',
  generate(level, rng) {
    const mel = melodyScore(rng, 60, 2, 2);
    const bass = [1, 4, 5, 1].slice(0, 2).map((d) => it(diatonicTriad(48, 'major', d).root, 'w', { staff: 'bass' }));
    const show = sc([...mel.items, ...bass], { clef: 'grand' });
    const noteIdx = mel.items.map((x, i) => (x.pitches.length ? i : -1)).filter((i) => i >= 2);
    const stop = rng.pick(noteIdx.slice(0, -1));
    const play = { ...show, items: show.items.filter((x, i) => x.staff === 'bass' || i <= stop) };
    return { mode: 'pick-note', play, show, solution: stop, keys: [], showTarget: true };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, `It stopped on note ${(t.solution as number) + 1}`);
  },
});
add({
  id: 'fill-measure', unit: 12, name: 'Fill the missing bar',
  generate(level, rng) {
    const target = melodyScore(rng, 60, 3, 2);
    const bb = barBeats(target);
    let acc = 0;
    const bar = target.items.map((x) => { const b = Math.floor((acc + 1e-6) / bb); acc += itemBeats(x); return b; });
    const show = sc(target.items.filter((_, i) => bar[i] === 0), { meter: target.meter });
    const tail = target.items.filter((_, i) => bar[i] === 1);
    const solution = sc([...show.items, ...tail], { meter: target.meter });
    return { mode: 'write', play: solution, show, target: solution, solution, keys: keysFor(12), placeOnStaff: true, piano: true };
  },
  check: exact,
});
add({
  id: 'marks', unit: 12, name: 'Tied or not?',
  generate(level, rng) {
    const notes = walk(rng, 60, 3, 1, 3);
    const tied = sc([it(notes[0]), it(notes[1], 'q', { tie: true }), it(notes[1]), it(notes[2])]);
    const plain = sc([it(notes[0]), it(notes[1]), it(notes[1]), it(notes[2])]);
    const isTied = rng.chance(0.5);
    const page = isTied ? tied : plain, other = isTied ? plain : tied;
    const versions = rng.shuffle([page, other]);
    return { mode: 'name', show: page, solution: versions.indexOf(page), options: ['A', 'B'], optionPlays: versions, keys: [], showTarget: true, prompt: isTied ? 'tied' : 'plain' };
  },
  check(t, r) {
    const c = r === t.solution;
    return ok(c, c ? 1 : 0, t.prompt === 'tied' ? 'The tie joins the two notes' : 'No tie: two separate notes');
  },
});

// Unit 13
add({
  id: 'transcribe-final', unit: 13, name: 'Final transcription',
  generate(level, rng) {
    const target = melodyScore(rng, rng.pick([60, 67]), 2, 3);
    return { mode: 'write', play: target, show: sc([target.items[0]], { meter: target.meter, keyFifths: target.keyFifths }), target, solution: target, keys: keysFor(13), placeOnStaff: true, piano: true };
  },
  check: exact,
});
add({
  id: 'compose', unit: 13, name: 'Write a piece',
  generate(level, rng) {
    const tonic = rng.pick([60, 67, 65]);
    const fifths = FIFTHS[pc(tonic)] ?? 0;
    const sol = melodyScore(rng, tonic, 4, 2, { keyFifths: fifths, clef: 'grand' });
    return { mode: 'write', show: sc([], { keyFifths: fifths, clef: 'grand' }), target: sol, solution: sol, keys: keysFor(13), placeOnStaff: true, piano: true, freeform: true, tonic };
  },
  check(t, r) {
    const s = r as Score;
    const ps = s.items.filter((i) => i.staff === 'treble' && i.pitches.length).map((i) => i.pitches[i.pitches.length - 1]);
    const bars = s.items.filter((i) => i.staff === 'treble').reduce((a, i) => a + itemBeats(i), 0) / barBeats(s);
    const home = ps.length > 0 && pc(ps[ps.length - 1]) === pc(t.tonic!);
    const full = fillsMeter(s) && bars >= 4 && bars <= 8;
    const c = home && full;
    return ok(c, (home ? 0.5 : 0) + (full ? 0.5 : 0), !full ? 'Write 4 to 8 full bars' : !home ? `End on ${pcName(t.tonic!)}` : 'A finished piece');
  },
});

export const NOTATION: Record<string, ExerciseDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
