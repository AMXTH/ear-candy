import { describe, it, expect } from 'vitest';
import { createEngine } from '../engine/engine';
import { parseNoteFile, profileFromFiles, drumKit, foldIntoRange, type InstrumentProfile } from '../engine/profiles';
import { FakeCtx, flush } from './fakeCtx';

const files = (names: string[]) => names.map((n) => `${n}.mp3`);

function setup(profiles: InstrumentProfile[], seconds = 3) {
  const ctx = new FakeCtx();
  const loads: string[] = [];
  const engine = createEngine({
    createContext: () => ctx as unknown as AudioContext,
    baseUrl: '/s/',
    profiles,
    load: async (url: string) => {
      loads.push(url);
      const b = ctx.createBuffer(2, Math.round(44100 * seconds), 44100) as unknown as AudioBuffer & { tag?: string };
      b.tag = url;
      return b;
    },
  });
  return { ctx, engine, loads };
}
const started = (ctx: FakeCtx) => ctx.sources.filter((s) => s.started !== null) as unknown as {
  buffer: { duration: number; tag?: string }; playbackRate: { value: number }; loop: boolean; loopStart?: number; loopEnd?: number; stopped: number | null;
}[];

const BASS = profileFromFiles('bass', 'bass/', files(['E1', 'G1', 'As1', 'Cs2', 'E2', 'G2']), { behavior: 'decay', range: [28, 67] });
const STRINGS = profileFromFiles('strings', 'cello/', files(['C2', 'C3', 'C4']), { behavior: 'sustain', release: 0.3 });
const DRUMS = drumKit('drums', 'drums/', { 36: ['kick-1.mp3', 'kick-2.mp3'], 38: ['snare.mp3'], 42: ['hh-closed.mp3'], 46: ['hh-open.mp3'] }, { chokes: [[42, 46]] });

describe('sample names', () => {
  it('reads note names in the common spellings', () => {
    expect(parseNoteFile('A3.mp3')).toBe(57);
    expect(parseNoteFile('As3.mp3')).toBe(58);
    expect(parseNoteFile('A#3.mp3')).toBe(58);
    expect(parseNoteFile('Bb3.ogg')).toBe(58);
    expect(parseNoteFile('Ds4v8.mp3')).toBe(63);
    expect(parseNoteFile('kick.mp3')).toBeNull();
  });
  it('builds a pitched profile from a folder of files', () => {
    expect(BASS.samples.map((s) => s.root)).toEqual([28, 31, 34, 37, 40, 43]);
    expect(BASS.pitched).toBe(true);
  });
});

describe('range', () => {
  it('folds notes into the instrument range by octaves', () => {
    expect(foldIntoRange(80, [28, 67])).toBe(56);
    expect(foldIntoRange(20, [28, 67])).toBe(32);
    expect(foldIntoRange(50, [28, 67])).toBe(50);
  });
  it('plays an out-of-range note an octave or two away instead of stretching a sample', async () => {
    const { ctx, engine } = setup([BASS]);
    await engine.load('bass');
    engine.play([{ midi: 80, time: 0, dur: 0.5, vel: 0.6, inst: 'bass' }]);
    await flush();
    const s = started(ctx)[0];
    expect(s.playbackRate.value).toBeCloseTo(2 ** ((56 - 43) / 12), 4);
    expect(s.buffer.tag).toBe('/s/bass/G2.mp3');
  });
});

