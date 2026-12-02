import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/music/rng';
import { composePiece } from '../../src/pieces/compose';
import { STYLES, type StyleId } from '../../src/pieces/styles';
import { crateGenerate, crateJudge } from '../../src/games/crate/logic';
import { pc } from '../../src/music/pitch';

const ids = Object.keys(STYLES) as StyleId[];

describe('composePiece', () => {
  it('has the seven crates', () => expect(ids.sort()).toEqual(['ballad', 'blues', 'classical', 'gospel', 'jazz', 'lofi', 'pop']));
  it('is deterministic per seed', () => {
    expect(composePiece('pop', 60, 'major', 8, createRng(4))).toEqual(composePiece('pop', 60, 'major', 8, createRng(4)));
  });
  it('ends on the home chord with the tonic in the bass', () => {
    for (const s of ids) for (const mode of ['major', 'minor'] as const) {
      const p = composePiece(s, 57, mode, 8, createRng(s.length));
      expect(p.degrees[p.degrees.length - 1]).toBe(1);
      expect(pc(p.bass[p.bass.length - 1])).toBe(pc(57));
    }
  });
  it('blues swings its offbeats', () => {
    const p = composePiece('blues', 60, 'major', 8, createRng(2));
    const beat = 60 / p.bpm;
    const offs = p.events.map((e) => (e.time / beat) % 1).filter((f) => f > 0.05 && f < 0.95);
    expect(offs.some((f) => Math.abs(f - 2 / 3) < 0.02)).toBe(true);
    expect(offs.some((f) => Math.abs(f - 0.5) < 0.02)).toBe(false);
  });
  it('changes are at bars where the chord differs', () => {
    const p = composePiece('gospel', 62, 'major', 8, createRng(9));
    const barSec = (60 / p.bpm) * 4;
    const exp = p.degrees.map((d, i) => (i > 0 && d !== p.degrees[i - 1] ? i * barSec : -1)).filter((x) => x >= 0);
    expect(p.changes.map((c) => +c.toFixed(4))).toEqual(exp.map((c) => +c.toFixed(4)));
  });
  it('stays on the piano', () => {
    for (const s of ids) composePiece(s, 64, 'minor', 8, createRng(1)).events.forEach((e) => {
      expect(e.midi).toBeGreaterThanOrEqual(28);
      expect(e.midi).toBeLessThanOrEqual(100);
    });
  });
});

describe('crate digger', () => {
  it('key task: the answer slot is the tonic', () => {
    for (let i = 0; i < 30; i++) {
      const r = crateGenerate('jazz', 'key')(5, createRng(i));
      const { slots, tonic } = r.meta as { slots: number[]; tonic: number };
      expect(pc(slots[r.answer as number])).toBe(pc(tonic));
    }
  });
  it('bass task: candidates are distinct and the answer is the real bass', () => {
    for (let i = 0; i < 30; i++) {
      const r = crateGenerate('pop', 'bass')(4, createRng(i));
      const { cands, bassRoots } = r.meta as { cands: number[][]; bassRoots: number[] };
      expect(new Set(cands.map((c) => c.join())).size).toBe(3);
      expect(cands[r.answer as number]).toEqual(bassRoots);
    }
  });
  it('changes task carries switchboard meta', () => {
    const r = crateGenerate('ballad', 'changes')(3, createRng(1));
    const m = r.meta as { changes: number[]; total: number };
    expect(r.answer).toEqual(m.changes);
    expect(m.total).toBeGreaterThan(0);
  });
  it('judge', () => {
    const r = crateGenerate('blues', 'key')(2, createRng(1));
    expect(crateJudge(r, r.answer).correct).toBe(true);
  });
});
