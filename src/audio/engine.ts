import type { Midi } from '../music/pitch';
import { LAYERS, SAMPLE_ROOTS, fallbackLayer, layerFor, releaseFile, sampleFile } from './layers';
import { makeImpulse } from './reverb';

export type NoteEvent = { midi: Midi; time: number; dur: number; vel: number };
export type PlaybackHandle = { done: Promise<void>; stop(): void };
/** onNote / onNoteEnd fire when a note is actually heard: they follow the audio clock, less the device's output delay. */
export type PlayOpts = { dry?: boolean; exclusive?: boolean; detuneCents?: number; onNote?: (i: number) => void; onNoteEnd?: (i: number) => void };
export type Sustained = { setDetune(c: number): void; stop(): void };

export interface EngineDeps {
  createContext(): AudioContext;
  load(url: string): Promise<AudioBuffer>;
  baseUrl: string;
}

export interface AudioEngine {
  ready: Promise<void>;
  allLoaded: Promise<void>;
  ensureRunning(): Promise<void>;
  play(events: NoteEvent[], opts?: PlayOpts): PlaybackHandle;
  sustain(midi: Midi, opts: { detuneCents: number; vel?: number }): Sustained;
  click(time: number, accent: boolean): void;
  now(): number;
  setReverb(mix: number): void;
  stopAll(): void;
  /** exposed for tests */
  _reverbInput: AudioNode;
}

const RELEASE = 0.12;
const LEAD = 0.04;

