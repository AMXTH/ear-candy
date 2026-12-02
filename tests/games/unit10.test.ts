import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { switchGenerate, switchJudge, settledGenerate, settledJudge, matchFlips } from '../../src/games/changes/logic';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
type SM = { degrees: number[]; changes: number[]; barSec: number };

describe('switchboard', () => {
  it('changes are exactly the bars where the chord differs from the previous bar', () => {
    many(80, (i) => switchGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const m = r.meta as SM;
      const expected = m.degrees.map((d, k) => (k > 0 && d !== m.degrees[k - 1] ? k * m.barSec : -1)).filter((t) => t >= 0);
      expect(m.changes).toEqual(expected);
      expect(m.changes.length).toBeGreaterThan(0);
    });
  });
  it('early levels change every bar', () => {
    many(30, (i) => switchGenerate(1, createRng(i))).forEach((r) => {
      const m = r.meta as SM;
      expect(m.changes).toHaveLength(m.degrees.length - 1);
    });
  });
  it('ends on the home chord', () => {
    many(30, (i) => switchGenerate(4, createRng(i))).forEach((r) => {
      const m = r.meta as SM;
      expect(m.degrees[m.degrees.length - 1]).toBe(1);
    });
  });
  it('matchFlips: perfect is 1, a flip within 250ms counts, extra flips cost', () => {
    expect(matchFlips([2, 4, 6], [2.1, 3.8, 6.2]).f1).toBeCloseTo(1);
    expect(matchFlips([2, 4, 6], [2.3, 4, 6]).f1).toBeCloseTo(2 / 3 * 1, 1);
    expect(matchFlips([2, 4], [2, 4, 5, 7]).f1).toBeCloseTo(2 / 3, 2);
    expect(matchFlips([2, 4], []).f1).toBe(0);
  });
  it('judge', () => {
    const r = switchGenerate(2, createRng(3));
    expect(switchJudge(r, (r.meta as SM).changes).correct).toBe(true);
    expect(switchJudge(r, []).correct).toBe(false);
  });
});

describe('settled or moving', () => {
  it('settled endings land on I, moving ones do not', () => {
    many(80, (i) => settledGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const d = (r.meta as { degrees: number[] }).degrees;
      if (r.answer === 'settled') expect(d[d.length - 1]).toBe(1);
      else expect(d[d.length - 1]).not.toBe(1);
    });
  });
  it('judge', () => {
    const r = settledGenerate(1, createRng(1));
    expect(settledJudge(r, r.answer).correct).toBe(true);
  });
});
