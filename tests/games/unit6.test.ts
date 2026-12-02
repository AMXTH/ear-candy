import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { unstackGenerate, unstackJudge, completeGenerate, completeJudge } from '../../src/games/stack/logic';
import { qualityOf } from '../../src/music/chord';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
type UM = { chord: number[]; want: 'top' | 'middle' | 'bottom'; cands: number[] };

describe('unstack', () => {
  it('two notes at levels 1-3, three after', () => {
    expect((unstackGenerate(2, createRng(1)).meta as UM).chord).toHaveLength(2);
    expect((unstackGenerate(5, createRng(1)).meta as UM).chord).toHaveLength(3);
  });
  it('asks only top or bottom before level 6', () => {
    many(80, (i) => unstackGenerate(1 + (i % 5), createRng(i))).forEach((r) => expect((r.meta as UM).want).not.toBe('middle'));
    expect(many(80, (i) => unstackGenerate(7, createRng(i))).some((r) => (r.meta as UM).want === 'middle')).toBe(true);
  });
  it('the answer candidate is the requested voice, exactly once', () => {
    many(80, (i) => unstackGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const m = r.meta as UM;
      const sorted = [...m.chord].sort((a, b) => a - b);
      const target = m.want === 'top' ? sorted[sorted.length - 1] : m.want === 'bottom' ? sorted[0] : sorted[1];
      expect(m.cands[r.answer]).toBe(target);
      expect(m.cands.filter((c) => c === target)).toHaveLength(1);
      expect(new Set(m.cands).size).toBe(m.cands.length);
    });
  });
  it('judge', () => {
    const r = unstackGenerate(3, createRng(3));
    expect(unstackJudge(r, r.answer).correct).toBe(true);
  });
});

describe('complete the chord', () => {
  it('the answer completes a triad of the round quality', () => {
    many(80, (i) => completeGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const { given, choices, quality } = r.meta as { given: number[]; choices: number[]; quality: string };
      expect(given).toHaveLength(2);
      expect(qualityOf([...given, choices[r.answer]])).toBe(quality);
      expect(new Set(choices).size).toBe(choices.length);
    });
  });
  it('only major chords before level 5', () => {
    many(60, (i) => completeGenerate(1 + (i % 4), createRng(i))).forEach((r) => expect((r.meta as { quality: string }).quality).toBe('maj'));
  });
  it('wrong choices do not make the same chord', () => {
    many(60, (i) => completeGenerate(6, createRng(i))).forEach((r) => {
      const { given, choices, quality } = r.meta as { given: number[]; choices: number[]; quality: string };
      choices.forEach((c, k) => { if (k !== r.answer) expect(qualityOf([...given, c])).not.toBe(quality); });
    });
  });
  it('judge', () => {
    const r = completeGenerate(2, createRng(1));
    expect(completeJudge(r, r.answer).correct).toBe(true);
  });
});
