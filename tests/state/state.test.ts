import { describe, it, expect, beforeEach, vi } from 'vitest';
import { step, type Skill } from '../../src/state/adaptive';
import { schedule, type ReviewItem } from '../../src/state/review';
import { buildDailyMix } from '../../src/state/dailyMix';
import { createRng } from '../../src/music/rng';

const DAY = 86_400_000;

describe('adaptive step', () => {
  it('9 straight corrects raise the level by 1', () => {
    let s: Skill = { level: 2, recent: [] };
    for (let i = 0; i < 9; i++) s = step(s, true, 8);
    expect(s.level).toBe(3);
    expect(s.recent).toEqual([]);
  });
  it('never exceeds maxLevel', () => {
    let s: Skill = { level: 8, recent: [] };
    for (let i = 0; i < 9; i++) s = step(s, true, 8);
    expect(s.level).toBe(8);
  });
  it('4 wrong out of 6 lowers the level', () => {
    let s: Skill = { level: 3, recent: [] };
    [true, false, false, true, false, false].forEach((c) => (s = step(s, c, 8)));
    expect(s.level).toBe(2);
  });
  it('never drops below 1', () => {
    let s: Skill = { level: 1, recent: [] };
    for (let i = 0; i < 6; i++) s = step(s, false, 8);
    expect(s.level).toBe(1);
  });
  it('keeps at most 10 recent answers', () => {
    let s: Skill = { level: 1, recent: [] };
    for (let i = 0; i < 30; i++) s = step(s, i % 3 !== 0, 8);
    expect(s.recent.length).toBeLessThanOrEqual(10);
  });
});

describe('review schedule', () => {
  const base: ReviewItem = { key: 'lift:3:42', game: 'lift', level: 3, seed: 42, box: 2, due: 0 };
  it('a correct answer moves box 2 to 3, due in 7 days', () => {
    const r = schedule(base, true, 1000);
    expect(r.box).toBe(3);
    expect(r.due).toBe(1000 + 7 * DAY);
  });
  it('box caps at 4', () => expect(schedule({ ...base, box: 4 }, true, 0).box).toBe(4));
  it('a wrong answer resets to box 0, due now', () => {
    const r = schedule(base, false, 5000);
    expect(r.box).toBe(0);
    expect(r.due).toBe(5000);
  });
});

describe('daily mix', () => {
  it('puts due reviews first, then upcoming lesson steps, and ends with tune-up', () => {
    const reviews: ReviewItem[] = [
      { key: 'a', game: 'lift', level: 2, seed: 1, box: 0, due: 0 },
      { key: 'b', game: 'contour', level: 1, seed: 2, box: 1, due: 10 },
      { key: 'c', game: 'echo-match', level: 1, seed: 3, box: 1, due: 10 ** 15 },
    ];
    const upcoming = [
      { game: 'ladder', level: 1, rounds: 6 },
      { game: 'fill-gap', level: 1, rounds: 6 },
      { game: 'extra', level: 1, rounds: 6 },
    ];
    const mix = buildDailyMix({ reviews, skills: {} }, 1000, createRng(1), upcoming);
    expect(mix.slice(0, 2).map((m) => m.game)).toEqual(['lift', 'contour']);
    expect(mix.map((m) => m.game)).toContain('ladder');
    expect(mix.map((m) => m.game)).not.toContain('extra');
    expect(mix[mix.length - 1].game).toBe('tune-up');
    expect(mix.find((m) => m.game === 'echo-match')).toBeUndefined();
  });
  it('at most 3 reviews', () => {
    const reviews = Array.from({ length: 6 }, (_, i) => ({ key: `k${i}`, game: 'lift', level: 1, seed: i, box: 0 as const, due: 0 }));
    const mix = buildDailyMix({ reviews, skills: {} }, 1, createRng(1), []);
    expect(mix.filter((m) => m.seed !== undefined)).toHaveLength(3);
  });
  it('upcoming steps use the learner skill level when higher', () => {
    const mix = buildDailyMix({ reviews: [], skills: { ladder: { level: 4, recent: [] } } }, 1, createRng(1), [{ game: 'ladder', level: 1, rounds: 6 }]);
    expect(mix[0].level).toBe(4);
  });
});

describe('store', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });
  it('rehydrates defaults from corrupt storage', async () => {
    localStorage.setItem('ec.v1', '{bad');
    const { useApp } = await import('../../src/state/store');
    expect(useApp.getState().learnMode).toBe('listen');
    expect(useApp.getState().settings.reverb).toBe(0);
  });
  it('recordAnswer updates skill and queues a review on a miss', async () => {
    const { useApp } = await import('../../src/state/store');
    useApp.getState().recordAnswer('lift', 2, 99, false);
    const st = useApp.getState();
    expect(st.skills.lift.recent).toEqual([false]);
    expect(st.reviews.find((r) => r.key === 'lift:2:99')?.box).toBe(0);
  });
  it('completeLesson keeps the best score', async () => {
    const { useApp } = await import('../../src/state/store');
    useApp.getState().completeLesson('u1-l1', 0.9);
    useApp.getState().completeLesson('u1-l1', 0.5);
    expect(useApp.getState().lessons['u1-l1']).toEqual({ best: 0.9, done: true });
  });
  it('a low score is recorded but not done', async () => {
    const { useApp } = await import('../../src/state/store');
    useApp.getState().completeLesson('u1-l2', 0.4);
    expect(useApp.getState().lessons['u1-l2'].done).toBe(false);
  });
  it('persists across reload', async () => {
    const a = await import('../../src/state/store');
    a.useApp.getState().setSetting('reverb', 0.4);
    vi.resetModules();
    const b = await import('../../src/state/store');
    expect(b.useApp.getState().settings.reverb).toBe(0.4);
  });
});

describe('surface setting', () => {
  beforeEach(() => { localStorage.clear(); vi.resetModules(); });
  it('defaults to charcoal and remembers milk', async () => {
    const a = await import('../../src/state/store');
    expect(a.useApp.getState().settings.surface).toBe('charcoal');
    a.useApp.getState().setSetting('surface', 'milk');
    vi.resetModules();
    const b = await import('../../src/state/store');
    expect(b.useApp.getState().settings.surface).toBe('milk');
  });
});
