import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { rebuildGenerate, rebuildJudge, gridToEvents, type RebuildMeta } from '../../src/games/rebuild/logic';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

describe('rebuild', () => {
  it('8 steps, the first is a given note', () => {
    many(60, (i) => rebuildGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      expect(r.answer).toHaveLength(8);
      expect(r.answer[0]).not.toBeNull();
    });
  });
  it('levels 1-2 are rhythm only: one row', () => {
    many(30, (i) => rebuildGenerate(1 + (i % 2), createRng(i))).forEach((r) => {
      expect((r.meta as RebuildMeta).rows).toHaveLength(1);
      r.answer.forEach((s) => expect(s === null || s === 0).toBe(true));
    });
  });
  it('rows grow to 5 then 8', () => {
    expect((rebuildGenerate(3, createRng(1)).meta as RebuildMeta).rows).toHaveLength(5);
    expect((rebuildGenerate(6, createRng(1)).meta as RebuildMeta).rows).toHaveLength(8);
  });
  it('has at least 4 notes', () => {
    many(60, (i) => rebuildGenerate(1 + (i % 8), createRng(i))).forEach((r) => expect(r.answer.filter((s) => s !== null).length).toBeGreaterThanOrEqual(4));
  });
  it('the prompt plays the answer grid', () => {
    const r = rebuildGenerate(4, createRng(2));
    const m = r.meta as RebuildMeta;
    expect(r.segments[0]).toEqual(gridToEvents(r.answer, m.rows, m.step));
  });
  it('judge: exact grid is correct, partial credit per step', () => {
    const r = rebuildGenerate(4, createRng(5));
    expect(rebuildJudge(r, r.answer)).toMatchObject({ correct: true, score: 1 });
    const wrong = [...r.answer];
    const k = wrong.findIndex((s, i) => i > 0 && s === null);
    wrong[k >= 0 ? k : 7] = k >= 0 ? 0 : null;
    const j = rebuildJudge(r, wrong);
    expect(j.correct).toBe(false);
    expect(j.score).toBeCloseTo(7 / 8);
  });
});
