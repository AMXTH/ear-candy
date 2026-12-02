import { describe, it, expect } from 'vitest';
import { noteName, parseNote, pc, freq, letterOf } from '../../src/music/pitch';
import { semis, intervalClass } from '../../src/music/interval';
import { buildChord, rootOf } from '../../src/music/chord';
import { scaleNotes, diatonicTriad } from '../../src/music/scale';
import { beats, toSeconds } from '../../src/music/rhythm';
import { contourOf, shapeScore } from '../../src/music/contour';
import { createRng } from '../../src/music/rng';
import { voiceProgression } from '../../src/music/progression';

describe('pitch', () => {
  it('names notes with sharps by default', () => expect(noteName(60)).toBe('C4'));
  it('names notes with flats on request', () => expect(noteName(61, 'flat')).toBe('Db4'));
  it('parses sharps and flats', () => {
    expect(parseNote('F#3')).toBe(54);
    expect(parseNote('Bb2')).toBe(46);
    expect(parseNote('A0')).toBe(21);
  });
  it('rejects garbage', () => expect(() => parseNote('H9')).toThrow());
  it('pitch class wraps', () => expect(pc(61)).toBe(1));
  it('A4 is 440', () => expect(freq(69)).toBeCloseTo(440));
  it('letter respects spelling', () => {
    expect(letterOf(61, 'sharp')).toBe('C');
    expect(letterOf(61, 'flat')).toBe('D');
  });
});

describe('interval', () => {
  it('signed semitones', () => expect(semis(60, 55)).toBe(-5));
  it('classes', () => {
    expect(intervalClass(60, 60)).toBe('same');
    expect(intervalClass(60, 62)).toBe('step');
    expect(intervalClass(64, 60)).toBe('skip');
    expect(intervalClass(60, 67)).toBe('leap');
    expect(intervalClass(60, 72)).toBe('octave');
  });
});

describe('chord', () => {
  it('builds a first inversion minor triad', () => expect(buildChord(60, 'min', 1)).toEqual([63, 67, 72]));
  it('builds root position major', () => expect(buildChord(60, 'maj')).toEqual([60, 64, 67]));
  it('finds root of an inversion', () => expect(rootOf([64, 67, 72])).toBe(60));
  it('finds root of a second inversion minor', () => expect(rootOf(buildChord(57, 'min', 2))).toBe(57));
  it('finds root of a diminished triad', () => expect(rootOf([59, 62, 65])).toBe(59));
  it('returns null for a cluster', () => expect(rootOf([60, 61, 62])).toBeNull());
});

describe('scale', () => {
  it('major scale from C', () => expect(scaleNotes(60, 'major', 8)).toEqual([60, 62, 64, 65, 67, 69, 71, 72]));
  it('A minor tonic triad is minor', () => expect(diatonicTriad(57, 'minor', 1).quality).toBe('min'));
  it('C major V triad', () => expect(diatonicTriad(60, 'major', 5).notes).toEqual([67, 71, 74]));
  it('C major vii is diminished', () => expect(diatonicTriad(60, 'major', 7).quality).toBe('dim'));
});

describe('rhythm', () => {
  it('dotted eighth', () => expect(beats('8', 1)).toBe(0.75));
  it('whole note', () => expect(beats('w')).toBe(4));
  it('beats to seconds', () => expect(toSeconds(2, 120)).toBe(1));
});

describe('contour', () => {
  it('directions', () => expect(contourOf([60, 64, 64, 62])).toEqual(['up', 'same', 'down']));
  it('a perfect drawing scores high', () => {
    const target = [60, 64, 67, 62];
    const drawn = [
      { x: 0, y: 100 }, { x: 33, y: 60 }, { x: 66, y: 30 }, { x: 100, y: 80 },
    ];
    expect(shapeScore(drawn, target)).toBeGreaterThan(0.9);
  });
  it('an inverted drawing scores low', () => {
    const target = [60, 64, 67, 62];
    const drawn = [
      { x: 0, y: 30 }, { x: 33, y: 70 }, { x: 66, y: 100 }, { x: 100, y: 50 },
    ];
    expect(shapeScore(drawn, target)).toBeLessThan(0.3);
  });
  it('too few points scores 0', () => expect(shapeScore([{ x: 0, y: 0 }], [60, 62, 64])).toBe(0));
});

describe('rng', () => {
  it('is deterministic per seed', () => {
    const a = createRng(1), b = createRng(1);
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });
  it('int is inclusive and in range', () => {
    const r = createRng(7);
    const vals = Array.from({ length: 500 }, () => r.int(2, 4));
    expect(Math.min(...vals)).toBe(2);
    expect(Math.max(...vals)).toBe(4);
  });
  it('shuffle keeps all items', () => {
    expect(createRng(3).shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
});

describe('progression', () => {
  it('ends with the tonic in the bass', () => {
    const chords = voiceProgression({ tonic: 62, mode: 'major', degrees: [1, 4, 5, 1] }, 48);
    expect(chords).toHaveLength(4);
    const last = chords[3];
    expect(pc(Math.min(...last))).toBe(pc(62));
  });
  it('upper voices move smoothly (each voice within 7 semitones)', () => {
    const chords = voiceProgression({ tonic: 60, mode: 'major', degrees: [1, 6, 4, 5, 1] }, 48);
    for (let i = 1; i < chords.length; i++) {
      const a = chords[i - 1].slice(1), b = chords[i].slice(1);
      a.forEach((n, j) => expect(Math.abs(n - b[j])).toBeLessThanOrEqual(7));
    }
  });
});

import { spellingFor } from '../../src/music/scale';
describe('spellingFor', () => {
  it('flat keys spell with flats', () => {
    expect(spellingFor(65, 'major')).toBe('flat'); // F
    expect(spellingFor(70, 'major')).toBe('flat'); // Bb
    expect(spellingFor(62, 'minor')).toBe('flat'); // D minor (relative F)
  });
  it('sharp and natural keys spell with sharps', () => {
    expect(spellingFor(62, 'major')).toBe('sharp'); // D
    expect(spellingFor(60, 'major')).toBe('sharp');
    expect(spellingFor(64, 'minor')).toBe('sharp'); // E minor
  });
});
