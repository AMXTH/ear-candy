import type { NoteEvent } from '../../audio/engine';
import type { Round } from './types';

export const LOW = 36;
export const HIGH = 96;

export const note = (midi: number, time = 0, dur = 0.9, vel = 0.6): NoteEvent => ({ midi, time, dur, vel });

/** Notes in a row. */
export const seq = (midis: number[], step = 0.55, dur = 0.6, vel = 0.6): NoteEvent[] => midis.map((m, i) => note(m, i * step, dur, vel));

export const chord = (midis: number[], time = 0, dur = 1.6, vel = 0.55): NoteEvent[] => midis.map((m) => note(m, time, dur, vel));

/** Rhythm hits (beats) on one pitch. */
export const hits = (midi: number, starts: number[], bpm: number, dur = 0.25, vel = 0.62, accents: number[] = []): NoteEvent[] =>
  starts.map((b, i) => note(midi, (b * 60) / bpm, dur, accents.includes(i) ? Math.min(1, vel + 0.25) : vel));

export const clampMidi = (m: number) => Math.max(LOW, Math.min(HIGH, m));

/** Round with id/seed filled in by the runner. */
export function round<A>(level: number, segments: NoteEvent[][], answer: A, reveal: NoteEvent[], meta?: Record<string, unknown>): Round<A> {
  return { id: '', seed: 0, level, segments, answer, reveal, meta };
}

export const flat = (segs: NoteEvent[][], gap = 0.3): NoteEvent[] => {
  const out: NoteEvent[] = [];
  let t = 0;
  for (const s of segs) {
    for (const e of s) out.push({ ...e, time: e.time + t });
    t += s.reduce((m, e) => Math.max(m, e.time + e.dur), 0) + gap;
  }
  return out;
};
