import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { contourGenerate, contourJudge, twinGenerate, twinJudge } from '../../src/games/contour/logic';
import { contourOf } from '../../src/music/contour';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const notes = (seg: { midi: number }[][]) => seg.map((s) => s[0].midi);

describe('contour', () => {
  it('note count grows with level', () => {
    expect(contourGenerate(1, createRng(1)).answer).toHaveLength(3);
    expect(contourGenerate(5, createRng(1)).answer).toHaveLength(4);
    expect(contourGenerate(8, createRng(1)).answer).toHaveLength(5);
  });
  it('levels 1-2 are straight rises or falls', () => {
    many(60, (i) => contourGenerate(2, createRng(i))).forEach((r) => {
      const c = contourOf(r.answer);
      expect(new Set(c).size).toBe(1);
      expect(c[0]).not.toBe('same');
    });
  });
  it('later levels include turns', () => {
    const turns = many(80, (i) => contourGenerate(5, createRng(i))).filter((r) => new Set(contourOf(r.answer)).size > 1);
    expect(turns.length).toBeGreaterThan(20);
  });
  it('segments play the answer notes', () => {
    const r = contourGenerate(4, createRng(3));
    expect(notes(r.segments)).toEqual(r.answer);
  });
  it('judge: a drawing of the true shape is correct, the mirror image is not', () => {
    const r = contourGenerate(3, createRng(11));
    const draw = (flip: number) => r.answer.map((m, i) => ({ x: i * 100, y: flip * -m * 10 }));
    expect(contourJudge(r, draw(1)).correct).toBe(true);
    expect(contourJudge(r, draw(-1)).correct).toBe(false);
  });
  it('judge: an empty scribble is wrong', () => expect(contourJudge(contourGenerate(1, createRng(1)), []).correct).toBe(false));
});

describe('find the twin', () => {
  it('the answer candidate shares the prompt contour but starts elsewhere', () => {
    many(60, (i) => twinGenerate(4, createRng(i))).forEach((r) => {
      const prompt = r.segments[0].map((e) => e.midi);
      const ans = r.segments[1 + r.answer].map((e) => e.midi);
      expect(contourOf(ans)).toEqual(contourOf(prompt));
      expect(ans[0]).not.toBe(prompt[0]);
    });
  });
  it('the other candidates have different contours', () => {
    many(60, (i) => twinGenerate(2, createRng(i))).forEach((r) => {
      const pc = contourOf(r.segments[0].map((e) => e.midi)).join();
      [0, 1, 2].filter((k) => k !== r.answer).forEach((k) => {
        expect(contourOf(r.segments[1 + k].map((e) => e.midi)).join()).not.toBe(pc);
      });
    });
  });
  it('judge', () => {
    const r = twinGenerate(1, createRng(5));
    expect(twinJudge(r, r.answer).correct).toBe(true);
    expect(twinJudge(r, (r.answer + 1) % 3).correct).toBe(false);
  });
});
