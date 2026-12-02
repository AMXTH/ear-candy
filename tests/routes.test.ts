import { describe, it, expect } from 'vitest';
import { parseRoute, routeToHash } from '../src/routes';

describe('parseRoute', () => {
  it('empty hash is the deck', () => expect(parseRoute('')).toEqual({ name: 'deck' }));
  it('unit with number', () => expect(parseRoute('#/unit/3')).toEqual({ name: 'unit', unit: 3 }));
  it('play a game', () => expect(parseRoute('#/play/lift')).toEqual({ name: 'play', game: 'lift' }));
  it('lesson', () => expect(parseRoute('#/lesson/u1-l2')).toEqual({ name: 'lesson', lessonId: 'u1-l2' }));
  it('notation exercise', () => expect(parseRoute('#/notation/dots-height')).toEqual({ name: 'notation', exercise: 'dots-height' }));
  it('tune, settings, gallery', () => {
    expect(parseRoute('#/tune')).toEqual({ name: 'tune' });
    expect(parseRoute('#/settings')).toEqual({ name: 'settings' });
    expect(parseRoute('#/gallery')).toEqual({ name: 'gallery' });
  });
  it('daily mix, map, free play', () => {
    expect(parseRoute('#/mix')).toEqual({ name: 'mix' });
    expect(parseRoute('#/map')).toEqual({ name: 'map' });
    expect(parseRoute('#/free')).toEqual({ name: 'free' });
  });
  it('unknown falls back to deck', () => expect(parseRoute('#/nope')).toEqual({ name: 'deck' }));
  it('bad unit number falls back to deck', () => expect(parseRoute('#/unit/abc')).toEqual({ name: 'deck' }));
  it('round-trips through routeToHash', () => {
    const r = { name: 'play', game: 'echo-match' } as const;
    expect(parseRoute(routeToHash(r))).toEqual(r);
  });
});
