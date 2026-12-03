import { describe, it, expect } from 'vitest';
import { toEvents, diff, fillsMeter, measures, staffYToMidi, accidentalFor, keyName, type Score, type NItem } from '../../src/notation/model';
import { applyKey, initEditor, KEYS_BY_UNIT, type KeyId } from '../../src/notation/keypad';

const q = (m: number, extra: Partial<NItem> = {}): NItem => ({ pitches: [m], dur: 'q', dots: 0, staff: 'treble', ...extra });
const score = (items: NItem[], extra: Partial<Score> = {}): Score => ({ clef: 'treble', keyFifths: 0, meter: [4, 4], items, bpm: 60, ...extra });

describe('notation model', () => {
  it('toEvents merges tied notes', () => {
    const ev = toEvents(score([q(60, { tie: true }), q(60)]));
    expect(ev).toHaveLength(1);
    expect(ev[0].dur).toBeCloseTo(2, 0);
  });
  it('toEvents places notes in time and skips rests', () => {
    const ev = toEvents(score([q(60), { pitches: [], dur: 'q', dots: 0, staff: 'treble' }, q(64, { dur: 'h' })]));
    expect(ev.map((e) => e.time)).toEqual([0, 2]);
  });
  it('toEvents runs treble and bass staves side by side', () => {
    const ev = toEvents(score([q(72), q(74), q(48, { staff: 'bass', dur: 'h' })], { clef: 'grand' }));
    expect(ev.filter((e) => e.time === 0).map((e) => e.midi).sort()).toEqual([48, 72]);
  });
  it('chords sound together', () => {
    expect(toEvents(score([{ pitches: [60, 64, 67], dur: 'q', dots: 0, staff: 'treble' }]))).toHaveLength(3);
  });
  it('diff flags the changed pitch', () => {
    const a = score([q(60), q(62), q(64), q(65)]);
    const b = score([q(60), q(62), q(63), q(65)]);
    expect(diff(a, b)).toEqual([{ index: 2, kind: 'pitch' }]);
  });
  it('diff flags durations, missing and extra notes', () => {
    const a = score([q(60), q(62)]);
    expect(diff(a, score([q(60, { dur: 'h' }), q(62)]))).toEqual([{ index: 0, kind: 'dur' }]);
    expect(diff(a, score([q(60)]))).toEqual([{ index: 1, kind: 'missing' }]);
    expect(diff(a, score([q(60), q(62), q(64)]))).toEqual([{ index: 2, kind: 'extra' }]);
  });
  it('fillsMeter', () => {
    expect(fillsMeter(score([q(60), q(60), q(60)]))).toBe(false);
    expect(fillsMeter(score([q(60), q(60), q(60), q(60)]))).toBe(true);
    expect(fillsMeter(score([q(60), q(60), q(60)], { meter: [3, 4] }))).toBe(true);
    expect(fillsMeter(score([]))).toBe(false);
  });
  it('measures split at the bar', () => {
    expect(measures(score([q(60), q(60, { dur: 'h' }), q(60), q(60), q(60)])).map((m) => m.length)).toEqual([3, 2]);
  });
  it('maps staff positions to pitches', () => {
    expect(staffYToMidi(0, 'treble')).toBe(77); // top line F5
    expect(staffYToMidi(4, 'treble')).toBe(71); // middle line B4
    expect(staffYToMidi(8, 'treble')).toBe(64); // bottom line E4
    expect(staffYToMidi(10, 'treble')).toBe(60); // ledger C4
    expect(staffYToMidi(4, 'bass')).toBe(50); // middle line D3
  });
  it('accidentals follow the key signature', () => {
    expect(accidentalFor(66, 1)).toEqual({ key: 'f/4', acc: null }); // F# in G major
    expect(accidentalFor(65, 1)).toEqual({ key: 'f/4', acc: 'n' }); // F natural in G major
    expect(accidentalFor(70, -1)).toEqual({ key: 'b/4', acc: null }); // Bb in F major
    expect(accidentalFor(61, 0)).toEqual({ key: 'c/4', acc: '#' });
    expect(accidentalFor(61, 0, 'flat')).toEqual({ key: 'd/4', acc: 'b' });
  });
  it('names keys', () => {
    expect(keyName(0)).toBe('C');
    expect(keyName(2)).toBe('D');
    expect(keyName(-3)).toBe('Eb');
  });
});

