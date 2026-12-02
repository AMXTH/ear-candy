import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { ladderGenerate, ladderJudge, fillGenerate, fillJudge } from '../../src/games/ladder/logic';
import { inScale } from '../../src/music/scale';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

describe('ladder', () => {
  it('answers stay within the 8 rungs', () => {
    many(100, (i) => ladderGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      expect(r.answer).toBeGreaterThanOrEqual(0);
      expect(r.answer).toBeLessThanOrEqual(7);
    });
  });
  it('levels 1-2 move one rung or a whole octave', () => {
    many(100, (i) => ladderGenerate(2, createRng(i))).forEach((r) => {
      const d = Math.abs(r.answer - (r.meta as { from: number }).from);
      expect([1, 7]).toContain(d);
    });
  });
  it('the second note sits on the answer rung', () => {
    many(50, (i) => ladderGenerate(6, createRng(i))).forEach((r) => {
      const { rungs } = r.meta as { rungs: number[] };
      expect(r.segments[1][0].midi).toBe(rungs[r.answer]);
    });
  });
  it('rungs are an octave of a major scale', () => {
    const r = ladderGenerate(5, createRng(3));
    const { rungs, tonic } = r.meta as { rungs: number[]; tonic: number };
    expect(rungs).toHaveLength(8);
    expect(rungs[7] - rungs[0]).toBe(12);
    rungs.forEach((m) => expect(inScale(m, tonic, 'major')).toBe(true));
  });
  it('judge names the move', () => {
    const r = ladderGenerate(1, createRng(1));
    const j = ladderJudge(r, r.answer);
    expect(j.correct).toBe(true);
    expect(j.detail).toMatch(/step|octave/);
  });
});

describe('fill the gap', () => {
  it('choices include the answer exactly once and are distinct', () => {
    many(80, (i) => fillGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const { choices, missing, notes } = r.meta as { choices: number[]; missing: number; notes: number[] };
      expect(choices.filter((c) => c === notes[missing])).toHaveLength(1);
      expect(new Set(choices).size).toBe(choices.length);
      expect(choices[r.answer]).toBe(notes[missing]);
      expect(missing).toBeGreaterThan(0);
    });
  });
  it('the prompt leaves the gap silent', () => {
    const r = fillGenerate(3, createRng(7));
    const { notes, missing } = r.meta as { notes: number[]; missing: number };
    expect(r.segments[0]).toHaveLength(notes.length - 1);
    expect(r.segments[0].map((e) => e.midi)).not.toContain(undefined);
    void missing;
  });
  it('each choice segment is the full phrase with that note', () => {
    const r = fillGenerate(4, createRng(9));
    const { choices, missing } = r.meta as { choices: number[]; missing: number };
    choices.forEach((c, i) => expect(r.segments[1 + i][missing].midi).toBe(c));
  });
  it('judge', () => {
    const r = fillGenerate(2, createRng(2));
    expect(fillJudge(r, r.answer).correct).toBe(true);
    expect(fillJudge(r, (r.answer + 1) % 3).correct).toBe(false);
  });
});
