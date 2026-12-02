export type Midi = number;
export type Spelling = 'sharp' | 'flat';
export type Letter = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const pc = (m: Midi): number => ((m % 12) + 12) % 12;
export const octaveOf = (m: Midi): number => Math.floor(m / 12) - 1;

export function noteName(m: Midi, prefer: Spelling = 'sharp'): string {
  return (prefer === 'flat' ? FLAT : SHARP)[pc(m)] + octaveOf(m);
}

export function pcName(m: Midi, prefer: Spelling = 'sharp'): string {
  return (prefer === 'flat' ? FLAT : SHARP)[pc(m)];
}

export function parseNote(s: string): Midi {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(s.trim());
  if (!m) throw new Error(`bad note: ${s}`);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return (Number(m[3]) + 1) * 12 + LETTER_PC[m[1]] + acc;
}

export const freq = (m: Midi, a4 = 440): number => a4 * 2 ** ((m - 69) / 12);

export function letterOf(m: Midi, prefer: Spelling = 'sharp'): Letter {
  return pcName(m, prefer)[0] as Letter;
}

export const LETTERS: Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const isBlack = (m: Midi): boolean => [1, 3, 6, 8, 10].includes(pc(m));
