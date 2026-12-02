import type { NoteEvent } from './engine';

/** Answer feedback, played on the piano itself so it sits in the same world. */
export function cueEvents(kind: 'good' | 'bad'): NoteEvent[] {
  return kind === 'good'
    ? [{ midi: 84, time: 0, dur: 0.18, vel: 0.28 }, { midi: 88, time: 0.08, dur: 0.3, vel: 0.32 }]
    : [{ midi: 43, time: 0, dur: 0.35, vel: 0.3 }];
}

export function joinSegments(segments: NoteEvent[][], gap: number): NoteEvent[] {
  const out: NoteEvent[] = [];
  let offset = 0;
  for (const seg of segments) {
    if (seg.length === 0) continue;
    for (const e of seg) out.push({ ...e, time: e.time + offset });
    offset += seg.reduce((m, e) => Math.max(m, e.time + e.dur), 0) + gap;
  }
  return out;
}

export const endOf = (events: NoteEvent[]): number => events.reduce((m, e) => Math.max(m, e.time + e.dur), 0);
