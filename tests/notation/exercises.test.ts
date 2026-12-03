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

describe('dots are graded on closeness', () => {
  const place = (t: ReturnType<(typeof NOTATION)['dots-height']['generate']>, offset: number): Score => {
    const sol = t.solution as Score;
    return { ...sol, items: sol.items.map((it, i) => (i === 0 ? it : { ...it, pitches: [it.pitches[0] + offset] })) };
  };
  it('exact is full marks', () => {
    const t = NOTATION['dots-height'].generate(1, createRng(5));
    expect(NOTATION['dots-height'].check(t, place(t, 0))).toMatchObject({ correct: true, score: 1 });
  });
  it('early levels forgive a near miss, later levels do not', () => {
    const early = NOTATION['dots-height'].generate(1, createRng(5));
    const late = NOTATION['dots-height'].generate(3, createRng(5));
    expect(early.tolerance).toBeGreaterThan(late.tolerance!);
    const t1 = NOTATION['dots-height'].generate(3, createRng(9));
    const tgt = (t1.solution as Score).items;
    const away = Math.sign(tgt[1].pitches[0] - tgt[0].pitches[0]) || 1;
    expect(NOTATION['dots-height'].check(t1, place(t1, away)).correct).toBe(false);
  });
  it('a far miss in the right direction gets partial credit, not a pass', () => {
    for (let s = 0; s < 10; s++) {
      const t = NOTATION['dots-height'].generate(1, createRng(s));
      const tgt = (t.solution as Score).items;
      const dir = Math.sign(tgt[1].pitches[0] - tgt[0].pitches[0]);
      if (dir === 0) continue;
      const j = NOTATION['dots-height'].check(t, place(t, dir * 5));
      expect(j.correct).toBe(false);
      expect(j.score).toBeGreaterThan(0);
      expect(j.score).toBeLessThan(1);
    }
  });
  it('dots-play needs each dot close, not just the shape', () => {
    const t = NOTATION['dots-play'].generate(3, createRng(2));
    const sol = t.solution as Score;
    const spread: Score = { ...sol, items: sol.items.map((it, i) => (i === 0 ? it : { ...it, pitches: [sol.items[0].pitches[0] + (it.pitches[0] - sol.items[0].pitches[0]) * 2] })) };
    expect(NOTATION['dots-play'].check(t, spread).correct).toBe(false);
  });
});

import { midiToStaffPos } from '../../src/notation/model';
import '../../src/curriculum/lessons';
import { UNITS } from '../../src/curriculum/units';
describe('first steps on the staff', () => {
  it('lines and spaces follow the treble staff (E line, F space, top F line)', () => {
    expect(midiToStaffPos(64, 'treble') % 2).toBe(0);
    expect(Math.abs(midiToStaffPos(65, 'treble') % 2)).toBe(1);
    expect(midiToStaffPos(77, 'treble') % 2).toBe(0);
  });
  it('the write track teaches reading before placing notes or writing rhythms', () => {
    const order = UNITS.flatMap((u) => u.lessons.filter((l) => l.track === 'write').flatMap((l) => l.steps.map((s) => (s.kind === 'notation' ? s.exercise : ''))));
    const first = (id: string) => order.indexOf(id);
    expect(first('line-or-space')).toBeLessThan(first('name-notes'));
    expect(first('name-notes')).toBeLessThan(first('place-three'));
    expect(first('name-notes')).toBeLessThan(first('follow-along'));
    expect(first('how-long')).toBeLessThan(first('rhythm-write'));
    expect(first('beats-in-bar')).toBeLessThan(first('rhythm-write'));
  });
});
