import { useRef } from 'react';
import type { Score } from './model';

export const DOT_LO = 55;
export const DOT_HI = 79;
const TOPY = 12, BOTY = 88; // svg units

const xsFor = (n: number) => Array.from({ length: n }, (_, i) => 12 + ((i + 0.5) * 76) / n);
const yOf = (m: number) => BOTY - ((m - DOT_LO) / (DOT_HI - DOT_LO)) * (BOTY - TOPY);

/** Fractions of the drawing (0..1) → slot index and pitch. */
export function dotFromPoint(xf: number, yf: number, slots: number): { index: number; midi: number } {
  const xs = xsFor(slots);
  const x = xf * 100;
  const index = xs.reduce((best, cx, i) => (Math.abs(cx - x) < Math.abs(xs[best] - x) ? i : best), 0);
  const y = Math.max(TOPY, Math.min(BOTY, yf * 100));
  const midi = Math.round(DOT_LO + ((BOTY - y) / (BOTY - TOPY)) * (DOT_HI - DOT_LO));
  return { index, midi };
}

type Props = {
  score: Score;
  highlight?: number | null;
  slots?: number;
  /** Slots at or after this index can be placed and dragged. */
  editableFrom?: number | null;
  onPlace?: (index: number, midi: number) => void;
  onRelease?: (index: number, midi: number) => void;
  good?: boolean;
  marks?: number[];
  /** After checking: where the notes really were, drawn as pink orbs under the learner's dots. */
  ghost?: number[];
};

/** Unit 1: glowing dots, no staff. Tap a slot to place, drag to adjust. */
export function DotsView({ score, highlight, slots, editableFrom, onPlace, onRelease, good, marks = [], ghost }: Props) {
  const n = Math.max(slots ?? score.items.length, 1);
  const xs = xsFor(n);
  const drag = useRef<{ index: number; midi: number } | null>(null);
  const editable = onPlace && editableFrom !== null && editableFrom !== undefined;
  const at = (e: React.PointerEvent) => {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    return dotFromPoint((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, n);
  };
  const next = editable ? score.items.findIndex((x, k) => k >= editableFrom! && !x.pitches.length) : -1;
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ width: '100%', height: 190, touchAction: 'none', cursor: editable ? 'ns-resize' : 'default' }}
      onPointerDown={(e) => {
        if (!editable) return;
        const p = at(e);
        if (p.index < editableFrom!) return;
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
        drag.current = p;
        onPlace!(p.index, p.midi);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const p = at(e);
        if (p.midi !== drag.current.midi) {
          drag.current = { index: drag.current.index, midi: p.midi };
          onPlace!(drag.current.index, p.midi);
        }
      }}
      onPointerUp={() => {
        if (drag.current) onRelease?.(drag.current.index, drag.current.midi);
        drag.current = null;
      }}
      onPointerCancel={() => (drag.current = null)}
    >
      {[0, 1, 2, 3, 4].map((k) => <line key={`h${k}`} x1="6" x2="94" y1={TOPY + (k * (BOTY - TOPY)) / 4} y2={TOPY + (k * (BOTY - TOPY)) / 4} stroke="rgba(255,255,255,.07)" strokeWidth="0.5" />)}
      {xs.map((x, i) => <line key={`g${i}`} x1={x} x2={x} y1="6" y2="94" stroke="rgba(255,255,255,.06)" strokeWidth="0.6" />)}
      {editable && xs.map((x, i) => (i >= editableFrom! ? <rect key={`e${i}`} x={x - 6} y="6" width="12" height="88" rx="3" fill={i === next ? 'rgba(122,92,240,.18)' : 'rgba(122,92,240,.06)'} stroke={i === next ? '#7a5cf0' : 'rgba(122,92,240,.35)'} strokeWidth="0.6" /> : null))}
      {ghost?.map((m, i) => (
        <g key={`gh${i}`}>
          <ellipse cx={xs[i]} cy={yOf(m)} rx="6" ry="9" fill="rgba(255,120,190,.18)" />
          <ellipse cx={xs[i]} cy={yOf(m)} rx="3.6" ry="5.4" fill="#ff8fc8" style={{ filter: 'drop-shadow(0 0 3px #ff6fb8)' }} opacity=".85" />
        </g>
      ))}
      {score.items.map((it, i) =>
        it.pitches.length ? (
          <ellipse
            key={i}
            cx={xs[i]}
            cy={yOf(it.pitches[0])}
            rx="3.6"
            ry="5.4"
            fill={highlight === i ? '#f2b632' : marks.includes(i) ? '#ff7a66' : good ? '#9fe0b0' : '#eee9dd'}
            style={{ filter: `drop-shadow(0 0 2px ${highlight === i ? '#f2b632' : 'rgba(255,255,255,.6)'})` }}
          />
        ) : null,
      )}
    </svg>
  );
}
