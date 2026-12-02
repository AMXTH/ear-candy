import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { tapGenerate, tapJudge, gapsGenerate, gapsJudge, pendulumGenerate, pendulumJudge, alignTaps } from '../../src/games/rhythm/logic';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

describe('tap tape', () => {
  it('hit count grows with level', () => {
    expect(tapGenerate(1, createRng(1)).answer.hitsMs).toHaveLength(3);
    expect(tapGenerate(8, createRng(1)).answer.hitsMs.length).toBeGreaterThanOrEqual(7);
  });
  it('bpm stays 70-100', () => {
    many(50, (i) => tapGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const bpm = r.answer.bpm;
      expect(bpm).toBeGreaterThanOrEqual(70);
      expect(bpm).toBeLessThanOrEqual(100);
    });
  });
  it('a perfect tap list scores 1, even with a constant delay', () => {
    const r = tapGenerate(4, createRng(3));
    const taps = r.answer.hitsMs.map((h) => h + 1234);
    expect(tapJudge(r, taps)).toMatchObject({ correct: true, score: 1 });
  });
  it('an extra tap is not correct', () => {
    const r = tapGenerate(3, createRng(3));
    const taps = [...r.answer.hitsMs, r.answer.hitsMs[r.answer.hitsMs.length - 1] + 400];
    expect(tapJudge(r, taps).correct).toBe(false);
  });
  it('tolerance edges at 90 and 150ms', () => {
    const hits = [0, 600, 1200, 1800];
    expect(alignTaps(hits, [0, 690, 1200, 1800]).errors[1]).toBe(90);
    expect(alignTaps(hits, [0, 690, 1200, 1800]).score).toBe(1);
    expect(alignTaps(hits, [0, 750, 1200, 1800]).score).toBeCloseTo((1 + 0.6 + 1 + 1) / 4);
    expect(alignTaps(hits, [0, 751, 1200, 1800]).score).toBeCloseTo(3 / 4);
  });
  it('no taps scores 0', () => expect(tapJudge(tapGenerate(1, createRng(1)), []).score).toBe(0));
});

describe('rhythm gaps', () => {
  it('has three distinct strips and the answer strip matches the played rhythm', () => {
    many(40, (i) => gapsGenerate(3, createRng(i))).forEach((r) => {
      const strips = (r.meta as { strips: number[][] }).strips;
      expect(strips).toHaveLength(3);
      expect(new Set(strips.map((s) => s.join())).size).toBe(3);
      const played = r.segments[0].map((e) => e.time);
      const ans = strips[r.answer];
      const bpm = (r.meta as { bpm: number }).bpm;
      ans.forEach((b, k) => expect(played[k]).toBeCloseTo((b * 60) / bpm, 5));
    });
  });
  it('judge', () => {
    const r = gapsGenerate(1, createRng(2));
    expect(gapsJudge(r, r.answer).correct).toBe(true);
  });
});

describe('pendulum', () => {
  it('meters are 2, 3, 4 before level 6 and may be 6 after', () => {
    const early = new Set(many(120, (i) => pendulumGenerate(3, createRng(i)).answer));
    expect([...early].sort()).toEqual([2, 3, 4]);
    expect(many(200, (i) => pendulumGenerate(7, createRng(i)).answer)).toContain(6);
  });
  it('downbeats are louder than other beats', () => {
    many(30, (i) => pendulumGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const meter = r.answer;
      const group = meter === 6 ? 6 : meter;
      const pulses = r.segments[0].filter((e) => e.midi >= 60);
      const down = pulses.filter((_, k) => k % group === 0).map((e) => e.vel);
      const other = pulses.filter((_, k) => k % group !== 0 && !(meter === 6 && k % group === 3)).map((e) => e.vel);
      expect(Math.min(...down)).toBeGreaterThan(Math.max(...other));
    });
  });
  it('accent contrast shrinks with level', () => {
    const contrast = (lv: number) => {
      const r = pendulumGenerate(lv, createRng(4));
      const v = r.segments[0].filter((e) => e.midi >= 60).map((e) => e.vel);
      return Math.max(...v) - Math.min(...v);
    };
    expect(contrast(1)).toBeGreaterThan(contrast(8));
  });
  it('judge', () => {
    const r = pendulumGenerate(2, createRng(1));
    expect(pendulumJudge(r, r.answer).correct).toBe(true);
  });
});
