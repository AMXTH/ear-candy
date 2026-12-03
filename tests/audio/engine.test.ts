import { describe, it, expect } from 'vitest';
import { createEngine } from '../../src/audio/engine';
import { FakeCtx, reaches, deferred, flush } from './fakeCtx';

function setup(opts: { failLayer?: number; gate?: Promise<void> } = {}) {
  const ctx = new FakeCtx();
  const loads: string[] = [];
  const engine = createEngine({
    createContext: () => ctx as unknown as AudioContext,
    baseUrl: '/s/',
    load: async (url: string) => {
      loads.push(url);
      if (opts.gate) await opts.gate;
      if (opts.failLayer && url.endsWith(`v${opts.failLayer}.mp3`)) throw new Error('404');
      return ctx.createBuffer(2, 44100 * 3, 44100) as unknown as AudioBuffer;
    },
  });
  return { ctx, engine, loads };
}

const ev = (midi: number, vel = 0.6) => ({ midi, time: 0, dur: 0.5, vel });

describe('engine', () => {
  it('ensureRunning resumes a suspended context', async () => {
    const { ctx, engine } = setup();
    ctx.state = 'suspended';
    await engine.ensureRunning();
    expect(ctx.resumed).toBe(1);
    expect(ctx.state).toBe('running');
  });

  it('play waits for ready', async () => {
    const gate = deferred<void>();
    const { ctx, engine } = setup({ gate: gate.promise });
    engine.play([ev(60)]);
    await flush();
    expect(ctx.sources.filter((s) => s.started !== null)).toHaveLength(0);
    gate.resolve();
    await engine.ready;
    await flush();
    expect(ctx.sources.filter((s) => s.started !== null).length).toBeGreaterThan(0);
  });

  it('play() stops the previous handle when exclusive', async () => {
    const { ctx, engine } = setup();
    await engine.ready;
    engine.play([ev(60)]);
    await flush();
    const first = ctx.sources.filter((s) => s.started !== null);
    expect(first.length).toBe(1);
    engine.play([ev(64)]);
    await flush();
    expect(first[0].stopped).not.toBeNull();
  });

  it('non-exclusive play leaves the previous one sounding', async () => {
    const { ctx, engine } = setup();
    await engine.ready;
    engine.play([ev(60)]);
    await flush();
    const first = ctx.sources.find((s) => s.started !== null)!;
    const firstStop = first.stopped;
    engine.play([ev(64)], { exclusive: false });
    await flush();
    expect(first.stopped).toBe(firstStop);
  });

  it('dry playback has no path to the reverb', async () => {
    const { ctx, engine } = setup();
    await engine.ready;
    engine.setReverb(0.5);
    engine.play([ev(60)], { dry: true });
    await flush();
    const src = ctx.sources.find((s) => s.started !== null)!;
    expect(reaches(src, engine._reverbInput as never)).toBe(false);
    expect(reaches(src, ctx.destination)).toBe(true);
  });

  it('wet playback reaches the reverb', async () => {
    const { ctx, engine } = setup();
    await engine.ready;
    engine.play([ev(60)]);
    await flush();
    const src = ctx.sources.find((s) => s.started !== null)!;
    expect(reaches(src, engine._reverbInput as never)).toBe(true);
  });

  it('falls back to nearest loaded layer', async () => {
    const { ctx, engine } = setup({ failLayer: 16 });
    await engine.ready;
    await engine.allLoaded;
    engine.play([ev(60, 0.95)]);
    await flush();
    const src = ctx.sources.find((s) => s.started !== null)!;
    expect(src.buffer).not.toBeNull();
  });

  it('detune changes playback rate', async () => {
    const { ctx, engine } = setup();
    await engine.ready;
    engine.play([ev(60)], { detuneCents: 100 });
    await flush();
    const src = ctx.sources.find((s) => s.started !== null)! as unknown as { playbackRate: { value: number } };
    expect(src.playbackRate.value).toBeCloseTo(2 ** (1 / 12), 4);
  });

  it('a stopped handle never starts', async () => {
    const gate = deferred<void>();
    const { ctx, engine } = setup({ gate: gate.promise });
    const h = engine.play([ev(60)]);
    h.stop();
    gate.resolve();
    await engine.ready;
    await flush();
    expect(ctx.sources.filter((s) => s.started !== null)).toHaveLength(0);
  });

  it('sustain setDetune updates the live rate', async () => {
    const { ctx, engine } = setup();
    await engine.ready;
    const s = engine.sustain(60, { detuneCents: 0 });
    await flush();
    s.setDetune(-100);
    const src = ctx.sources.find((x) => x.started !== null)! as unknown as { playbackRate: { value: number } };
    expect(src.playbackRate.value).toBeCloseTo(2 ** (-1 / 12), 4);
    s.stop();
  });

  it('stop() also silences scheduled key-release samples', async () => {
    const { ctx, engine } = setup();
    await engine.ready;
    await engine.allLoaded;
    const h = engine.play([ev(60), { midi: 64, time: 1, dur: 0.5, vel: 0.6 }]);
    await flush();
    const started = ctx.sources.filter((s) => s.started !== null);
    expect(started.length).toBeGreaterThan(2); // notes plus release samples
    h.stop();
    started.forEach((s) => expect(s.stopped).not.toBeNull());
  });

  it('key-release samples are quiet', async () => {
    const { ctx, engine } = setup();
    await engine.ready;
    await engine.allLoaded;
    engine.play([ev(60, 1)]);
    await flush();
    const rel = ctx.sources.filter((s) => s.started !== null)[1] as unknown as { connections: { kind: string; gain: { value: number } }[] };
    expect(rel.connections[0].gain.value).toBeLessThanOrEqual(0.08);
  });

  it('note lights follow the audio clock less the output delay', async () => {
    const { ctx, engine } = setup();
    (ctx as unknown as { outputLatency: number }).outputLatency = 0.1;
    await engine.ready;
    const on: number[] = [];
    const off: number[] = [];
    engine.play([{ midi: 60, time: 0, dur: 0.2, vel: 0.6 }, { midi: 64, time: 0.5, dur: 0.2, vel: 0.6 }], { onNote: (i) => on.push(i), onNoteEnd: (i) => off.push(i) });
    await flush();
    const at = async (t: number) => { ctx.currentTime = t; await new Promise((r) => setTimeout(r, 40)); };
    await at(0.1); // audio clock at first note, but the speaker is 0.1s behind
    expect(on).toEqual([]);
    await at(0.15);
    expect(on).toEqual([0]);
    await at(0.6);
    expect(on).toEqual([0]);
    expect(off).toEqual([0]);
    await at(0.65);
    expect(on).toEqual([0, 1]);
    await at(0.9);
    expect(off).toEqual([0, 1]);
  });
});
