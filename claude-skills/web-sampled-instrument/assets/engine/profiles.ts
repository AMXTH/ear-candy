import type { Midi } from './pitch';
import { SAMPLE_ROOTS, LAYERS, layerFor as pianoLayerFor, sampleFile, releaseFile } from './layers';

/**
 * How an instrument behaves once a note starts.
 * - decay:   the sound fades by itself; a note-off ends it early (piano, guitar, bass, electric keys, harp, mallets)
 * - sustain: the sound holds while the note is held; samples loop if the note outlasts them (strings, horns, winds, organ)
 * - oneshot: the whole sample plays whatever the note length; nothing is pitch-shifted (drums, percussion, effects)
 */
export type Behavior = 'decay' | 'sustain' | 'oneshot';

export type Sample = {
  /** Pitched: the recorded MIDI note. Drums: the MIDI key it answers to (GM: 36 kick, 38 snare, 42 closed hat...). */
  root: Midi;
  file: string;
  /** Velocity layer number, when the instrument has several. */
  layer?: number;
};

export interface InstrumentProfile {
  id: string;
  /** Folder under the engine's baseUrl, with trailing slash ('' for the root). */
  dir: string;
  behavior: Behavior;
  pitched: boolean;
  samples: Sample[];
  /** Layered instruments: which layer loads first (playable once it lands); the rest load in the background. */
  firstLayer?: number;
  layerFor?: (vel: number) => number;
  /** Playable range; notes outside fold in by octaves rather than stretching a sample past its character. */
  range?: [Midi, Midi];
  /** Semitones added to every note (e.g. -12 for a bass part written an octave up). */
  transpose?: number;
  /** Note-off fade in seconds (decay ~0.12, sustain ~0.3, plucked strings ~0.08). */
  release?: number;
  /** Output trim so instruments sit together (piano 1). */
  gain?: number;
  /** Trim decoded samples to this many seconds to save memory on phones (long piano bass notes run 20 s+). */
  maxSeconds?: number;
  /** Loop window for sustain instruments, as fractions of the sample length. */
  loop?: [number, number];
  /** Groups of keys that cut each other off: a closed hi-hat stops an open one. */
  chokes?: Midi[][];
  /** Optional key-release (damper / fret) noise per note, played at releaseLevel × note level. */
  releaseFile?: (midi: Midi) => string | null;
  releaseLevel?: number;
}

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "A3.mp3" → 57, "As3"/"A#3"/"Bb3" → 58, "Ds4v8.mp3" → 63. Null when the name holds no note. */
export function parseNoteFile(name: string): Midi | null {
  const base = name.split('/').pop()!.replace(/\.[a-z0-9]+$/i, '');
  const m = /^([A-Ga-g])(#|s|b)?(-?\d)(?:v\d+)?$/.exec(base);
  if (!m) return null;
  const acc = m[2] === '#' || m[2] === 's' ? 1 : m[2] === 'b' ? -1 : 0;
  return LETTER[m[1].toUpperCase()] + acc + (Number(m[3]) + 1) * 12;
}

const layerOf = (name: string): number | undefined => {
  const m = /v(\d+)\.[a-z0-9]+$/i.exec(name);
  return m ? Number(m[1]) : undefined;
};

export function foldIntoRange(midi: Midi, [lo, hi]: [Midi, Midi]): Midi {
  let m = midi;
  while (m > hi) m -= 12;
  while (m < lo) m += 12;
  return m > hi ? midi : m; // a range narrower than an octave: leave the note alone
}

type ProfileOpts = Partial<Omit<InstrumentProfile, 'id' | 'dir' | 'samples' | 'pitched'>> & { behavior: Behavior };

/** A pitched instrument from a folder listing, e.g. the tonejs-instrument-* packages (`As3.mp3`). */
export function profileFromFiles(id: string, dir: string, files: string[], opts: ProfileOpts): InstrumentProfile {
  const samples: Sample[] = [];
  for (const file of files) {
    const root = parseNoteFile(file);
    if (root !== null) samples.push({ root, file, layer: layerOf(file) });
  }
  samples.sort((a, b) => a.root - b.root);
  return { id, dir, pitched: true, samples, ...opts };
}

/** A drum kit: MIDI key → one file, or several to alternate between (round robin). */
export function drumKit(id: string, dir: string, keys: Record<number, string[]>, opts: Partial<ProfileOpts> = {}): InstrumentProfile {
  const samples = Object.entries(keys).flatMap(([k, list]) => list.map((file) => ({ root: Number(k), file })));
  return { id, dir, pitched: false, samples, behavior: 'oneshot', release: 0.05, ...opts };
}

/** Salamander Grand V3: 30 roots × 4 velocity layers, key-release noise, layer 8 first. */
export const PIANO: InstrumentProfile = {
  id: 'piano',
  dir: 'piano/',
  behavior: 'decay',
  pitched: true,
  samples: SAMPLE_ROOTS.flatMap((root) => LAYERS.map((layer) => ({ root, layer, file: sampleFile(root, layer) }))),
  firstLayer: 8,
  layerFor: pianoLayerFor,
  release: 0.12,
  releaseFile: (m) => (m >= 21 && m <= 108 ? releaseFile(m) : null),
  releaseLevel: 0.06,
};
