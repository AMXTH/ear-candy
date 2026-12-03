import type { Midi } from './pitch';
import { fallbackLayer } from './layers';
import { makeImpulse } from './reverb';
import { PIANO, foldIntoRange, type InstrumentProfile } from './profiles';

/** `inst` picks the instrument per note; it defaults to PlayOpts.inst, then to the first profile. */
export type NoteEvent = { midi: Midi; time: number; dur: number; vel: number; inst?: string };
export type PlaybackHandle = { done: Promise<void>; stop(): void };
export type PlayOpts = { dry?: boolean; exclusive?: boolean; detuneCents?: number; onNote?: (i: number) => void; inst?: string };
export type Sustained = { setDetune(c: number): void; stop(): void };

export interface EngineDeps {
  createContext(): AudioContext;
  load(url: string): Promise<AudioBuffer>;
  baseUrl: string;
  /** Instruments this app can play. The first one loads at start-up; the others on first use. Default: piano only. */
  profiles?: InstrumentProfile[];
}

export interface AudioEngine {
  /** The default instrument is playable. */
  ready: Promise<void>;
  /** The default instrument's remaining layers and release noises have loaded. */
  allLoaded: Promise<void>;
  ensureRunning(): Promise<void>;
  play(events: NoteEvent[], opts?: PlayOpts): PlaybackHandle;
  sustain(midi: Midi, opts: { detuneCents: number; vel?: number; inst?: string }): Sustained;
  click(time: number, accent: boolean): void;
  now(): number;
  setReverb(mix: number): void;
  stopAll(): void;
  /** Start loading an instrument (resolves when it is playable). play() does this by itself; call early to avoid a wait. */
  load(id: string): Promise<void>;
  /** Drop an instrument's buffers to free memory; it reloads on next use. */
  unload(id: string): void;
  isLoaded(id: string): boolean;
  instruments: string[];
  /** exposed for tests */
  _reverbInput: AudioNode;
}

const LEAD = 0.04;

type Loaded = {
  /** root → layer (0 when unlayered) → buffers to alternate between */
  buffers: Map<Midi, Map<number, AudioBuffer[]>>;
  releases: Map<Midi, AudioBuffer>;
  first: Promise<void>;
  all: Promise<void>;
};

type Voice = {
  src: AudioBufferSourceNode;
  gain: GainNode;
  root: Midi;
  midi: Midi;
  pitched: boolean;
  rel?: { src: AudioBufferSourceNode; gain: GainNode };
};

