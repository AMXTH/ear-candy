import type { Rng } from '../music/rng';
import type { NoteEvent } from '../audio/engine';
import { degreeNote, diatonicTriad, type Mode } from '../music/scale';
import { voiceProgression } from '../music/progression';
import { pc } from '../music/pitch';
import { STYLES, type StyleId } from './styles';

export type Piece = {
  events: NoteEvent[];
  bass: number[]; // per beat
  bassRoots: number[]; // per bar
  degrees: number[]; // per bar
  changes: number[]; // seconds
  bpm: number;
  barSec: number;
  key: { tonic: number; mode: Mode };
};

const n = (midi: number, time: number, dur: number, vel: number): NoteEvent => ({ midi, time, dur, vel });

export function degreesFor(style: StyleId, bars: number, rng: Rng): number[] {
  const cycle = rng.pick(STYLES[style].progs);
  const d = Array.from({ length: bars }, (_, i) => cycle[i % cycle.length]);
  d[bars - 1] = 1;
  if (d[bars - 2] === 1) d[bars - 2] = 5;
  return d;
}

export function composePiece(style: StyleId, tonic: number, mode: Mode, bars: 4 | 8 | 16, rng: Rng, degrees?: number[]): Piece {
  const S = STYLES[style];
  const bpm = rng.int(S.bpm[0], S.bpm[1]);
  const beat = 60 / bpm;
  const barSec = beat * 4;
  const swing = (b: number) => (S.swing && Math.abs((b % 1) - 0.5) < 1e-6 ? Math.floor(b) + 2 / 3 : b);
  const T = (bar: number, b: number) => (bar * 4 + swing(b)) * beat;
  const degs = degrees ?? degreesFor(style, bars, rng);
  const reg = 36 + ((pc(tonic) - 36 + 120) % 12);
  const chords = voiceProgression({ tonic, mode, degrees: degs }, reg);
  const ev: NoteEvent[] = [];
  const bass: number[] = [];
  const bassRoots: number[] = [];

  chords.forEach((c, bar) => {
    const deg = degs[bar];
    const root = c[0];
    bassRoots.push(root);
    let upper = c.slice(1);
    if (S.sevenths) {
      const sev = degreeNote(tonic, mode, deg + 6);
      let s7 = upper[0] + ((pc(sev) - pc(upper[0]) + 12) % 12);
      if (upper.includes(s7)) s7 += 12;
      upper = [...upper, s7].sort((a, b) => a - b);
    }
    // bass
    if (S.walk && bar < chords.length - 1) {
      const next = chords[bar + 1]?.[0] ?? root;
      const tri = diatonicTriad(tonic - 24, mode, deg).notes.map((x) => reg + ((pc(x) - pc(reg) + 12) % 12));
      const line = [root, tri[1] < root ? tri[1] + 12 : tri[1], tri[2] < root ? tri[2] + 12 : tri[2], next + (next > root ? -1 : 1)];
      line.forEach((m, b) => { ev.push(n(m, T(bar, b), beat * 0.9, 0.5)); bass.push(m); });
    } else {
      ev.push(n(root, T(bar, 0), beat * 1.9, 0.52));
      ev.push(n(style === 'gospel' ? root - 12 >= 28 ? root - 12 : root : root, T(bar, 2), beat * 1.9, 0.45));
      bass.push(root, root, root, root);
    }
    // comping
    const v = 0.34;
    switch (S.comp) {
      case 'arp':
        [...upper, upper[1] + 12, ...upper.slice().reverse()].slice(0, 8).forEach((m, k) => ev.push(n(m, T(bar, k * 0.5), beat * 0.9, v)));
        break;
      case 'broken':
        [0, 2, 1, 2, 0, 2, 1, 2].forEach((ix, k) => ev.push(n(upper[ix], T(bar, k * 0.5), beat * 0.45, v)));
        break;
      case 'pulse':
        for (let k = 0; k < 8; k++) upper.forEach((m) => ev.push(n(m, T(bar, k * 0.5), beat * 0.4, k % 2 ? v * 0.75 : v)));
        break;
      case 'shell':
        [1, 3].forEach((b) => upper.forEach((m) => ev.push(n(m, T(bar, b), beat * 0.5, v))));
        if (style === 'blues') upper.forEach((m) => ev.push(n(m, T(bar, 2.5), beat * 0.3, v * 0.8)));
        break;
      case 'gospel':
        [0, 1, 2, 3].forEach((b) => upper.forEach((m) => ev.push(n(m, T(bar, b), beat * 0.85, b === 0 ? v * 1.1 : v * 0.85))));
        break;
      case 'lazy':
        upper.forEach((m, k) => ev.push(n(m, T(bar, 0) + k * 0.025, beat * 1.4, v)));
        upper.forEach((m) => ev.push(n(m, T(bar, 1.5), beat * 1.2, v * 0.8)));
        break;
      default:
        upper.forEach((m) => ev.push(n(m, T(bar, 0), barSec * 0.9, v)));
    }
  });

  // melody
  let prev = degreeNote(tonic, mode, 5) + 12;
  if (prev > 84) prev -= 12;
  degs.forEach((deg, bar) => {
    if (bar === degs.length - 1) {
      const home = [tonic + 12, tonic + 24, tonic].reduce((b, x) => (Math.abs(x - prev) < Math.abs(b - prev) ? x : b));
      ev.push(n(home, T(bar, 0), barSec * 0.95, 0.6));
      return;
    }
    const tones = diatonicTriad(tonic, mode, deg).notes.map(pc);
    for (const b of rng.pick(STYLES[style].melody)) {
      const cands: number[] = [];
      for (let m = prev - 5; m <= prev + 5; m++) {
        if (m < 64 || m > 86) continue;
        if (tones.includes(pc(m)) || (rng.chance(0.25) && [0, 2, 4, 5, 7, 9, 11].includes((pc(m) - pc(tonic) + 12) % 12))) cands.push(m);
      }
      const m = cands.length ? rng.pick(cands) : prev;
      ev.push(n(m, T(bar, b), beat * 0.9, 0.58));
      prev = m;
    }
  });

  ev.sort((a, b) => a.time - b.time);
  const changes = degs.map((d, i) => (i > 0 && d !== degs[i - 1] ? i * barSec : -1)).filter((t) => t >= 0);
  return { events: ev, bass, bassRoots, degrees: degs, changes, bpm, barSec, key: { tonic, mode } };
}
