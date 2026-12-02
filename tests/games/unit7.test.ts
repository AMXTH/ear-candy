import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { brightGenerate, brightJudge, flipGenerate, flipJudge, CLOCK } from '../../src/games/mood/logic';
import { qualityOf, rootOf } from '../../src/music/chord';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

describe('bright / shade', () => {
  it('the answer is the chord quality, major or minor', () => {
    many(120, (i) => brightGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const notes = r.segments[0].map((e) => e.midi);
      expect(['maj', 'min']).toContain(r.answer);
      expect(qualityOf(notes)).toBe(r.answer);
    });
  });
  it('root position before level 7', () => {
    many(80, (i) => brightGenerate(1 + (i % 6), createRng(i))).forEach((r) => {
      const notes = r.segments[0].map((e) => e.midi);
      expect(Math.min(...notes)).toBe(rootOf(notes));
    });
  });
  it('levels 1-2 use C', () => {
    many(40, (i) => brightGenerate(1 + (i % 2), createRng(i))).forEach((r) => expect(rootOf(r.segments[0].map((e) => e.midi))! % 12).toBe(0));
  });
  it('the clock tightens', () => expect(CLOCK[0]).toBeGreaterThan(CLOCK[7]));
  it('judge, including a timeout', () => {
    const r = brightGenerate(1, createRng(1));
    expect(brightJudge(r, r.answer).correct).toBe(true);
    expect(brightJudge(r, 'timeout').correct).toBe(false);
  });
});

describe('flip', () => {
  it('the two chords differ in exactly one voice, by a half step, major against minor', () => {
    many(80, (i) => flipGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const a = r.segments[0].map((e) => e.midi), b = r.segments[1].map((e) => e.midi);
      const diff = a.map((x, k) => (x !== b[k] ? k : -1)).filter((k) => k >= 0);
      expect(diff).toEqual([r.answer]);
      expect(Math.abs(a[r.answer] - b[r.answer])).toBe(1);
      expect(new Set([qualityOf(a), qualityOf(b)])).toEqual(new Set(['maj', 'min']));
    });
  });
  it('root position (middle voice) before level 4', () => {
    many(40, (i) => flipGenerate(1 + (i % 3), createRng(i))).forEach((r) => expect(r.answer).toBe(1));
  });
  it('judge', () => {
    const r = flipGenerate(5, createRng(2));
    expect(flipJudge(r, r.answer).correct).toBe(true);
  });
});
