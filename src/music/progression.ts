import { pc, type Midi } from './pitch';
import { diatonicTriad, type Mode } from './scale';

export type Prog = { tonic: Midi; mode: Mode; degrees: number[] };

/**
 * Voices each chord as [bass, ...3 upper voices]. Bass is the chord root placed in the octave at/above `register`.
 * Upper voices (in the octave above the bass register) pick the inversion closest to the previous chord.
 */
export function voiceProgression(p: Prog, register: Midi): Midi[][] {
  let prev: Midi[] | null = null;
  return p.degrees.map((deg) => {
    const tri = diatonicTriad(p.tonic, p.mode, deg);
    const bass = register + ((pc(tri.root) - pc(register) + 12) % 12);
    const upperBase = register + 12;
    const options: Midi[][] = [];
    for (let inv = 0; inv < 3; inv++) {
      for (const oct of [0, 12]) {
        const pcs = tri.notes.map((n) => pc(n));
        const rotated = [...pcs.slice(inv), ...pcs.slice(0, inv)];
        const v: Midi[] = [];
        let cur = upperBase + oct + ((rotated[0] - pc(upperBase) + 12) % 12);
        v.push(cur);
        for (let k = 1; k < 3; k++) {
          let n = cur + ((rotated[k] - pc(cur) + 12) % 12);
          if (n === cur) n += 12;
          v.push(n);
          cur = n;
        }
        if (v[0] > bass && v[2] <= upperBase + 24) options.push(v);
      }
    }
    const pickBest = (opts: Midi[][]) =>
      prev
        ? opts.reduce((best, o) => (cost(o, prev!) < cost(best, prev!) ? o : best))
        : opts.reduce((best, o) => (Math.abs(o[1] - (upperBase + 7)) < Math.abs(best[1] - (upperBase + 7)) ? o : best));
    const upper = pickBest(options);
    prev = upper;
    return [bass, ...upper];
  });
}

const cost = (a: Midi[], b: Midi[]) => a.reduce((s, n, i) => s + Math.abs(n - b[i]), 0);
