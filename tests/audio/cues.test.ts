import { describe, it, expect } from 'vitest';
import { cueEvents, joinSegments } from '../../src/audio/cues';

describe('cues', () => {
  it('good cue is a soft rising pair up high', () => {
    const e = cueEvents('good');
    expect(e).toHaveLength(2);
    expect(e[1].midi).toBeGreaterThan(e[0].midi);
    expect(e[1].time).toBeGreaterThan(e[0].time);
    expect(Math.max(...e.map((x) => x.vel))).toBeLessThan(0.5);
  });
  it('bad cue is a single soft low note', () => {
    const e = cueEvents('bad');
    expect(e).toHaveLength(1);
    expect(e[0].midi).toBeLessThan(60);
  });
});

describe('joinSegments', () => {
  it('offsets each segment after the previous one ends plus the gap', () => {
    const a = [{ midi: 60, time: 0, dur: 0.5, vel: 0.6 }];
    const b = [{ midi: 64, time: 0, dur: 0.5, vel: 0.6 }, { midi: 67, time: 0.25, dur: 0.5, vel: 0.6 }];
    const j = joinSegments([a, b], 0.3);
    expect(j.map((e) => e.time)).toEqual([0, 0.8, 1.05]);
  });
  it('an empty list joins to nothing', () => expect(joinSegments([], 0.3)).toEqual([]));
});
