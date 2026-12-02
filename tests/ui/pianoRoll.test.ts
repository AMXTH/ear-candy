import { describe, it, expect } from 'vitest';
import { keyRange } from '../../src/ui/PianoRoll';

const e = (midi: number) => ({ midi, time: 0, dur: 1, vel: 0.5 });

describe('keyRange', () => {
  it('spans at least two octaves from C to B', () => {
    const [lo, hi] = keyRange([e(64), e(67)]);
    expect(lo % 12).toBe(0);
    expect(hi % 12).toBe(11);
    expect(hi - lo).toBeGreaterThanOrEqual(23);
    expect(lo).toBeLessThanOrEqual(64);
    expect(hi).toBeGreaterThanOrEqual(67);
  });
  it('covers wide spans', () => {
    const [lo, hi] = keyRange([e(40), e(80)]);
    expect(lo).toBeLessThanOrEqual(40);
    expect(hi).toBeGreaterThanOrEqual(80);
  });
  it('defaults when empty', () => expect(keyRange([])).toEqual([48, 71]));
});
