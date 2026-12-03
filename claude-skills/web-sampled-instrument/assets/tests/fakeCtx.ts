// Minimal fake of the Web Audio surface the engine uses. Records starts, stops and connections.
export type FakeNode = {
  kind: string;
  connections: FakeNode[];
  connect(n: FakeNode): FakeNode;
  disconnect(): void;
  [k: string]: unknown;
};

function param(v = 0) {
  return {
    value: v,
    setValueAtTime(x: number) { this.value = x; return this; },
    linearRampToValueAtTime(x: number) { this.value = x; return this; },
    exponentialRampToValueAtTime(x: number) { this.value = x; return this; },
    setTargetAtTime(x: number) { this.value = x; return this; },
    cancelScheduledValues() { return this; },
  };
}

export class FakeCtx {
  state: 'suspended' | 'running' = 'running';
  currentTime = 0;
  sampleRate = 44100;
  resumed = 0;
  sources: (FakeNode & { buffer: unknown; started: number | null; stopped: number | null })[] = [];
  destination = this.node('destination');

  node(kind: string, extra: Record<string, unknown> = {}): FakeNode {
    const n: FakeNode = {
      kind,
      connections: [],
      connect(t: FakeNode) { n.connections.push(t); return t; },
      disconnect() { n.connections = []; },
      ...extra,
    };
    return n;
  }
  resume() { this.resumed++; this.state = 'running'; return Promise.resolve(); }
  createGain() { return this.node('gain', { gain: param(1) }); }
  createBiquadFilter() { return this.node('biquad', { type: 'lowpass', frequency: param(350), gain: param(0), Q: param(1) }); }
  createConvolver() { return this.node('convolver', { buffer: null }); }
  createDynamicsCompressor() {
    return this.node('compressor', { threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25) });
  }
  createOscillator() {
    const o = this.node('osc', { frequency: param(440), type: 'sine', start() {}, stop() {} });
    return o;
  }
  createBuffer(ch: number, len: number, sr: number) {
    const data = Array.from({ length: ch }, () => new Float32Array(len));
    return { numberOfChannels: ch, length: len, sampleRate: sr, duration: len / sr, getChannelData: (i: number) => data[i] };
  }
  createBufferSource() {
    const s = this.node('source', {
      buffer: null,
      playbackRate: param(1),
      loop: false,
      started: null as number | null,
      stopped: null as number | null,
      onended: null as null | (() => void),
      start(t = 0) { (s as any).started = t; },
      stop(t = 0) { (s as any).stopped = t; },
    }) as FakeCtx['sources'][number];
    this.sources.push(s);
    return s;
  }
}

/** Does any path from `from` reach `to`? */
export function reaches(from: FakeNode, to: FakeNode, seen = new Set<FakeNode>()): boolean {
  if (from === to) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  return from.connections.some((c) => reaches(c, to, seen));
}

export function deferred<T>() {
  let resolve!: (v: T) => void, reject!: (e: unknown) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}

export const flush = () => new Promise((r) => setTimeout(r, 0));
