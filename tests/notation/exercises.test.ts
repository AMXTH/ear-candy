import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { NOTATION } from '../../src/notation/exercises';
import { fillsMeter, type Score } from '../../src/notation/model';

const ids = Object.keys(NOTATION);

describe('notation exercises', () => {
  it('covers units 1 to 13 with at least two exercises each', () => {
    for (let u = 1; u <= 13; u++) expect(ids.filter((id) => NOTATION[id].unit === u).length, `unit ${u}`).toBeGreaterThanOrEqual(2);
  });
  it('every exercise is deterministic and its solution passes its own check', () => {
    for (const id of ids) for (const lv of [1, 2, 3]) {
      const a = NOTATION[id].generate(lv, createRng(lv * 7 + id.length));
      const b = NOTATION[id].generate(lv, createRng(lv * 7 + id.length));
      expect(JSON.stringify(a), id).toBe(JSON.stringify(b));
      const j = NOTATION[id].check(a, a.solution);
      expect(j.correct, `${id} L${lv}`).toBe(true);
      expect(j.score, `${id} L${lv}`).toBe(1);
    }
  });
  it('written targets fill their meter', () => {
    for (const id of ids) {
      const t = NOTATION[id].generate(2, createRng(3));
      if (t.mode === 'write' && t.target && t.target.clef !== 'dots' && !t.freeform) expect(fillsMeter(t.target), id).toBe(true);
    }
  });
  it('compose rejects a piece that does not end on the tonic', () => {
    const t = NOTATION.compose.generate(1, createRng(1));
    const sol = t.solution as Score;
    const bad: Score = { ...sol, items: sol.items.map((it, i) => (i === sol.items.length - 1 ? { ...it, pitches: [it.pitches[0] + 2] } : it)) };
    expect(NOTATION.compose.check(t, bad).correct).toBe(false);
  });
  it('enharmonic accepts only the spelling the key wants', () => {
    for (let s = 0; s < 10; s++) {
      const t = NOTATION.enharmonic.generate(2, createRng(s));
      const wrong = (t.solution as number) === 0 ? 1 : 0;
      expect(NOTATION.enharmonic.check(t, wrong).correct).toBe(false);
    }
  });
  it('dots-height judges direction, not exact pitch', () => {
    const t = NOTATION['dots-height'].generate(1, createRng(2));
    const sol = t.solution as Score;
    const nudged: Score = { ...sol, items: sol.items.map((it, i) => (i === 1 && it.pitches[0] !== sol.items[0].pitches[0] ? { ...it, pitches: [it.pitches[0] + Math.sign(it.pitches[0] - sol.items[0].pitches[0])] } : it)) };
    expect(NOTATION['dots-height'].check(t, nudged).correct).toBe(true);
  });
});