describe('behaviours', () => {
  it('sustaining instruments loop when the note outlasts the sample', async () => {
    const { ctx, engine } = setup([STRINGS], 3);
    await engine.load('strings');
    engine.play([{ midi: 48, time: 0, dur: 6, vel: 0.6, inst: 'strings' }]);
    await flush();
    const s = started(ctx)[0];
    expect(s.loop).toBe(true);
    expect(s.loopStart).toBeGreaterThan(0);
    expect(s.loopEnd).toBeLessThanOrEqual(3);
  });
  it('short sustained notes do not loop', async () => {
    const { ctx, engine } = setup([STRINGS], 3);
    await engine.load('strings');
    engine.play([{ midi: 48, time: 0, dur: 1, vel: 0.6, inst: 'strings' }]);
    await flush();
    expect(started(ctx)[0].loop).toBe(false);
  });
  it('drums are one-shots: the hit rings out whatever the note length', async () => {
    const { ctx, engine } = setup([DRUMS], 1);
    await engine.load('drums');
    engine.play([{ midi: 38, time: 0, dur: 0.05, vel: 0.8, inst: 'drums' }]);
    await flush();
    const s = started(ctx)[0];
    expect(s.stopped).toBeNull();
    expect(s.playbackRate.value).toBe(1);
  });
  it('a closed hi-hat chokes an open one', async () => {
    const { ctx, engine } = setup([DRUMS], 1);
    await engine.load('drums');
    engine.play([{ midi: 46, time: 0, dur: 0.5, vel: 0.8, inst: 'drums' }], { exclusive: false });
    await flush();
    const open = started(ctx)[0];
    engine.play([{ midi: 42, time: 0, dur: 0.1, vel: 0.8, inst: 'drums' }], { exclusive: false });
    await flush();
    expect(open.stopped).not.toBeNull();
  });
  it('repeated hits alternate between recorded variants', async () => {
    const { ctx, engine } = setup([DRUMS], 1);
    await engine.load('drums');
    engine.play([{ midi: 36, time: 0, dur: 0.1, vel: 0.8, inst: 'drums' }, { midi: 36, time: 0.25, dur: 0.1, vel: 0.8, inst: 'drums' }]);
    await flush();
    const [a, b] = started(ctx);
    expect(a.buffer.tag).not.toBe(b.buffer.tag);
  });
});

describe('memory and loading', () => {
  it('trims long samples to the profile limit', async () => {
    const LONG = profileFromFiles('keys', 'keys/', files(['C4']), { behavior: 'decay', maxSeconds: 4 });
    const { ctx, engine } = setup([LONG], 10);
    await engine.load('keys');
    engine.play([{ midi: 60, time: 0, dur: 1, vel: 0.6, inst: 'keys' }]);
    await flush();
    expect(started(ctx)[0].buffer.duration).toBeCloseTo(4, 1);
  });
  it('loads an instrument only when it is first used', async () => {
    const { engine, loads } = setup([BASS, DRUMS]);
    await engine.ready;
    expect(loads.some((u) => u.includes('drums/'))).toBe(false);
    await engine.load('drums');
    expect(loads.some((u) => u.includes('drums/'))).toBe(true);
  });
  it('plays each event on its own instrument', async () => {
    const { ctx, engine } = setup([BASS, DRUMS], 1);
    await engine.load('bass');
    await engine.load('drums');
    engine.play([{ midi: 40, time: 0, dur: 0.5, vel: 0.6, inst: 'bass' }, { midi: 36, time: 0, dur: 0.1, vel: 0.8, inst: 'drums' }]);
    await flush();
    const tags = started(ctx).map((s) => s.buffer.tag);
    expect(tags.some((t) => t?.includes('bass/'))).toBe(true);
    expect(tags.some((t) => t?.includes('drums/'))).toBe(true);
  });
  it('unloading frees an instrument, and it reloads on next use; the default stays', async () => {
    const { ctx, engine } = setup([BASS, DRUMS], 1);
    await engine.load('drums');
    engine.unload('drums');
    engine.unload('bass');
    expect(engine.isLoaded('drums')).toBe(false);
    expect(engine.isLoaded('bass')).toBe(true);
    engine.play([{ midi: 38, time: 0, dur: 0.1, vel: 0.8, inst: 'drums' }]);
    await flush(); await flush();
    expect(started(ctx).some((s) => s.buffer.tag?.includes('drums/'))).toBe(true);
  });
});