export function createEngine(deps: EngineDeps): AudioEngine {
  const ctx = deps.createContext();
  const profiles = deps.profiles?.length ? deps.profiles : [PIANO];
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const defaultId = profiles[0].id;

  const master = ctx.createGain();
  master.gain.value = 0.9;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 30; // low enough for bass and kick; piano-only apps can raise it to 60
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

  // ---- loading ---------------------------------------------------------------------------------

  const loaded = new Map<string, Loaded>();

  function trim(buf: AudioBuffer, seconds: number): AudioBuffer {
    const n = Math.round(seconds * buf.sampleRate);
    if (buf.length <= n) return buf;
    const out = ctx.createBuffer(buf.numberOfChannels, n, buf.sampleRate);
    const fade = Math.min(n, Math.round(0.08 * buf.sampleRate));
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = out.getChannelData(c);
      d.set(buf.getChannelData(c).subarray(0, n));
      for (let i = 0; i < fade; i++) d[n - fade + i] *= 1 - i / fade;
    }
    return out;
  }

  async function fetchBuffer(p: InstrumentProfile, file: string): Promise<AudioBuffer | null> {
    try {
      const b = await deps.load(deps.baseUrl + p.dir + file);
      return p.maxSeconds ? trim(b, p.maxSeconds) : b;
    } catch {
      return null; // a missing sample falls back to its neighbours
    }
  }

  function load(id: string): Promise<void> {
    const have = loaded.get(id);
    if (have) return have.first;
    const p = byId.get(id);
    if (!p) return Promise.reject(new Error(`unknown instrument ${id}`));
    const state: Loaded = { buffers: new Map(), releases: new Map(), first: Promise.resolve(), all: Promise.resolve() };
    loaded.set(id, state);
    const add = async (s: InstrumentProfile['samples'][number]) => {
      const b = await fetchBuffer(p, s.file);
      if (!b || loaded.get(id) !== state) return;
      const layer = s.layer ?? 0;
      if (!state.buffers.has(s.root)) state.buffers.set(s.root, new Map());
      const byLayer = state.buffers.get(s.root)!;
      byLayer.set(layer, [...(byLayer.get(layer) ?? []), b]);
    };
    const isFirst = (s: InstrumentProfile['samples'][number]) => p.firstLayer === undefined || s.layer === p.firstLayer;
    state.first = Promise.all(p.samples.filter(isFirst).map(add)).then(() => undefined);
    state.all = state.first.then(async () => {
      await Promise.all(p.samples.filter((s) => !isFirst(s)).map(add));
      if (p.releaseFile) {
        const notes = Array.from({ length: 128 }, (_, m) => m);
        await Promise.all(
          notes.map(async (m) => {
            const f = p.releaseFile!(m);
            if (!f) return;
            const b = await fetchBuffer({ ...p, maxSeconds: undefined }, f);
            if (b && loaded.get(id) === state) state.releases.set(m, b);
          }),
        );
      }
    });
    return state.first;
  }

  const ready = load(defaultId);
  const allLoaded = ready.then(() => loaded.get(defaultId)!.all);

  // ---- choosing a buffer -----------------------------------------------------------------------

  const robin = new Map<string, number>();

  function bufferFor(p: InstrumentProfile, midi: Midi, vel: number): { buf: AudioBuffer; root: Midi } | null {
    const state = loaded.get(p.id);
    if (!state) return null;
    const roots = p.pitched ? [...state.buffers.keys()].sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi)) : [midi];
    const want = p.layerFor ? p.layerFor(vel) : 0;
    for (const root of roots) {
      const byLayer = state.buffers.get(root);
      if (!byLayer || byLayer.size === 0) continue;
      const l = fallbackLayer(want, new Set(byLayer.keys()));
      if (l === null) continue;
      const list = byLayer.get(l)!;
      const key = `${p.id}:${root}:${l}`;
      const i = robin.get(key) ?? 0;
      robin.set(key, i + 1);
      return { buf: list[i % list.length], root };
    }
    return null;
  }

  // ---- voices ----------------------------------------------------------------------------------

  const rate = (midi: Midi, root: Midi, cents: number) => 2 ** ((midi - root + cents / 100) / 12);
  const ringing = new Map<string, { key: Midi; start: number; v: Voice }[]>();

  function choke(p: InstrumentProfile, key: Midi, start: number) {
    const group = p.chokes?.find((g) => g.includes(key));
    const list = ringing.get(p.id) ?? [];
    const keep: typeof list = [];
    for (const r of list) {
      if (r.start + (r.v.src.buffer?.duration ?? 0) < ctx.currentTime) continue; // finished by itself
      if (group && group.includes(r.key) && r.start <= start) {
        try {
          r.v.gain.gain.setValueAtTime(r.v.gain.gain.value, start);
          r.v.gain.gain.linearRampToValueAtTime(0.0001, start + 0.03);
          r.v.src.stop(start + 0.04);
        } catch {
          /* already stopped */
        }
      } else keep.push(r);
    }
    ringing.set(p.id, keep);
  }

  function voice(p: InstrumentProfile, midi: Midi, vel: number, start: number, dur: number | null, cents: number, dry: boolean): Voice | null {
    let note = midi + (p.pitched ? p.transpose ?? 0 : 0);
    if (p.pitched && p.range) note = foldIntoRange(note, p.range);
    const hit = bufferFor(p, note, vel);
    if (!hit) return null;
    const src = ctx.createBufferSource();
    src.buffer = hit.buf;
    src.playbackRate.value = p.pitched ? rate(note, hit.root, cents) : 1;
    const gain = ctx.createGain();
    const level = (0.25 + 0.75 * vel) * (p.gain ?? 1);
    gain.gain.setValueAtTime(level, start);
    src.connect(gain);
    gain.connect(master);
    if (!dry) gain.connect(send);
    const release = p.release ?? 0.12;
    const v: Voice = { src, gain, root: hit.root, midi: note, pitched: p.pitched };

    if (p.behavior === 'oneshot') {
      if (p.chokes) choke(p, midi, start);
      src.start(start);
      ringing.set(p.id, [...(ringing.get(p.id) ?? []), { key: midi, start, v }]);
      return v; // rings out; only a stop or a choke cuts it
    }

    const sounding = hit.buf.duration / src.playbackRate.value;
    if (p.behavior === 'sustain' && (dur === null || dur + release > sounding * 0.95)) {
      // Hold past the end of the recording by looping its steady middle, never its attack.
      const [a, b] = p.loop ?? [0.3, 0.85];
      src.loop = true;
      src.loopStart = a * hit.buf.duration;
      src.loopEnd = b * hit.buf.duration;
    }
    src.start(start);
    if (dur !== null) {
      const end = start + dur;
      gain.gain.setValueAtTime(level, end);
      gain.gain.linearRampToValueAtTime(0.0001, end + release);
      src.stop(end + release + 0.02);
      const state = loaded.get(p.id);
      const relBuf = state?.releases.get(note);
      if (relBuf) {
        // Damper or fret noise: a touch of realism, kept very quiet (louder reads as pedal noise on headphones).
        const r = ctx.createBufferSource();
        r.buffer = relBuf;
        const rg = ctx.createGain();
        rg.gain.value = (p.releaseLevel ?? 0.06) * level;
        r.connect(rg);
        rg.connect(master);
        r.start(end);
        v.rel = { src: r, gain: rg };
      }
    }
    return v;
  }

  // ---- playback --------------------------------------------------------------------------------

  const active = new Set<{ stop(): void }>();
  let lastExclusive: PlaybackHandle | null = null;
  const profileFor = (id: string | undefined) => {
    const p = byId.get(id ?? defaultId);
    if (!p) throw new Error(`unknown instrument ${id}`);
    return p;
  };

  function play(events: NoteEvent[], opts: PlayOpts = {}): PlaybackHandle {
    const { dry = false, exclusive = true, detuneCents = 0, onNote } = opts;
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

    const used = [...new Set(events.map((e) => e.inst ?? opts.inst ?? defaultId))];
    (async () => {
      await ready;
      await Promise.all(used.map(load));
      if (cancelled) return;
      await ensureRunning();
      if (cancelled) return;
      const t0 = ctx.currentTime + LEAD;
      events.forEach((e, i) => {
        const p = profileFor(e.inst ?? opts.inst);
        const v = voice(p, e.midi, e.vel, t0 + e.time, e.dur, detuneCents, dry);
        if (v) voices.push(v);
        if (onNote) timers.push(setTimeout(() => !cancelled && onNote(i), (LEAD + e.time) * 1000));
      });
      const end = events.reduce((m, e) => Math.max(m, e.time + e.dur + (profileFor(e.inst ?? opts.inst).release ?? 0.12)), 0);
      timers.push(
        setTimeout(() => {
          active.delete(handle);
          if (!cancelled) {
            cancelled = true;
            finish();
          }
        }, (LEAD + end) * 1000),
      );
    })();
    return handle;
  }

  function sustain(midi: Midi, { detuneCents, vel = 0.6, inst }: { detuneCents: number; vel?: number; inst?: string }): Sustained {
    const p = profileFor(inst);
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
      current = voice(p, midi, vel, t, null, cents, true);
      // Decaying instruments are re-struck with a crossfade; sustaining ones already loop.
      if (p.behavior === 'decay') timer = setTimeout(strike, 3200);
    };
    (async () => {
      await ready;
      await load(p.id);
      await ensureRunning();
      strike();
    })();
    const s: Sustained = {
      setDetune(c) {
        cents = c;
        if (current && current.pitched) {
          const r = rate(current.midi, current.root, c);
          const pr = current.src.playbackRate;
          pr.setValueAtTime(pr.value, ctx.currentTime);
          pr.linearRampToValueAtTime(r, ctx.currentTime + 0.03);
          pr.value = r;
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
    load,
    unload(id) {
      if (id === defaultId) return; // the default instrument stays resident
      loaded.delete(id);
      ringing.delete(id);
    },
    isLoaded: (id) => loaded.has(id),
    instruments: profiles.map((p) => p.id),
    _reverbInput: send,
  };
}

let singleton: AudioEngine | null = null;

/**
 * The app's engine. Pass the instruments once, on the first call (first one = the default, loaded at start-up).
 * Set baseUrl to where samples are served, e.g. import.meta.env.BASE_URL + 'samples/'.
 */
export function getEngine(profiles?: InstrumentProfile[], baseUrl = '/samples/'): AudioEngine {
  if (!singleton) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    let ctxRef: AudioContext;
    singleton = createEngine({
      createContext: () => (ctxRef = new Ctx({ latencyHint: 'interactive' })),
      baseUrl,
      profiles,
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
