import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { hits, note, round } from '../core/gen';

const PULSE = 67;
const HIT_COUNT = [3, 4, 4, 5, 5, 6, 7, 8];

function durPool(level: number): number[][] {
  const pool: number[][] = [[1], [1], [2]];
  if (level >= 3) pool.push([0.5, 0.5], [0.5, 0.5]);
  if (level >= 5) pool.push([1.5, 0.5]);
  if (level >= 6) pool.push([-1, 1]); // rest then a hit
  if (level >= 7) pool.push([0.75, 0.25], [0.5, 1, 0.5]);
  return pool;
}

/** Hit start times in beats. Negative durations are rests. */
export function rhythmBeats(level: number, rng: Rng): number[] {
  const want = HIT_COUNT[level - 1] ?? 8;
  const pool = durPool(level);
  const starts: number[] = [];
  let t = 0;
  while (starts.length < want) {
    for (const d of rng.pick(pool)) {
      if (starts.length >= want) break;
      if (d < 0) { t += -d; continue; }
      starts.push(t);
      t += d;
    }
  }
  return starts;
}

export type TapAnswer = { hitsMs: number[]; bpm: number; beats: number[] };

export function tapGenerate(level: number, rng: Rng): Round<TapAnswer> {
  const bpm = Math.min(100, 70 + level * 3 + rng.int(0, 6));
  const beats = rhythmBeats(level, rng);
  const ev = hits(PULSE, beats, bpm, 0.22);
  return round(level, [ev], { hitsMs: beats.map((b) => (b * 60000) / bpm), bpm, beats }, ev);
}

export function alignTaps(hitsMs: number[], taps: number[]): { score: number; errors: number[] } {
  if (taps.length === 0 || hitsMs.length === 0) return { score: 0, errors: hitsMs.map(() => Infinity) };
  const offset = taps[0] - hitsMs[0];
  const rel = taps.map((t) => t - offset);
  const used = new Set<number>();
  const errors = hitsMs.map((h) => {
    let best = -1, err = Infinity;
    rel.forEach((t, i) => {
      if (used.has(i)) return;
      const e = Math.abs(t - h);
      if (e < err) { err = e; best = i; }
    });
    if (best >= 0) used.add(best);
    return Math.round(err);
  });
  const pts = errors.reduce((s, e) => s + (e <= 90 ? 1 : e <= 150 ? 0.6 : 0), 0);
  return { score: pts / Math.max(hitsMs.length, taps.length), errors };
}

export function tapJudge(r: Round<TapAnswer>, taps: number[]): Judgement {
  const { score, errors } = alignTaps(r.answer.hitsMs, taps);
  const onTime = errors.filter((e) => e <= 150).length;
  const correct = taps.length === r.answer.hitsMs.length && errors.every((e) => e <= 150) && score >= 0.75;
  const detail = taps.length !== r.answer.hitsMs.length ? `${r.answer.hitsMs.length} hits, you tapped ${taps.length}` : `${onTime} of ${errors.length} on time`;
  return { correct, score: Math.round(score * 100) / 100, detail };
}

const STRIPS3 = [[0, 1, 2], [0, 0.5, 1], [0, 1.5, 2], [0, 0.5, 2], [0, 1, 1.5], [0, 2, 2.5], [0, 1, 3], [0, 2, 3]];
const STRIPS4 = [[0, 1, 2, 3], [0, 0.5, 1, 2], [0, 1, 1.5, 2], [0, 1, 2, 2.5], [0, 1.5, 2, 3], [0, 0.5, 1.5, 2], [0, 1, 1.5, 3], [0, 0.5, 2, 3]];

export function gapsGenerate(level: number, rng: Rng): Round<number> {
  const bpm = 88 + level * 2;
  const pool = level <= 3 ? STRIPS3 : STRIPS4;
  const ans = rng.pick(pool);
  let strips: number[][];
  if (level >= 5) {
    const near: number[][] = [];
    for (let i = 1; i < ans.length && near.length < 6; i++) {
      for (const d of [-0.5, 0.5]) {
        const s = [...ans];
        s[i] += d;
        if (s[i] > s[i - 1] && (i === s.length - 1 || s[i] < s[i + 1])) near.push(s);
      }
    }
    strips = [ans, ...rng.shuffle(near).slice(0, 2)];
    if (strips.length < 3) strips.push(...rng.shuffle(pool.filter((p) => p !== ans)).slice(0, 3 - strips.length));
  } else {
    strips = [ans, ...rng.shuffle(pool.filter((p) => p !== ans)).slice(0, 2)];
  }
  strips = rng.shuffle(strips);
  const answer = strips.indexOf(ans);
  const prompt = hits(PULSE, ans, bpm, 0.2);
  return round(level, [prompt, ...strips.map((s) => hits(PULSE, s, bpm, 0.2))], answer, prompt, { strips, bpm });
}

export function gapsJudge(r: Round<number>, pick: number): Judgement {
  const correct = pick === r.answer;
  return { correct, score: correct ? 1 : 0, detail: correct ? 'Right spacing' : `It was strip ${r.answer + 1}` };
}

export function pendulumGenerate(level: number, rng: Rng): Round<number> {
  const meter = rng.pick(level >= 6 ? [2, 3, 4, 6] : [2, 3, 4]);
  const bpm = meter === 6 ? 150 + rng.int(0, 20) : 96 + rng.int(0, 20);
  const bars = meter === 2 ? 6 : meter === 6 ? 3 : 4;
  const down = 0.9 - (level - 1) * 0.03;
  const other = 0.45 + (level - 1) * 0.015;
  const ev = [];
  for (let k = 0; k < meter * bars; k++) {
    const t = (k * 60) / bpm;
    const isDown = k % meter === 0;
    const mid = meter === 6 && k % meter === 3;
    const vel = isDown ? down : mid ? (down + other) / 2 : other;
    ev.push(note(level <= 3 && isDown ? 72 : PULSE, t, 0.18, vel));
    if (level <= 3 && isDown) ev.push(note(48, t, 0.5, 0.45));
  }
  return round(level, [ev], meter, ev, { bpm });
}

export function pendulumJudge(r: Round<number>, pick: number): Judgement {
  const correct = pick === r.answer;
  return { correct, score: correct ? 1 : 0, detail: r.answer === 6 ? 'Two big swings of three' : `Groups of ${r.answer}` };
}
