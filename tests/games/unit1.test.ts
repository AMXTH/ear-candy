import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { liftGenerate, liftJudge, sameDiffGenerate, sameDiffJudge } from '../../src/games/lift/logic';
import { echoGenerate, echoJudge } from '../../src/games/echo/logic';
import { contourOf } from '../../src/music/contour';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const inRange = (m: number) => m >= 33 && m <= 96;

describe('lift', () => {
  it('level 1 non-same gaps are always 12', () => {
    many(100, (i) => liftGenerate(1, createRng(i))).forEach((r) => {
      const [a, b] = [r.segments[0][0].midi, r.segments[1][0].midi];
      expect(Math.abs(b - a)).toBe(12);
    });
  });
  it('no "same" rounds before level 4', () => {
    for (const lv of [1, 2, 3]) many(100, (i) => liftGenerate(lv, createRng(i))).forEach((r) => expect(r.answer).not.toBe('same'));
  });
  it('some "same" rounds from level 4', () => {
    expect(many(200, (i) => liftGenerate(5, createRng(i))).some((r) => r.answer === 'same')).toBe(true);
  });
  it('gap shrinks to a half step at level 8', () => {
    many(60, (i) => liftGenerate(8, createRng(i))).filter((r) => r.answer !== 'same').forEach((r) => {
      expect(Math.abs(r.segments[1][0].midi - r.segments[0][0].midi)).toBe(1);
    });
  });
  it('answer matches the direction', () => {
    many(100, (i) => liftGenerate(3, createRng(i))).forEach((r) => {
      const d = r.segments[1][0].midi - r.segments[0][0].midi;
      expect(r.answer).toBe(d > 0 ? 'up' : d < 0 ? 'down' : 'same');
    });
  });
  it('is deterministic per seed and in piano range', () => {
    expect(liftGenerate(4, createRng(9))).toEqual(liftGenerate(4, createRng(9)));
    many(100, (i) => liftGenerate(8, createRng(i))).forEach((r) => r.reveal.forEach((e) => expect(inRange(e.midi)).toBe(true)));
  });
  it('judge', () => {
    const r = liftGenerate(1, createRng(3));
    expect(liftJudge(r, r.answer).correct).toBe(true);
    expect(liftJudge(r, r.answer === 'up' ? 'down' : 'up').correct).toBe(false);
  });
});

describe('same-diff', () => {
  it('is about half same', () => {
    const same = many(300, (i) => sameDiffGenerate(3, createRng(i))).filter((r) => r.answer === 'same').length;
    expect(same).toBeGreaterThan(105);
    expect(same).toBeLessThan(195);
  });
  it('level 1 differences are an octave', () => {
    many(80, (i) => sameDiffGenerate(1, createRng(i))).filter((r) => r.answer === 'different').forEach((r) => {
      expect(Math.abs(r.segments[1][0].midi - r.segments[0][0].midi)).toBe(12);
    });
  });
  it('same rounds really are the same pitch', () => {
    many(80, (i) => sameDiffGenerate(6, createRng(i))).filter((r) => r.answer === 'same').forEach((r) => {
      expect(r.segments[1][0].midi).toBe(r.segments[0][0].midi);
    });
  });
  it('judge', () => {
    const r = sameDiffGenerate(2, createRng(1));
    expect(sameDiffJudge(r, r.answer).correct).toBe(true);
  });
});

describe('echo match', () => {
  it('every pad has exactly one twin', () => {
    for (const kind of ['pitch', 'shape', 'rhythm', 'quality', 'interval'] as const) {
      for (const lv of [1, 4, 8]) {
        const r = echoGenerate(kind)(lv, createRng(lv * 31));
        const counts = new Map<number, number>();
        r.answer.pairs.forEach((p) => counts.set(p, (counts.get(p) ?? 0) + 1));
        [...counts.values()].forEach((c) => expect(c).toBe(2));
        expect(r.segments).toHaveLength(r.answer.pairs.length);
      }
    }
  });
  it('board grows with level', () => {
    expect(echoGenerate('pitch')(1, createRng(1)).answer.pairs).toHaveLength(6);
    expect(echoGenerate('pitch')(8, createRng(1)).answer.pairs).toHaveLength(12);
  });
  it('pitch twins sound the same note and other pairs differ by the level gap', () => {
    const r = echoGenerate('pitch')(1, createRng(5));
    const notes = r.answer.pairs.map((_, i) => r.segments[i][0].midi);
    const byPair = new Map<number, number>();
    r.answer.pairs.forEach((p, i) => {
      if (byPair.has(p)) expect(notes[i]).toBe(byPair.get(p));
      else byPair.set(p, notes[i]);
    });
    const distinct = [...byPair.values()].sort((a, b) => a - b);
    for (let i = 1; i < distinct.length; i++) expect(distinct[i] - distinct[i - 1]).toBeGreaterThanOrEqual(5);
  });
  it('shape twins share a contour, other pairs do not', () => {
    const r = echoGenerate('shape')(4, createRng(2));
    const c = (i: number) => contourOf(r.segments[i].map((e) => e.midi)).join();
    const byPair = new Map<number, string>();
    r.answer.pairs.forEach((p, i) => {
      if (byPair.has(p)) expect(c(i)).toBe(byPair.get(p));
      else byPair.set(p, c(i));
    });
    expect(new Set(byPair.values()).size).toBe(byPair.size);
  });
  it('a perfect game scores 1, a sloppy one less', () => {
    const r = echoGenerate('pitch')(1, createRng(1));
    expect(echoJudge(r, { flips: 6 })).toMatchObject({ correct: true, score: 1 });
    const sloppy = echoJudge(r, { flips: 20 });
    expect(sloppy.score).toBeLessThan(0.6);
  });
});
