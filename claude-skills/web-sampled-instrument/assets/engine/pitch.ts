export type Midi = number;
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** 60 → "C4" */
export const noteName = (m: Midi): string => SHARP[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
