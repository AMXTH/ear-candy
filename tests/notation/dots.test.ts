import { describe, it, expect } from 'vitest';
import { dotFromPoint, DOT_LO, DOT_HI } from '../../src/notation/DotsView';

describe('dotFromPoint', () => {
  it('picks the nearest slot column', () => {
    expect(dotFromPoint(0.2, 0.5, 2).index).toBe(0);
    expect(dotFromPoint(0.7, 0.5, 2).index).toBe(1);
    expect(dotFromPoint(0.95, 0.5, 4).index).toBe(3);
  });
  it('maps height to pitch, top is high', () => {
    expect(dotFromPoint(0.5, 0.12, 2).midi).toBe(DOT_HI);
    expect(dotFromPoint(0.5, 0.88, 2).midi).toBe(DOT_LO);
    expect(dotFromPoint(0.5, 0.02, 2).midi).toBe(DOT_HI);
    expect(dotFromPoint(0.5, 0.5, 2).midi).toBe(Math.round((DOT_LO + DOT_HI) / 2));
  });
});
