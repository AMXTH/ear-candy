import { pc, type Midi } from './pitch';

export type Quality = 'maj' | 'min' | 'dim' | 'aug';
export const QUALITY_STEPS: Record<Quality, [number, number, number]> = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
};

export function buildChord(root: Midi, q: Quality, inversion: 0 | 1 | 2 = 0): Midi[] {
  const notes = QUALITY_STEPS[q].map((s) => root + s);
  for (let i = 0; i < inversion; i++) notes.push(notes.shift()! + 12);
  return notes;
}

/** Root and quality of a triad in any voicing, or null. Augmented triads are symmetric, so the bass is taken as root. */
export function analyzeTriad(notes: Midi[]): { root: Midi; quality: Quality } | null {
  if (notes.length < 3) return null;
  const pcs = [...new Set(notes.map(pc))];
  if (pcs.length !== 3) return null;
  const bass = Math.min(...notes);
  const candidates = [...pcs].sort((a, b) => ((a - pc(bass) + 12) % 12) - ((b - pc(bass) + 12) % 12));
  for (const r of candidates) {
    const rel = pcs.map((p) => (p - r + 12) % 12).sort((a, b) => a - b);
    for (const q of ['maj', 'min', 'dim', 'aug'] as Quality[]) {
      const st = QUALITY_STEPS[q];
      if (rel[0] === st[0] && rel[1] === st[1] && rel[2] === st[2]) {
        // root midi: the lowest sounding note with this pitch class at or below... nearest the bass
        const rootMidi = notes.filter((n) => pc(n) === r).sort((a, b) => a - b)[0];
        const base = rootMidi - 12 * Math.ceil((rootMidi - bass) / 12);
        return { root: base <= bass - 12 ? base + 12 : base, quality: q };
      }
    }
  }
  return null;
}

/** Root nearest at/below the bass (so [64,67,72] → 60). */
export function rootOf(notes: Midi[]): Midi | null {
  return analyzeTriad(notes)?.root ?? null;
}

export function qualityOf(notes: Midi[]): Quality | null {
  return analyzeTriad(notes)?.quality ?? null;
}
