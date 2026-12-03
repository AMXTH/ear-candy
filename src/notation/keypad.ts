import type { Dur } from '../music/rhythm';
import type { NItem, Score } from './model';

export type KeyId =
  | 'w' | 'h' | 'q' | '8' | '16' | 'dot' | 'rest' | 'tie' | 'sharp' | 'flat' | 'natural' | 'octUp' | 'octDown'
  | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'left' | 'right' | 'del' | 'undo' | 'chord';

export type EditorState = { score: Score; cursor: number; octave: number; dur: Dur; chord: boolean; history: { score: Score; cursor: number }[] };

const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DURS: Dur[] = ['w', 'h', 'q', '8', '16'];

export const initEditor = (score: Score, octave = 4): EditorState => ({ score, cursor: score.items.length, octave, dur: 'q', chord: false, history: [] });

const staffFor = (s: Score, pitch: number | null): 'treble' | 'bass' => (s.clef === 'bass' ? 'bass' : s.clef === 'grand' && pitch !== null && pitch < 60 ? 'bass' : 'treble');

function commit(st: EditorState, items: NItem[], cursor: number, extra: Partial<EditorState> = {}): EditorState {
  return { ...st, ...extra, score: { ...st.score, items }, cursor, history: [...st.history, { score: st.score, cursor: st.cursor }].slice(-100) };
}

/** Insert pitch as a note, or add it to the previous item in chord mode. */
export function insertPitch(st: EditorState, pitch: number): EditorState {
  const items = [...st.score.items];
  if (st.chord && st.cursor > 0 && items[st.cursor - 1]?.pitches.length) {
    const prev = items[st.cursor - 1];
    let p = pitch;
    while (prev.pitches.includes(p) || p <= Math.max(...prev.pitches) - 12) p += 12;
    items[st.cursor - 1] = { ...prev, pitches: [...prev.pitches, p].sort((a, b) => a - b), spell: [...(prev.spell ?? prev.pitches.map(() => undefined)), undefined] };
    return commit(st, items, st.cursor);
  }
  items.splice(st.cursor, 0, { pitches: [pitch], dur: st.dur, dots: 0, staff: staffFor(st.score, pitch) });
  return commit(st, items, st.cursor + 1);
}

/** Move a written single note to another pitch; keeps the cursor where it is. */
export function movePitch(st: EditorState, index: number, pitch: number): EditorState {
  const at = st.score.items[index];
  if (!at || at.pitches.length !== 1 || at.pitches[0] === pitch) return st;
  const items = [...st.score.items];
  items[index] = { ...at, pitches: [pitch], spell: undefined, staff: staffFor(st.score, pitch) };
  return commit(st, items, st.cursor);
}

export function applyKey(st: EditorState, k: KeyId): EditorState {
  const items = [...st.score.items];
  const last = st.cursor - 1;
  const at = items[last];
  if ((DURS as string[]).includes(k)) return { ...st, dur: k as Dur };
  if (k in LETTER_PC) return insertPitch(st, (st.octave + 1) * 12 + LETTER_PC[k]);
  switch (k) {
    case 'rest':
      items.splice(st.cursor, 0, { pitches: [], dur: st.dur, dots: 0, staff: staffFor(st.score, null) });
      return commit(st, items, st.cursor + 1);
    case 'dot':
      if (!at) return st;
      items[last] = { ...at, dots: at.dots ? 0 : 1 };
      return commit(st, items, st.cursor);
    case 'tie':
      if (!at || !at.pitches.length) return st;
      items[last] = { ...at, tie: !at.tie };
      return commit(st, items, st.cursor);
    case 'sharp':
    case 'flat':
    case 'natural': {
      if (!at || !at.pitches.length) return st;
      const top = at.pitches.length - 1;
      const pitches = [...at.pitches];
      const spell = [...(at.spell ?? at.pitches.map(() => undefined))];
      const base = pitches[top] - (spell[top] === 'sharp' ? 1 : spell[top] === 'flat' ? -1 : 0);
      pitches[top] = base + (k === 'sharp' ? 1 : k === 'flat' ? -1 : 0);
      spell[top] = k;
      items[last] = { ...at, pitches, spell };
      return commit(st, items, st.cursor);
    }
    case 'octUp':
    case 'octDown': {
      const d = k === 'octUp' ? 1 : -1;
      const octave = Math.max(1, Math.min(7, st.octave + d));
      if (!at || !at.pitches.length) return { ...st, octave };
      items[last] = { ...at, pitches: at.pitches.map((p) => p + 12 * d), staff: staffFor(st.score, at.pitches[0] + 12 * d) };
      return commit(st, items, st.cursor, { octave });
    }
    case 'chord':
      return { ...st, chord: !st.chord };
    case 'left':
      return { ...st, cursor: Math.max(0, st.cursor - 1) };
    case 'right':
      return { ...st, cursor: Math.min(items.length, st.cursor + 1) };
    case 'del':
      if (st.cursor === 0) return st;
      items.splice(last, 1);
      return commit(st, items, st.cursor - 1);
    case 'undo': {
      const h = st.history[st.history.length - 1];
      if (!h) return st;
      return { ...st, score: h.score, cursor: h.cursor, history: st.history.slice(0, -1) };
    }
  }
  return st;
}

const U1: KeyId[] = ['left', 'right', 'del', 'undo'];
const U3: KeyId[] = [...U1, 'w', 'h', 'q', '8', 'dot', 'rest'];
const U4: KeyId[] = [...U3, '16', 'C', 'D', 'E', 'F', 'G', 'A', 'B', 'octUp', 'octDown'];
const U5: KeyId[] = [...U4, 'sharp', 'flat', 'natural'];
const U6: KeyId[] = [...U5, 'chord'];
const U7: KeyId[] = [...U6, 'tie'];

export const KEYS_BY_UNIT: Record<number, KeyId[]> = { 1: U1, 2: U1, 3: U3, 4: U4, 5: U5, 6: U6, 7: U7, 8: U7, 9: U7, 10: U7, 11: U7, 12: U7, 13: U7 };

const SILENT: KeyId[] = ['rest', 'left', 'right', 'del', 'undo', 'chord', 'tie'];

/** What a key press sounds like: a length key plays a note that long, pitch keys play the note they made. */
export function keySound(k: KeyId, before: EditorState, after: EditorState, rhythmPitch?: number): { midi: number; time: number; dur: number; vel: number }[] {
  if (SILENT.includes(k)) return [];
  const sec = (beatsLen: number) => Math.min(2.4, beatsLen * 0.5);
  if ((DURS as string[]).includes(k)) {
    const last = after.score.items[after.cursor - 1];
    const pitch = rhythmPitch ?? last?.pitches[last.pitches.length - 1] ?? 71;
    const b = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25 }[k as Dur];
    return [{ midi: pitch, time: 0, dur: sec(b), vel: 0.6 }];
  }
  const item = after.score.items[after.cursor - 1];
  if (!item || !item.pitches.length) return [];
  if (k === 'dot') return [{ midi: item.pitches[item.pitches.length - 1], time: 0, dur: sec(item.dots ? 1.5 : 1), vel: 0.6 }];
  const changed = item.pitches.filter((p, i) => before.score.items[after.cursor - 1]?.pitches[i] !== p || before.score.items.length !== after.score.items.length);
  const ps = changed.length ? changed : [item.pitches[item.pitches.length - 1]];
  return ps.map((p) => ({ midi: p, time: 0, dur: 0.6, vel: 0.6 }));
}
