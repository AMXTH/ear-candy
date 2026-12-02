import type { NoteEvent } from '../audio/engine';
import { beats, type Dur } from '../music/rhythm';
import { pc, type Midi } from '../music/pitch';

export type Clef = 'dots' | 'treble' | 'bass' | 'grand';
export type Spell = 'sharp' | 'flat' | 'natural';
export type NItem = { pitches: Midi[]; spell?: (Spell | undefined)[]; dur: Dur; dots: 0 | 1; tie?: boolean; staff: 'treble' | 'bass'; mark?: string };
export type Score = { clef: Clef; keyFifths: number; meter: [number, number]; items: NItem[]; bpm: number };

export const itemBeats = (i: NItem) => beats(i.dur, i.dots);
export const barBeats = (s: Score) => s.meter[0] * (4 / s.meter[1]);

export function toEvents(s: Score, bpm = s.bpm): (NoteEvent & { item: number })[] {
  const sec = 60 / bpm;
  const out: (NoteEvent & { item: number })[] = [];
  for (const staff of ['treble', 'bass'] as const) {
    let t = 0;
    const tied = new Map<number, NoteEvent & { item: number }>();
    s.items.forEach((it, idx) => {
      if (it.staff !== staff) return;
      const len = itemBeats(it) * sec;
      const nextTied = new Map<number, NoteEvent & { item: number }>();
      for (const p of it.pitches) {
        const prev = tied.get(p);
        let e: NoteEvent & { item: number };
        if (prev) {
          prev.dur += len;
          e = prev;
        } else {
          e = { midi: p, time: t, dur: len, vel: 0.6, item: idx };
          out.push(e);
        }
        if (it.tie) nextTied.set(p, e);
      }
      tied.clear();
      nextTied.forEach((v, k) => tied.set(k, v));
      t += len;
    });
  }
  out.forEach((e) => (e.dur *= 0.95));
  return out.sort((a, b) => a.time - b.time);
}

export type Diff = { index: number; kind: 'pitch' | 'dur' | 'missing' | 'extra' };

export function diff(target: Score, user: Score): Diff[] {
  const out: Diff[] = [];
  const n = Math.max(target.items.length, user.items.length);
  for (let i = 0; i < n; i++) {
    const a = target.items[i], b = user.items[i];
    if (!b) { out.push({ index: i, kind: 'missing' }); continue; }
    if (!a) { out.push({ index: i, kind: 'extra' }); continue; }
    const pa = [...a.pitches].sort().join(), pb = [...b.pitches].sort().join();
    if (pa !== pb) out.push({ index: i, kind: 'pitch' });
    else if (itemBeats(a) !== itemBeats(b)) out.push({ index: i, kind: 'dur' });
  }
  return out;
}

export function fillsMeter(s: Score): boolean {
  const total = s.items.filter((i) => i.staff === 'treble').reduce((a, i) => a + itemBeats(i), 0);
  const bar = barBeats(s);
  return total > 0 && Math.abs(total / bar - Math.round(total / bar)) < 1e-6;
}

export function measures(s: Score): NItem[][] {
  const bar = barBeats(s);
  const out: NItem[][] = [[]];
  let acc = 0;
  for (const it of s.items.filter((i) => i.staff === 'treble')) {
    if (acc >= bar - 1e-6) { out.push([]); acc = 0; }
    out[out.length - 1].push(it);
    acc += itemBeats(it);
  }
  return out;
}

const NAT = [0, 2, 4, 5, 7, 9, 11];
const LET = ['c', 'd', 'e', 'f', 'g', 'a', 'b'];
export const diaToMidi = (d: number) => (Math.floor(d / 7) + 1) * 12 + NAT[((d % 7) + 7) % 7];
const TOP: Record<'treble' | 'bass', number> = { treble: 5 * 7 + 3, bass: 3 * 7 + 5 }; // F5, A3

/** pos: staff steps down from the top line (0 = top line, 1 = space below …). Returns a natural note. */
export const staffYToMidi = (pos: number, clef: 'treble' | 'bass'): Midi => diaToMidi(TOP[clef] - pos);

export function midiToStaffPos(m: Midi, clef: 'treble' | 'bass', prefer: 'sharp' | 'flat' = 'sharp'): number {
  const { letter, octave } = spell(m, prefer);
  return TOP[clef] - (octave * 7 + LET.indexOf(letter));
}

const SHARP_ORDER = ['f', 'c', 'g', 'd', 'a', 'e', 'b'];
const FLAT_ORDER = ['b', 'e', 'a', 'd', 'g', 'c', 'f'];

export function keySig(fifths: number): Record<string, '#' | 'b' | ''> {
  const m: Record<string, '#' | 'b' | ''> = { c: '', d: '', e: '', f: '', g: '', a: '', b: '' };
  if (fifths > 0) SHARP_ORDER.slice(0, fifths).forEach((l) => (m[l] = '#'));
  if (fifths < 0) FLAT_ORDER.slice(0, -fifths).forEach((l) => (m[l] = 'b'));
  return m;
}

function spell(m: Midi, prefer: 'sharp' | 'flat'): { letter: string; acc: '#' | 'b' | ''; octave: number } {
  const p = pc(m);
  let octave = Math.floor(m / 12) - 1;
  if (NAT.includes(p)) return { letter: LET[NAT.indexOf(p)], acc: '', octave };
  if (prefer === 'sharp') return { letter: LET[NAT.indexOf(p - 1)], acc: '#', octave };
  const up = (p + 1) % 12;
  if (up === 0) octave += 1;
  return { letter: LET[NAT.indexOf(up)], acc: 'b', octave };
}

export function accidentalFor(m: Midi, fifths: number, prefer?: 'sharp' | 'flat'): { key: string; acc: '#' | 'b' | 'n' | null } {
  const pref = prefer ?? (fifths < 0 ? 'flat' : 'sharp');
  const sp = spell(m, pref);
  const sig = keySig(fifths)[sp.letter];
  const acc = sp.acc === sig ? null : sp.acc || 'n';
  return { key: `${sp.letter}/${sp.octave}`, acc };
}

const KEYS = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
export const keyName = (fifths: number) => KEYS[fifths + 7];

export const emptyScore = (over: Partial<Score> = {}): Score => ({ clef: 'treble', keyFifths: 0, meter: [4, 4], items: [], bpm: 84, ...over });
