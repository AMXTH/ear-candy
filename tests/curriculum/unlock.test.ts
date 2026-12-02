import { describe, it, expect } from 'vitest';
import { isUnlocked, lessonsFor, nextLesson, lessonToRun, findLesson } from '../../src/curriculum/unlock';
import type { Unit } from '../../src/curriculum/units';
import { DEFAULTS, type AppState } from '../../src/state/store';

const g = (game: string) => ({ kind: 'game' as const, game, level: [1, 3] as [number, number], rounds: 6 });
const n = (exercise: string) => ({ kind: 'notation' as const, exercise, level: 1, count: 4 });
const UNITS: Unit[] = [
  { n: 1, title: 'High, low, same', lessons: [
    { id: 'u1-a', title: 'A', track: 'listen', steps: [{ ...g('lift'), guided: 2 }] },
    { id: 'u1-b', title: 'B', track: 'listen', steps: [g('lift')] },
    { id: 'u1-c', title: 'C', track: 'listen', steps: [g('echo-match')] },
    { id: 'u1-w1', title: 'W1', track: 'write', steps: [n('dots-height')] },
    { id: 'u1-w2', title: 'W2', track: 'write', steps: [n('dots-play')] },
  ] },
  { n: 2, title: 'Shape', lessons: [
    { id: 'u2-a', title: 'A', track: 'listen', steps: [g('contour')] },
    { id: 'u2-w1', title: 'W', track: 'write', steps: [n('place-three')] },
  ] },
];
const st = (p: Partial<AppState> = {}): AppState => ({ ...DEFAULTS, ...p });
const done = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { best: 0.9, done: true }]));

describe('unlock', () => {
  it('lesson 1 of each track is unlocked on a fresh state', () => {
    expect(isUnlocked('u1-a', st(), UNITS)).toBe(true);
    expect(isUnlocked('u1-w1', st(), UNITS)).toBe(true);
  });
  it('lesson 2 is locked until lesson 1 has best ≥ 0.7', () => {
    expect(isUnlocked('u1-b', st(), UNITS)).toBe(false);
    expect(isUnlocked('u1-b', st({ lessons: { 'u1-a': { best: 0.6, done: false } } }), UNITS)).toBe(false);
    expect(isUnlocked('u1-b', st({ lessons: done('u1-a') }), UNITS)).toBe(true);
  });
  it('a unit opens when the prior unit has 3 lessons done', () => {
    expect(isUnlocked('u2-a', st({ lessons: done('u1-a', 'u1-b') }), UNITS)).toBe(false);
    expect(isUnlocked('u2-a', st({ lessons: done('u1-a', 'u1-b', 'u1-w1') }), UNITS)).toBe(true);
  });
  it('unlockAll opens everything', () => {
    expect(isUnlocked('u2-w1', st({ settings: { ...DEFAULTS.settings, unlockAll: true } }), UNITS)).toBe(true);
  });
  it('unknown lessons are locked', () => expect(isUnlocked('nope', st(), UNITS)).toBe(false));
});

describe('lessonsFor', () => {
  it('listen mode shows only listen lessons', () => {
    expect(lessonsFor(UNITS[0], 'listen').map((l) => l.id)).toEqual(['u1-a', 'u1-b', 'u1-c']);
  });
  it('both interleaves listen then write', () => {
    expect(lessonsFor(UNITS[0], 'both').map((l) => l.id)).toEqual(['u1-a', 'u1-w1', 'u1-b', 'u1-w2', 'u1-c']);
  });
});

describe('nextLesson', () => {
  it('is the first unlocked lesson not yet done', () => {
    expect(nextLesson(st({ lessons: done('u1-a') }), UNITS)?.id).toBe('u1-b');
  });
  it('respects learn mode', () => {
    expect(nextLesson(st({ learnMode: 'write' }), UNITS)?.id).toBe('u1-w1');
  });
});

describe('lessonToRun', () => {
  it('puts guided rounds before scored rounds', () => {
    const r = lessonToRun(findLesson('u1-a', UNITS)!.lesson);
    expect(r.items.filter((i) => i.guided)).toHaveLength(2);
    expect(r.items).toHaveLength(8);
    expect(r.items[0].guided).toBe(true);
    expect(r.items[7].guided).toBe(false);
  });
});


describe('unit gating follows the learn mode', () => {
  const U: Unit[] = [
    { n: 1, title: 'a', lessons: [
      { id: 'l1', title: '', track: 'listen', steps: [] }, { id: 'l2', title: '', track: 'listen', steps: [] }, { id: 'l3', title: '', track: 'listen', steps: [] },
      { id: 'w1', title: '', track: 'write', steps: [] }, { id: 'w2', title: '', track: 'write', steps: [] },
    ] },
    { n: 2, title: 'b', lessons: [{ id: 'm1', title: '', track: 'listen', steps: [] }, { id: 'x1', title: '', track: 'write', steps: [] }] },
  ];
  it('write-only learners open the next unit after finishing the write lessons', () => {
    expect(isUnlocked('x1', st({ learnMode: 'write', lessons: done('w1', 'w2') }), U)).toBe(true);
  });
  it('listen-only learners still need 3 lessons', () => {
    expect(isUnlocked('m1', st({ learnMode: 'listen', lessons: done('l1', 'l2') }), U)).toBe(false);
    expect(isUnlocked('m1', st({ learnMode: 'listen', lessons: done('l1', 'l2', 'l3') }), U)).toBe(true);
  });
});