describe('keypad editor', () => {
  const run = (keys: KeyId[]) => keys.reduce(applyKey, initEditor(score([])));
  it('q C E undo leaves one quarter C', () => {
    const st = run(['q', 'C', 'E', 'undo']);
    expect(st.score.items).toHaveLength(1);
    expect(st.score.items[0]).toMatchObject({ pitches: [60], dur: 'q' });
  });
  it('sharp raises the last note', () => {
    expect(run(['C', 'sharp']).score.items[0].pitches).toEqual([61]);
    expect(run(['C', 'sharp']).score.items[0].spell).toEqual(['sharp']);
    expect(run(['E', 'flat']).score.items[0].pitches).toEqual([63]);
  });
  it('octave keys move the next notes and the last note', () => {
    const st = run(['C', 'octUp']);
    expect(st.score.items[0].pitches).toEqual([72]);
    expect(run(['C', 'octUp', 'D']).score.items[1].pitches).toEqual([74]);
  });
  it('durations, dots, rests, ties', () => {
    const st = run(['h', 'G', 'dot', '8', 'rest', 'q', 'A', 'tie', 'A']);
    expect(st.score.items.map((i) => [i.dur, i.dots, i.pitches.length])).toEqual([['h', 1, 1], ['8', 0, 0], ['q', 0, 1], ['q', 0, 1]]);
    expect(st.score.items[2].tie).toBe(true);
  });
  it('chord mode stacks notes', () => {
    const st = run(['C', 'chord', 'E', 'G']);
    expect(st.score.items).toHaveLength(1);
    expect(st.score.items[0].pitches).toEqual([60, 64, 67]);
  });
  it('cursor and delete', () => {
    const st = run(['C', 'D', 'E', 'left', 'del']);
    expect(st.score.items.map((i) => i.pitches[0])).toEqual([60, 64]);
    expect(st.cursor).toBe(1);
  });
  it('insert at the cursor', () => {
    const st = run(['C', 'E', 'left', 'D']);
    expect(st.score.items.map((i) => i.pitches[0])).toEqual([60, 62, 64]);
  });
  it('keys unlock by unit', () => {
    expect(KEYS_BY_UNIT[1]).not.toContain('sharp');
    expect(KEYS_BY_UNIT[5]).toContain('sharp');
    expect(KEYS_BY_UNIT[6]).toContain('chord');
  });
});

import { keySound } from '../../src/notation/keypad';
describe('keypad sounds', () => {
  const start = initEditor(score([]));
  it('a note-length key plays a note that long', () => {
    const after = applyKey(start, 'h');
    const ev = keySound('h', start, after, 71);
    expect(ev).toHaveLength(1);
    expect(ev[0].midi).toBe(71);
    expect(ev[0].dur).toBeGreaterThan(keySound('q', start, applyKey(start, 'q'), 71)[0].dur);
  });
  it('a letter plays the note it entered, a sharp the raised note', () => {
    const a = applyKey(start, 'C');
    expect(keySound('C', start, a).map((e) => e.midi)).toEqual([60]);
    const b = applyKey(a, 'sharp');
    expect(keySound('sharp', a, b).map((e) => e.midi)).toEqual([61]);
  });
  it('rests and navigation are silent', () => {
    expect(keySound('rest', start, applyKey(start, 'rest'), 71)).toEqual([]);
    expect(keySound('left', start, applyKey(start, 'left'))).toEqual([]);
  });
});

import { insertPitch, movePitch } from '../../src/notation/keypad';
describe('moving a placed note', () => {
  const blank: Score = { clef: 'treble', keyFifths: 0, meter: [4, 4], items: [], bpm: 84 };
  it('changes only that note and keeps the cursor', () => {
    let st = initEditor(blank);
    st = insertPitch(insertPitch(insertPitch(st, 60), 64), 67);
    const moved = movePitch(st, 0, 62);
    expect(moved.score.items.map((i) => i.pitches[0])).toEqual([62, 64, 67]);
    expect(moved.cursor).toBe(3);
    expect(moved.score.items).toHaveLength(3);
    expect(applyKey(moved, 'undo').score.items[0].pitches).toEqual([60]);
  });
  it('leaves chords and same-pitch moves alone', () => {
    const st = insertPitch(initEditor(blank), 60);
    expect(movePitch(st, 0, 60)).toBe(st);
    const chord = { ...st, score: { ...st.score, items: [{ ...st.score.items[0], pitches: [60, 64] }] } };
    expect(movePitch(chord, 0, 62)).toBe(chord);
  });
});
