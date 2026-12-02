import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { anchorGenerate, anchorJudge } from '../../src/games/anchor/logic';
import { rootOf } from '../../src/music/chord';
import { pc } from '../../src/music/pitch';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

describe('anchor', () => {
  it('the answer pad sounds the chord root', () => {
    many(120, (i) => anchorGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const { chord, pads } = r.meta as { chord: number[]; pads: number[] };
      expect(pc(pads[r.answer])).toBe(pc(rootOf(chord)!));
      expect([...pads].sort()).toEqual([...chord].sort());
    });
  });
  it('root is the bass in levels 1-3', () => {
    many(60, (i) => anchorGenerate(1 + (i % 3), createRng(i))).forEach((r) => {
      const { chord } = r.meta as { chord: number[] };
      expect(Math.min(...chord)).toBe(rootOf(chord));
    });
  });
  it('inversions appear from level 4', () => {
    const inverted = many(80, (i) => anchorGenerate(5, createRng(i))).filter((r) => {
      const { chord } = r.meta as { chord: number[] };
      return Math.min(...chord) !== rootOf(chord);
    });
    expect(inverted.length).toBeGreaterThan(30);
  });
  it('judge', () => {
    const r = anchorGenerate(4, createRng(8));
    expect(anchorJudge(r, r.answer).correct).toBe(true);
    expect(anchorJudge(r, (r.answer + 1) % 3).correct).toBe(false);
  });
});
