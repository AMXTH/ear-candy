import { useEffect, useRef, useState } from 'react';
import { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, Beam, StaveTie, StaveConnector, Dot, BarNote, type StemmableNote } from 'vexflow';
import { accidentalFor, barBeats, itemBeats, keyName, midiToStaffPos, staffYToMidi, type Diff, type NItem, type Score } from './model';

export const INK = '#eee9dd';
export const HOT = '#f2b632';
export const CURSOR = '#7a5cf0';
export const BAD = '#ff7a66';
export const GOOD = '#9fe0b0';

const VF_DUR: Record<string, string> = { w: 'w', h: 'h', q: 'q', '8': '8', '16': '16' };

type Props = {
  score: Score;
  highlight?: number | null;
  cursor?: number | null;
  marks?: Diff[];
  good?: boolean;
  onTap?: (midi: number, staff: 'treble' | 'bass', x: number) => void;
  /** Tap a written note (nearest by x). */
  onNoteTap?: (index: number) => void;
  /** Press on a written note and drag it up or down to move it to another line or space. */
  onMoveNote?: (index: number, midi: number) => void;
  minHeight?: number;
};

type Layout = { staves: { staff: 'treble' | 'bass'; top: number; spacing: number }[]; noteX: number[]; endX: number; width: number; height: number };

function makeNotes(items: { it: NItem; idx: number }[], s: Score, clef: 'treble' | 'bass', marks: Diff[], highlight: number | null | undefined, good?: boolean) {
  const notes: (StaveNote | BarNote)[] = [];
  const byIdx = new Map<number, StaveNote>();
  const bar = barBeats(s);
  let acc = 0;
  const pref = s.keyFifths < 0 ? 'flat' : 'sharp';
  items.forEach(({ it, idx }, k) => {
    if (k > 0 && acc >= bar - 1e-6) { notes.push(new BarNote()); acc = 0; }
    const rest = it.pitches.length === 0;
    const specs = rest ? [] : it.pitches.map((p, i) => accidentalFor(p, s.keyFifths, it.spell?.[i] === 'flat' ? 'flat' : it.spell?.[i] === 'sharp' ? 'sharp' : pref));
    const n = new StaveNote({
      keys: rest ? [clef === 'treble' ? 'b/4' : 'd/3'] : specs.map((x) => x.key),
      duration: VF_DUR[it.dur] + (rest ? 'r' : ''),
      clef,
      auto_stem: true,
    });
    specs.forEach((x, i) => x.acc && n.addModifier(new Accidental(x.acc), i));
    if (it.dots) Dot.buildAndAttach([n], { all: true });
    const mark = marks.find((m) => m.index === idx);
    const color = highlight === idx ? HOT : mark ? BAD : good ? GOOD : INK;
    n.setStyle({ fillStyle: color, strokeStyle: color });
    notes.push(n);
    byIdx.set(idx, n);
    acc += itemBeats(it);
  });
  return { notes, byIdx };
}

