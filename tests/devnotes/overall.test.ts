import { describe, it, expect } from 'vitest';
import { overallRating } from '../../src/devnotes/RateCard';

describe('overall rating on the widget star', () => {
  it('is null when unrated', () => expect(overallRating('lift', [])).toBeNull());
  it('averages the higher-is-better metrics and ignores difficulty', () => {
    const r = (scores: Record<string, number>) => ({ id: Math.random().toString(), gadget: 'lift', by: '', at: 1, scores, comment: '' });
    expect(overallRating('lift', [r({ fun: 4, looks: 5, difficulty: 1 }), r({ fun: 2 })])).toBe(4);
  });
});
