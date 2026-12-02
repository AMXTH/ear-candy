export type Dur = 'w' | 'h' | 'q' | '8' | '16';
export const DUR_BEATS: Record<Dur, number> = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25 };

export function beats(d: Dur, dots = 0): number {
  let b = DUR_BEATS[d], add = b;
  for (let i = 0; i < dots; i++) { add /= 2; b += add; }
  return b;
}

/** A hit in beats. */
export type Hit = { start: number; len: number };

export const toSeconds = (b: number, bpm: number): number => (b * 60) / bpm;