/** Engraved staff on the hardware screen. */
export function StaffView({ score, highlight, cursor, marks = [], good, onTap, onNoteTap, onMoveNote, minHeight }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const grab = useRef<{ index: number; midi: number; staff: 'treble' | 'bass' } | null>(null);
  const [w, setW] = useState(320);
  const layout = useRef<Layout | null>(null);

  useEffect(() => {
    const el = host.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const div = host.current;
    if (!div) return;
    div.innerHTML = '';
    const grand = score.clef === 'grand';
    const clefs: ('treble' | 'bass')[] = grand ? ['treble', 'bass'] : [score.clef === 'bass' ? 'bass' : 'treble'];
    const count = Math.max(...clefs.map((c) => score.items.filter((i) => i.staff === c || !grand).length), 1);
    const width = Math.max(w, 110 + count * 44);
    const height = Math.max(minHeight ?? 0, grand ? 230 : 130);
    const r = new Renderer(div, Renderer.Backends.SVG);
    r.resize(width, height);
    const ctx = r.getContext();
    ctx.setFillStyle(INK);
    ctx.setStrokeStyle(INK);
    const staves = clefs.map((c, i) => {
      const st = new Stave(6, grand ? 14 + i * 100 : (height - 90) / 2, width - 14);
      st.setStyle({ fillStyle: INK, strokeStyle: 'rgba(238,233,221,.55)' });
      st.addClef(c);
      if (score.keyFifths) st.addKeySignature(keyName(score.keyFifths));
      st.addTimeSignature(`${score.meter[0]}/${score.meter[1]}`);
      st.setContext(ctx).draw();
      return st;
    });
    if (grand) {
      new StaveConnector(staves[0], staves[1]).setType('brace').setContext(ctx).draw();
      new StaveConnector(staves[0], staves[1]).setType('singleLeft').setContext(ctx).draw();
    }
    const all: StaveNote[] = [];
    const byIdxAll = new Map<number, StaveNote>();
    const voices: Voice[] = [];
    const beams: Beam[] = [];
    clefs.forEach((c) => {
      const its = score.items.map((it, idx) => ({ it, idx })).filter(({ it }) => (grand ? it.staff === c : true));
      const { notes, byIdx } = makeNotes(its, score, c, marks, highlight, good);
      byIdx.forEach((v, k) => byIdxAll.set(k, v));
      all.push(...([...byIdx.values()] as StaveNote[]));
      const v = new Voice({ num_beats: 4, beat_value: 4 }).setMode(Voice.Mode.SOFT);
      if (notes.length) v.addTickables(notes);
      voices.push(v);
      beams.push(...Beam.generateBeams(notes.filter((n) => n instanceof StaveNote) as StemmableNote[]));
    });
    const stave0 = staves[0];
    const avail = width - (stave0.getNoteStartX() - 6) - 30;
    const fmt = new Formatter();
    voices.forEach((v) => v.getTickables().length && fmt.joinVoices([v]));
    const withNotes = voices.filter((v) => v.getTickables().length);
    if (withNotes.length) fmt.format(withNotes, Math.max(40, avail));
    voices.forEach((v, i) => v.getTickables().length && v.draw(ctx, staves[i]));
    beams.forEach((b) => b.setContext(ctx).draw());
    // ties
    score.items.forEach((it, idx) => {
      if (!it.tie) return;
      const next = score.items.findIndex((x, j) => j > idx && x.staff === it.staff);
      const a = byIdxAll.get(idx), b = byIdxAll.get(next);
      if (a && b) new StaveTie({ first_note: a, last_note: b, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
    });
    const noteX = score.items.map((_, idx) => byIdxAll.get(idx)?.getAbsoluteX() ?? 0);
    const endX = noteX.length ? Math.max(...noteX) + 34 : stave0.getNoteStartX() + 10;
    layout.current = {
      staves: staves.map((s, i) => ({ staff: clefs[i], top: s.getYForLine(0), spacing: s.getSpacingBetweenLines() })),
      noteX,
      endX,
      width,
      height,
    };
    if (cursor !== null && cursor !== undefined) {
      const x = cursor < noteX.length ? noteX[cursor] - 10 : endX;
      const svg = div.querySelector('svg');
      if (svg) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        const top = staves[0].getYForLine(0) - 12, bottom = staves[staves.length - 1].getYForLine(4) + 12;
        line.setAttribute('x', String(x));
        line.setAttribute('y', String(top));
        line.setAttribute('width', '3');
        line.setAttribute('rx', '1.5');
        line.setAttribute('height', String(bottom - top));
        line.setAttribute('fill', CURSOR);
        line.setAttribute('style', `filter: drop-shadow(0 0 4px ${CURSOR})`);
        svg.appendChild(line);
      }
      const sc = div.parentElement;
      if (sc && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, x - sc.clientWidth * 0.65);
    }
    void all;
  }, [score, highlight, cursor, marks, good, w, minHeight]);

  return (
    <div
      ref={host}
      className="staffview"
      onPointerDown={(e) => {
        if ((!onTap && !onNoteTap) || !layout.current) return;
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const y = e.clientY - r.top, x = e.clientX - r.left;
        const L = layout.current;
        if (onNoteTap) {
          let best = -1, dist = Infinity;
          L.noteX.forEach((nx, i) => {
            if (!score.items[i]?.pitches.length) return;
            const d = Math.abs(nx + 6 - x);
            if (d < dist) { dist = d; best = i; }
          });
          if (best >= 0 && dist < 40) onNoteTap(best);
          return;
        }
        const st = L.staves.reduce((best, s) => (Math.abs(y - (s.top + 2 * s.spacing)) < Math.abs(y - (best.top + 2 * best.spacing)) ? s : best));
        const midi = staffYToMidi(Math.max(-6, Math.min(14, Math.round((y - st.top) / (st.spacing / 2)))), st.staff);
        if (onMoveNote) {
          // A press on a single written note grabs it; anywhere else adds a new one.
          const hit = nearestNote(L, score, x, st.staff);
          if (hit >= 0) {
            grab.current = { index: hit, midi, staff: st.staff };
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            onMoveNote(hit, midi);
            return;
          }
        }
        onTap?.(midi, st.staff, x);
      }}
      onPointerMove={(e) => {
        const g = grab.current, L = layout.current;
        if (!g || !L || !onMoveNote) return;
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const st = L.staves.find((s) => s.staff === g.staff) ?? L.staves[0];
        const midi = staffYToMidi(Math.max(-6, Math.min(14, Math.round((e.clientY - r.top - st.top) / (st.spacing / 2)))), g.staff);
        if (midi !== g.midi) { g.midi = midi; onMoveNote(g.index, midi); }
      }}
      onPointerUp={() => { grab.current = null; }}
      onPointerCancel={() => { grab.current = null; }}
    />
  );
}

/** The single-pitch note under x (within reach of a fingertip), or -1. */
function nearestNote(L: Layout, score: Score, x: number, staff: 'treble' | 'bass'): number {
  let best = -1, dist = Infinity;
  L.noteX.forEach((nx, i) => {
    const it = score.items[i];
    if (!it || it.pitches.length !== 1) return;
    if (score.clef === 'grand' && it.staff !== staff) return;
    const d = Math.abs(nx + 6 - x);
    if (d < dist) { dist = d; best = i; }
  });
  return dist <= 16 ? best : -1;
}

export { midiToStaffPos };
