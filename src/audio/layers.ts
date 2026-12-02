import { noteName, type Midi } from '../music/pitch';

export type Layer = 4 | 8 | 12 | 16;
export const LAYERS: Layer[] = [4, 8, 12, 16];

/** Salamander V3 roots: A0 (21) to C8 (108), every minor third. */
export const SAMPLE_ROOTS: Midi[] = Array.from({ length: 30 }, (_, i) => 21 + i * 3);

export function nearestSample(m: Midi): Midi {
  return SAMPLE_ROOTS.reduce((best, r) => (Math.abs(r - m) < Math.abs(best - m) ? r : best));
}

export function layerFor(vel: number): Layer {
  if (vel < 0.3) return 4;
  if (vel < 0.55) return 8;
  if (vel < 0.8) return 12;
  return 16;
}

export function fallbackLayer(want: number, loaded: Set<number>): number | null {
  let best: number | null = null;
  for (const l of loaded) {
    if (best === null || Math.abs(l - want) < Math.abs(best - want) || (Math.abs(l - want) === Math.abs(best - want) && l < best)) best = l;
  }
  return best;
}

export const sampleFile = (root: Midi, layer: number): string => `${noteName(root).replace('#', 's')}v${layer}.mp3`;
/** Release samples are numbered by piano key (A0 = 1). */
export const releaseFile = (m: Midi): string => `rel/rel${m - 20}.mp3`;
