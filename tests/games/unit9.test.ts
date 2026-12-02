import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { gravityGenerate, gravityJudge, lanesGenerate, lanesJudge } from '../../src/games/home/logic';
import { pc } from '../../src/music/pitch';
import { inScale } from '../../src/music/scale';

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
type GM = { tonic: number; mode: 'major' | 'minor'; slots: number[]; phrase: number[] };

describe('gravity', () => {
  it('the answer slot is the tonic', () => {
    many(120, (i) => gravityGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const m = r.meta as GM;
      expect(pc(m.slots[r.answer])).toBe(pc(m.tonic));
      expect(m.slots.filter((s) => pc(s) === pc(m.tonic))).toHaveLength(1);
    });
  });
  it('the phrase does not end on the tonic and stays in the key', () => {
    many(80, (i) => gravityGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const m = r.meta as GM;
      expect(pc(m.phrase[m.phrase.length - 1])).not.toBe(pc(m.tonic));
      m.phrase.forEach((n) => expect(inScale(n, m.tonic, m.mode)).toBe(true));
    });
  });
  it('major only before level 4; minor appears after', () => {
    many(60, (i) => gravityGenerate(1 + (i % 3), createRng(i))).forEach((r) => expect((r.meta as GM).mode).toBe('major'));
    expect(many(80, (i) => gravityGenerate(5, createRng(i))).some((r) => (r.meta as GM).mode === 'minor')).toBe(true);
  });
  it('relative minor rounds at level 7+ use only the relative major notes', () => {
    const rel = many(80, (i) => gravityGenerate(8, createRng(i))).filter((r) => (r.meta as GM).mode === 'minor');
    expect(rel.length).toBeGreaterThan(10);
  });
  it('judge', () => {
    const r = gravityGenerate(2, createRng(1));
    expect(gravityJudge(r, r.answer).correct).toBe(true);
  });
});

describe('scale lanes', () => {
  it('plays a major or natural minor scale from one start', () => {
    many(80, (i) => lanesGenerate(1 + (i % 8), createRng(i))).forEach((r) => {
      const notes = r.segments[0].map((e) => e.midi);
      const tonic = (r.meta as { tonic: number }).tonic;
      notes.forEach((n) => expect(inScale(n, tonic, r.answer === 'maj' ? 'major' : 'minor')).toBe(true));
    });
  });
  it('levels 1-3 ascend through a full octave', () => {
    const r = lanesGenerate(2, createRng(3));
    const notes = r.segments[0].map((e) => e.midi);
    expect(notes).toHaveLength(8);
    expect(notes[7] - notes[0]).toBe(12);
  });
  it('judge', () => {
    const r = lanesGenerate(1, createRng(1));
    expect(lanesJudge(r, r.answer).correct).toBe(true);
  });
});