export function createEngine(deps: EngineDeps): AudioEngine {
  const ctx = deps.createContext();

  const master = ctx.createGain();
  master.gain.value = 0.9;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 60;
  const shelf = ctx.createBiquadFilter();
  shelf.type = 'highshelf';
  shelf.frequency.value = 2500;
  shelf.gain.value = 2;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.ratio.value = 4;
  master.connect(hp);
  hp.connect(shelf);
  shelf.connect(comp);
  comp.connect(ctx.destination);

  const send = ctx.createGain();
  send.gain.value = 0;
  const conv = ctx.createConvolver();
  conv.buffer = makeImpulse(ctx);
  send.connect(conv);
  conv.connect(master);

  const buffers = new Map<string, AudioBuffer>();
  const loadedLayers = new Map<Midi, Set<number>>();
  const releases = new Map<Midi, AudioBuffer>();

  const loadLayer = (layer: number) =>
    Promise.all(
      SAMPLE_ROOTS.map(async (root) => {
        try {
          const b = await deps.load(deps.baseUrl + sampleFile(root, layer));
          buffers.set(`${root}:${layer}`, b);
          if (!loadedLayers.has(root)) loadedLayers.set(root, new Set());
          loadedLayers.get(root)!.add(layer);
        } catch {
          /* a missing sample falls back to neighbours */
        }
      }),
    ).then(() => undefined);

  const ready = loadLayer(8);
  const allLoaded = ready.then(async () => {
    await Promise.all(LAYERS.filter((l) => l !== 8).map(loadLayer));
    await Promise.all(
      Array.from({ length: 88 }, async (_, i) => {
        const m = 21 + i;
        try {
          releases.set(m, await deps.load(deps.baseUrl + releaseFile(m)));
        } catch {
          /* optional */
        }
      }),
    );
  });

  function bufferFor(midi: Midi, vel: number): { buf: AudioBuffer; root: Midi } | null {
    const roots = [...SAMPLE_ROOTS].sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi));
    const want = layerFor(vel);
    for (const root of roots) {
      const got = loadedLayers.get(root);
      if (!got || got.size === 0) continue;
      const l = fallbackLayer(want, got);
      if (l !== null) return { buf: buffers.get(`${root}:${l}`)!, root };
    }
    return null;
  }

  type Voice = { src: AudioBufferSourceNode; gain: GainNode; root: Midi; midi: Midi; rel?: { src: AudioBufferSourceNode; gain: GainNode } };
  const rate = (midi: Midi, root: Midi, cents: number) => 2 ** ((midi - root + cents / 100) / 12);

  function voice(midi: Midi, vel: number, start: number, dur: number | null, cents: number, dry: boolean): Voice | null {
    const hit = bufferFor(midi, vel);
    if (!hit) return null;
    const src = ctx.createBufferSource();
    src.buffer = hit.buf;
    src.playbackRate.value = rate(midi, hit.root, cents);
    const gain = ctx.createGain();
    const level = 0.25 + 0.75 * vel;
    gain.gain.setValueAtTime(level, start);
    src.connect(gain);
    gain.connect(master);
    if (!dry) gain.connect(send);
    src.start(start);
    if (dur !== null) {
      const end = start + dur;
      gain.gain.setValueAtTime(level, end);
      gain.gain.linearRampToValueAtTime(0.0001, end + RELEASE);
      src.stop(end + RELEASE + 0.02);
      const rel = releases.get(midi);
      if (rel) {
        // The damper thump: a touch of realism, kept very quiet (it reads as "pedal noise" on headphones).
        const r = ctx.createBufferSource();
        r.buffer = rel;
        const rg = ctx.createGain();
        rg.gain.value = 0.06 * level;
        r.connect(rg);
        rg.connect(master);
        r.start(end);
        return { src, gain, root: hit.root, midi, rel: { src: r, gain: rg } };
      }
    }
    return { src, gain, root: hit.root, midi };
  }

  /** Seconds between the audio clock and the speaker (large on Android and Bluetooth). */
  const outDelay = () => {
    const c = ctx as AudioContext & { outputLatency?: number };
    return (c.outputLatency || 0) + (c.baseLatency || 0);
  };
  const frame = (f: () => void) => (typeof requestAnimationFrame === 'function' && typeof document !== 'undefined' && !document.hidden ? requestAnimationFrame(f) : setTimeout(f, 16));

  /** Fires note callbacks against the audio clock rather than wall-clock timers, so lights stay on the sound. */
  function followClock(events: NoteEvent[], t0: number, stopped: () => boolean, onNote?: (i: number) => void, onNoteEnd?: (i: number) => void) {
    const on = new Array(events.length).fill(false);
    const off = new Array(events.length).fill(false);
    const startWall = Date.now();
    const end = events.reduce((m, e) => Math.max(m, e.time + e.dur), 0);
    const tick = () => {
      if (stopped()) return;
      // A suspended or fake clock never moves: fall back to the wall clock so callbacks still arrive.
      const heard = ctx.currentTime > t0 - LEAD ? ctx.currentTime - outDelay() - t0 : (Date.now() - startWall) / 1000 - LEAD;
      events.forEach((e, i) => {
        if (!on[i] && heard >= e.time) { on[i] = true; onNote?.(i); }
        if (on[i] && !off[i] && heard >= e.time + e.dur) { off[i] = true; onNoteEnd?.(i); }
      });
      if (heard < end + 0.05) frame(tick);
    };
    frame(tick);
  }

  const active = new Set<{ stop(): void }>();
  let lastExclusive: PlaybackHandle | null = null;

  function play(events: NoteEvent[], opts: PlayOpts = {}): PlaybackHandle {
    const { dry = false, exclusive = true, detuneCents = 0, onNote, onNoteEnd } = opts;
    if (exclusive && lastExclusive) lastExclusive.stop();
    let cancelled = false;
    const voices: Voice[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    let finish!: () => void;
    const done = new Promise<void>((r) => (finish = r));
    const handle: PlaybackHandle = {
      done,
      stop() {
        if (cancelled) return;
        cancelled = true;
        timers.forEach(clearTimeout);
        const t = ctx.currentTime;
        for (const v of voices) {
          try {
            v.gain.gain.cancelScheduledValues(t);
            v.gain.gain.setValueAtTime(v.gain.gain.value, t);
            v.gain.gain.linearRampToValueAtTime(0.0001, t + 0.05);
            v.src.stop(t + 0.06);
          } catch {
            /* already stopped */
          }
          if (v.rel) {
            try {
              v.rel.gain.gain.value = 0;
              v.rel.src.stop(t);
            } catch {
              /* already stopped */
            }
          }
        }
        active.delete(handle);
        finish();
      },
    };
    active.add(handle);
    if (exclusive) lastExclusive = handle;

    (async () => {
      await ready;
      if (cancelled) return;
      await ensureRunning();
      if (cancelled) return;
      const t0 = ctx.currentTime + LEAD;
      events.forEach((e, i) => {
        const v = voice(e.midi, e.vel, t0 + e.time, e.dur, detuneCents, dry);
        if (v) voices.push(v);
      });
      if (onNote || onNoteEnd) followClock(events, t0, () => cancelled, onNote, onNoteEnd);
      const end = events.reduce((m, e) => Math.max(m, e.time + e.dur), 0);
      timers.push(
        setTimeout(() => {
          active.delete(handle);
          if (!cancelled) {
            cancelled = true;
            finish();
          }
        }, (LEAD + end + RELEASE) * 1000),
      );
    })();
    return handle;
  }

  function sustain(midi: Midi, { detuneCents, vel = 0.6 }: { detuneCents: number; vel?: number }): Sustained {
    let cents = detuneCents;
    let current: Voice | null = null;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const strike = () => {
      if (stopped) return;
      const t = ctx.currentTime + LEAD;
      if (current) {
        const old = current;
        old.gain.gain.setValueAtTime(old.gain.gain.value, t);
        old.gain.gain.linearRampToValueAtTime(0.0001, t + 0.4);
        old.src.stop(t + 0.45);
      }
      current = voice(midi, vel, t, null, cents, true);
      timer = setTimeout(strike, 3200);
    };
    (async () => {
      await ready;
      await ensureRunning();
      strike();
    })();
    const s: Sustained = {
      setDetune(c) {
        cents = c;
        if (current) {
          const r = rate(midi, current.root, c);
          const p = current.src.playbackRate;
          p.setValueAtTime(p.value, ctx.currentTime);
          p.linearRampToValueAtTime(r, ctx.currentTime + 0.03);
          p.value = r;
        }
      },
      stop() {
        stopped = true;
        clearTimeout(timer);
        active.delete(s);
        if (current) {
          const t = ctx.currentTime;
          current.gain.gain.setValueAtTime(current.gain.gain.value, t);
          current.gain.gain.linearRampToValueAtTime(0.0001, t + 0.15);
          current.src.stop(t + 0.2);
        }
      },
    };
    active.add(s);
    return s;
  }

  function click(time: number, accent: boolean) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = accent ? 1760 : 1320;
    g.gain.setValueAtTime(accent ? 0.35 : 0.2, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    o.connect(g);
    g.connect(master);
    o.start(time);
    o.stop(time + 0.06);
  }

  async function ensureRunning() {
    if (ctx.state !== 'running') await ctx.resume();
  }

  return {
    ready,
    allLoaded,
    ensureRunning,
    play,
    sustain,
    click,
    now: () => ctx.currentTime,
    setReverb(mix) {
      send.gain.value = Math.max(0, Math.min(1, mix)) * 0.8;
    },
    stopAll() {
      [...active].forEach((h) => h.stop());
    },
    _reverbInput: send,
  };
}

let singleton: AudioEngine | null = null;

export function getEngine(): AudioEngine {
  if (!singleton) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    let ctxRef: AudioContext;
    singleton = createEngine({
      createContext: () => (ctxRef = new Ctx({ latencyHint: 'interactive' })),
      baseUrl: `${import.meta.env.BASE_URL}samples/piano/`,
      load: async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status} ${url}`);
        return ctxRef.decodeAudioData(await res.arrayBuffer());
      },
    });
    const wake = () => void singleton?.ensureRunning();
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && wake());
  }
  return singleton;
}
