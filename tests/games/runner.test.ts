import { describe, it, expect } from 'vitest';
import { runnerReducer, initialRun, accuracy, type PlanItem, type RunState } from '../../src/games/core/runner';

const items = (n: number, guided = 0): PlanItem[] => [
  ...Array.from({ length: guided }, () => ({ game: 'lift', range: [1, 3] as [number, number], guided: true })),
  ...Array.from({ length: n }, () => ({ game: 'lift', range: [1, 3] as [number, number], guided: false })),
];
const ok = { correct: true, score: 1 };
const bad = { correct: false, score: 0 };

function run(s: RunState, ...acts: Parameters<typeof runnerReducer>[1][]) {
  return acts.reduce(runnerReducer, s);
}

describe('runnerReducer', () => {
  it('starts scored when there are no guided rounds', () => {
    const s = runnerReducer(initialRun, { type: 'start', items: items(5) });
    expect(s.phase).toBe('scored');
    expect(s.total).toBe(5);
  });
  it('3 corrects in a row → multiplier 2', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(5) });
    for (let i = 0; i < 3; i++) s = run(s, { type: 'judged', j: ok }, { type: 'next' });
    expect(s.multiplier).toBe(2);
    expect(s.streak).toBe(3);
  });
  it('multiplier caps at 4', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(20) });
    for (let i = 0; i < 15; i++) s = run(s, { type: 'judged', j: ok }, { type: 'next' });
    expect(s.multiplier).toBe(4);
  });
  it('a wrong answer with lives costs a life and resets the multiplier', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(8), lives: 3 });
    for (let i = 0; i < 3; i++) s = run(s, { type: 'judged', j: ok }, { type: 'next' });
    s = runnerReducer(s, { type: 'judged', j: bad });
    expect(s.lives).toBe(2);
    expect(s.multiplier).toBe(1);
    expect(s.streak).toBe(0);
  });
  it('guided rounds do not change the score', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(2, 2) });
    expect(s.phase).toBe('guided');
    s = run(s, { type: 'judged', j: ok }, { type: 'next' }, { type: 'judged', j: bad }, { type: 'next' });
    expect(s.score).toBe(0);
    expect(s.history).toHaveLength(0);
    expect(s.phase).toBe('scored');
  });
  it('3 wrongs with 3 lives → review', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(10), lives: 3 });
    for (let i = 0; i < 3; i++) s = run(s, { type: 'judged', j: bad }, { type: 'next' });
    expect(s.phase).toBe('review');
  });
  it('finishing all rounds → review', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(2) });
    s = run(s, { type: 'judged', j: ok }, { type: 'next' }, { type: 'judged', j: bad }, { type: 'next' });
    expect(s.phase).toBe('review');
    expect(accuracy(s)).toBe(0.5);
  });
  it('partial credit scales the score', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(2) });
    s = runnerReducer(s, { type: 'judged', j: { correct: true, score: 0.5 } });
    expect(s.score).toBe(50);
  });
  it('judging twice in one round is ignored', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(3), lives: 3 });
    s = run(s, { type: 'judged', j: bad }, { type: 'judged', j: bad });
    expect(s.lives).toBe(2);
    expect(s.history).toHaveLength(1);
  });
  it('next before judging is ignored', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(3) });
    s = runnerReducer(s, { type: 'next' });
    expect(s.index).toBe(0);
  });
  it('demo comes first when requested and is not scored', () => {
    let s = runnerReducer(initialRun, { type: 'start', items: items(2), demo: true });
    expect(s.phase).toBe('demo');
    s = runnerReducer(s, { type: 'next' });
    expect(s.phase).toBe('scored');
    expect(s.index).toBe(0);
  });
});
