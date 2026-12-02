import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { weeklySeed, buildGauntlet } from '../../src/games/gauntlet';
import { tuneGenerate, tuneJudge, OFFSETS } from '../../src/games/tune/logic';

describe('weekly seed', () => {
  it('is stable within a week and changes across weeks', () => {
    const mon = new Date('2026-11-30T09:00:00Z'), sun = new Date('2026-12-06T20:00:00Z'), next = new Date('2026-12-07T09:00:00Z');
    expect(weeklySeed(mon)).toBe(weeklySeed(sun));
    expect(weeklySeed(next)).not.toBe(weeklySeed(mon));
  });
});

describe('gauntlet', () => {
  const games = ['lift', 'same-diff', 'contour', 'find-twin', 'rhythm-gaps', 'pendulum', 'ladder', 'fill-gap', 'bright-shade', 'echo-match'];
  const choice = new Set(['find-twin', 'rhythm-gaps', 'fill-gap']);
  it('builds 12 scored rounds from unlocked games only', () => {
    const items = buildGauntlet(games, {}, createRng(1), choice);
    expect(items).toHaveLength(12);
    items.forEach((i) => { expect(games).toContain(i.game); expect(i.guided).toBe(false); });
  });
  it('limits sparse multiple-choice games to 3 and memory boards to 1', () => {
    for (let s = 0; s < 20; s++) {
      const items = buildGauntlet(games, {}, createRng(s), choice);
      expect(items.filter((i) => choice.has(i.game)).length).toBeLessThanOrEqual(3);
      expect(items.filter((i) => i.game.startsWith('echo') || i.game === 'interval-pairs').length).toBeLessThanOrEqual(1);
    }
  });
  it('plays at the learner level', () => {
    const items = buildGauntlet(['lift'], { lift: { level: 6, recent: [] } }, createRng(1), choice);
    expect(items[0].range).toEqual([6, 6]);
  });
  it('is deterministic per seed', () => {
    expect(buildGauntlet(games, {}, createRng(5), choice)).toEqual(buildGauntlet(games, {}, createRng(5), choice));
  });
});

describe('tune-up', () => {
  it('start offsets shrink with level', () => {
    expect(OFFSETS[0]).toBe(100);
    for (let i = 1; i < OFFSETS.length; i++) expect(OFFSETS[i]).toBeLessThan(OFFSETS[i - 1]);
    const r = tuneGenerate(1, createRng(1));
    expect(Math.abs((r.meta as { start: number }).start)).toBe(100);
  });
  it('scores 1 at 0 cents and 0 at 30 cents', () => {
    const r = tuneGenerate(3, createRng(2));
    expect(tuneJudge(r, 0).score).toBe(1);
    expect(tuneJudge(r, 30).score).toBe(0);
    expect(tuneJudge(r, -45).score).toBe(0);
  });
  it('within 5 cents is correct', () => {
    const r = tuneGenerate(3, createRng(2));
    expect(tuneJudge(r, 5).correct).toBe(true);
    expect(tuneJudge(r, -6).correct).toBe(false);
  });
  it('names the direction', () => {
    const r = tuneGenerate(3, createRng(2));
    expect(tuneJudge(r, 12).detail).toMatch(/sharp/);
    expect(tuneJudge(r, -12).detail).toMatch(/flat/);
  });
});
