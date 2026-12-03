import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { namesGenerate, namesJudge, POOLS } from '../../src/games/names/logic';
import { NOTATION } from '../../src/notation/exercises';
import { pc } from '../../src/music/pitch';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
type M = { options: string[]; pitches: number[]; ref: { name: string; midi: number }; audition: boolean };

describe('name pads', () => {
  it('starts with two notes and grows to all seven', () => {
    expect(POOLS[0]).toEqual(['C', 'G']);
    expect(POOLS[POOLS.length - 1]).toHaveLength(7);
  });
  it('the target sounds the answer pitch and the answer is offered once', () => {
    many(120, (i) => namesGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const m = r.meta as M;
      expect(r.segments[1][0].midi).toBe(m.pitches[r.answer]);
      expect(m.options.filter((o) => o === m.options[r.answer])).toHaveLength(1);
    });
  });
  it('plays a named reference first; C in early levels', () => {
    const r = namesGenerate(1, createRng(2));
    expect((r.meta as M).ref.name).toBe('C');
    expect(r.segments[0][0].midi % 12).toBe(0);
  });
  it('lets learners try the pads early, not later', () => {
    expect((namesGenerate(2, createRng(1)).meta as M).audition).toBe(true);
    expect((namesGenerate(7, createRng(1)).meta as M).audition).toBe(false);
  });
  it('judge', () => {
    const r = namesGenerate(3, createRng(5));
    expect(namesJudge(r, r.answer).correct).toBe(true);
  });
});

describe('notation: try before choosing', () => {
  it('name-notes lets early levels audition each letter in the shown octave', () => {
    const t = NOTATION['name-notes'].generate(1, createRng(4));
    expect(t.audition).toBe(true);
    const shown = t.show.items[0].pitches[0];
    expect(pc(t.optionPitches![t.solution as number])).toBe(pc(shown));
  });
  it('later levels are pure selection', () => {
    expect(NOTATION['name-notes'].generate(3, createRng(4)).audition).toBe(false);
    expect(NOTATION['staff-to-keys'].generate(1, createRng(4)).audition).toBe(true);
    expect(NOTATION['staff-to-keys'].generate(3, createRng(4)).audition).toBe(false);
  });
});
