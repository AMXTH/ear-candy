import { describe, it, expect } from 'vitest';
import '../../src/games';
import { GAMES } from '../../src/games/registry';
import { NOTATION } from '../../src/notation/exercises';
import { gameHelp, exerciseHelp } from '../../src/ui/help';
import { createRng } from '../../src/music/rng';

describe('help for every gadget', () => {
  it('every game has 2-4 short lines', () => {
    for (const id of Object.keys(GAMES)) {
      const h = gameHelp(id);
      expect(h.lines.length, id).toBeGreaterThanOrEqual(2);
      expect(h.lines.length, id).toBeLessThanOrEqual(4);
      h.lines.forEach((l) => expect(l.split(' ').length, `${id}: ${l}`).toBeLessThanOrEqual(16));
    }
  });
  it('every writing exercise has help', () => {
    for (const id of Object.keys(NOTATION)) {
      const t = NOTATION[id].generate(1, createRng(1));
      expect(exerciseHelp(id, t).lines.length, id).toBeGreaterThanOrEqual(2);
    }
  });
});
