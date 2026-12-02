import { describe, it, expect } from 'vitest';
import '../../src/games';
import '../../src/curriculum/lessons';
import { GAMES } from '../../src/games/registry';
import { UNITS } from '../../src/curriculum/units';
import { createRng } from '../../src/music/rng';

describe('curriculum ↔ registry', () => {
  it('every game step in UNITS exists in GAMES', () => {
    const missing = UNITS.flatMap((u) => u.lessons.flatMap((l) => l.steps.flatMap((s) => (s.kind === 'game' && !GAMES[s.game] ? [`${l.id}:${s.game}`] : []))));
    expect(missing).toEqual([]);
  });
  it('every unit has at least 4 listening lessons', () => {
    UNITS.forEach((u) => expect(u.lessons.filter((l) => l.track === 'listen').length, `unit ${u.n}`).toBeGreaterThanOrEqual(4));
  });
  it('lesson ids are unique', () => {
    const ids = UNITS.flatMap((u) => u.lessons.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('step level ranges fit each game', () => {
    UNITS.forEach((u) => u.lessons.forEach((l) => l.steps.forEach((s) => {
      if (s.kind !== 'game') return;
      expect(s.level[0]).toBeGreaterThanOrEqual(1);
      expect(s.level[1]).toBeLessThanOrEqual(GAMES[s.game].maxLevel);
    })));
  });
  it('every game generates a playable round at every level', () => {
    for (const def of Object.values(GAMES)) {
      for (let lv = 1; lv <= def.maxLevel; lv++) {
        const r = def.generate(lv, createRng(lv * 13));
        expect(r.segments.length, def.id).toBeGreaterThan(0);
        r.segments.flat().forEach((e) => {
          expect(e.midi, def.id).toBeGreaterThanOrEqual(21);
          expect(e.midi, def.id).toBeLessThanOrEqual(108);
          expect(Number.isFinite(e.time) && e.time >= 0, def.id).toBe(true);
        });
      }
    }
  });
});

import { NOTATION } from '../../src/notation/exercises';
describe('curriculum ↔ notation', () => {
  it('every notation step names a real exercise', () => {
    const missing = UNITS.flatMap((u) => u.lessons.flatMap((l) => l.steps.flatMap((s) => (s.kind === 'notation' && !NOTATION[s.exercise] ? [`${l.id}:${s.exercise}`] : []))));
    expect(missing).toEqual([]);
  });
  it('every unit has at least 2 writing lessons', () => {
    UNITS.forEach((u) => expect(u.lessons.filter((l) => l.track === 'write').length, `unit ${u.n}`).toBeGreaterThanOrEqual(2));
  });
});
