import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { editGenerate, editJudge, nudgeGenerate, nudgeJudge } from '../../src/games/edit/logic';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
type Meta = { orig: number[]; edited: number[]; origDur: number[]; editedDur: number[]; kind: string };

describe('spot the edit', () => {
  it('exactly one index differs between the original and the edit', () => {
    many(120, (i) => editGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const m = r.meta as Meta;
      const diffs = m.orig.map((p, k) => (p !== m.edited[k] || m.origDur[k] !== m.editedDur[k] ? k : -1)).filter((k) => k >= 0);
      expect(diffs).toEqual([r.answer]);
    });
  });
  it('levels 1-4 move one note by a half step only', () => {
    many(80, (i) => editGenerate(1 + (i % 4), createRng(i))).forEach((r) => {
      const m = r.meta as Meta;
      expect(m.kind).toBe('pitch');
      expect(Math.abs(m.edited[r.answer] - m.orig[r.answer])).toBe(1);
    });
  });
  it('later levels can change a duration instead', () => {
    expect(many(120, (i) => editGenerate(7, createRng(i))).some((r) => (r.meta as Meta).kind === 'dur')).toBe(true);
  });
  it('phrases get longer', () => {
    expect((editGenerate(1, createRng(1)).meta as Meta).orig).toHaveLength(4);
    expect((editGenerate(8, createRng(1)).meta as Meta).orig.length).toBeGreaterThanOrEqual(6);
  });
  it('the segments are the original then the edit', () => {
    const r = editGenerate(3, createRng(4));
    const m = r.meta as Meta;
    expect(r.segments[0].map((e) => e.midi)).toEqual(m.orig);
    expect(r.segments[1].map((e) => e.midi)).toEqual(m.edited);
  });
  it('judge', () => {
    const r = editGenerate(2, createRng(2));
    expect(editJudge(r, r.answer).correct).toBe(true);
    expect(editJudge(r, (r.answer + 1) % 4).correct).toBe(false);
  });
});

describe('nudge', () => {
  it('the wrong note is a half step off at levels 1-4', () => {
    many(60, (i) => nudgeGenerate(1 + (i % 4), createRng(i))).forEach((r) => {
      const { wrong, index, orig } = r.meta as { wrong: number; index: number; orig: number[] };
      expect(Math.abs(wrong - orig[index])).toBe(1);
      expect(r.answer).toBe(orig[index]);
    });
  });
  it('judge accepts only the original pitch', () => {
    const r = nudgeGenerate(5, createRng(3));
    expect(nudgeJudge(r, r.answer).correct).toBe(true);
    expect(nudgeJudge(r, r.answer + 1).correct).toBe(false);
  });
});
