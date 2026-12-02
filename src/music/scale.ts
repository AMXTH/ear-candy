import type { Midi } from './pitch';
import type { Quality } from './chord';

export type Mode = 'major' | 'minor';
export const SCALE: Record<Mode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

/** count ascending scale notes starting on tonic. */
export function scaleNotes(tonic: Midi, mode: Mode, count: number): Midi[] {
  return Array.from({ length: count }, (_, i) => degreeNote(tonic, mode, i + 1));
}

/** Degree 1-based, may exceed 7 or be < 1 (wraps by octave). */
export function degreeNote(tonic: Midi, mode: Mode, degree: number): Midi {
  const i = degree - 1;
  const oct = Math.floor(i / 7);
  const idx = ((i % 7) + 7) % 7;
  return tonic + 12 * oct + SCALE[mode][idx];
}

export function diatonicTriad(tonic: Midi, mode: Mode, degree: number): { root: Midi; quality: Quality; notes: Midi[] } {
  const notes = [0, 2, 4].map((o) => degreeNote(tonic, mode, degree + o));
  const a = notes[1] - notes[0], b = notes[2] - notes[0];
  const quality: Quality = a === 4 ? (b === 8 ? 'aug' : 'maj') : b === 6 ? 'dim' : 'min';
  return { root: notes[0], quality, notes };
}

export function inScale(m: Midi, tonic: Midi, mode: Mode): boolean {
  return SCALE[mode].includes((((m - tonic) % 12) + 12) % 12);
}

/** Flat keys (F, Bb, Eb, Ab, Db, Gb majors and their relative minors) spell with flats. */
export function spellingFor(tonic: Midi, mode: Mode): 'sharp' | 'flat' {
  const majorPc = (((tonic + (mode === 'minor' ? 3 : 0)) % 12) + 12) % 12;
  return [5, 10, 3, 8, 1, 6].includes(majorPc) ? 'flat' : 'sharp';
}
