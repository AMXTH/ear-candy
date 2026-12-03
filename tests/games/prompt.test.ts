import { describe, it, expect } from 'vitest';
import '../../src/games';
import { GAMES } from '../../src/games/registry';
import { promptSegments } from '../../src/games/core/prompt';
import { createRng } from '../../src/music/rng';

const CHOICE_GAMES = ['find-twin', 'rhythm-gaps', 'fill-gap', 'unstack', 'complete-chord', 'gravity', 'anchor', 'crate-digger', 'crate-blues'];

describe('round start plays only the question', () => {
  it('games with choices auto-play just the prompt segment', () => {
    for (const id of CHOICE_GAMES) {
      const def = GAMES[id];
      const r = def.generate(3, createRng(4));
      expect(promptSegments(def, r), id).toEqual([0]);
    }
  });
  it('games without choices still play every segment', () => {
    const def = GAMES['lift'];
    const r = def.generate(3, createRng(4));
    expect(promptSegments(def, r)).toEqual([0, 1]);
  });
});
