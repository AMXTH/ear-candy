import type { Midi } from './pitch';

export type IntervalClass = 'same' | 'step' | 'skip' | 'leap' | 'octave';

export const semis = (a: Midi, b: Midi): number => b - a;

export function intervalClass(a: Midi, b: Midi): IntervalClass {
  const d = Math.abs(b - a);
  if (d === 0) return 'same';
  if (d <= 2) return 'step';
  if (d <= 4) return 'skip';
  if (d === 12) return 'octave';
  return 'leap';
}

export const INTERVAL_NAMES = [
  'unison', 'minor 2nd', 'major 2nd', 'minor 3rd', 'major 3rd', 'perfect 4th', 'tritone',
  'perfect 5th', 'minor 6th', 'major 6th', 'minor 7th', 'major 7th', 'octave',
];
