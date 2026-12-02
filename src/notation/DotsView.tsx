import type { Score } from './model';

type Props = { score: Score; highlight?: number | null; slots?: number; onPlace?: (index: number, midi: number) => void; editIndex?: number | null; good?: boolean; marks?: number[] };

const LO = 55, HI = 79;
const yOf = (m: number) => 88 - ((m - LO) / (HI - LO)) * 76;

/** Unit 1: glowing dots, no staff. */
export function DotsView({ score, highlight, slots, onPlace, editIndex, good, marks = [] }: Props) {
  const n = Math.max(slots ?? score.items.length, 1);
  const xs = Array.from({ length: n }, (_, i) => 12 + ((i + 0.5) * 76) / n);
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ width: '100%', height: 170, touchAction: 'none', cursor: onPlace ? 'pointer' : 'default' }}
      onPointerDown={(e) => {
        if (!onPlace || editIndex === null || editIndex === undefined) return;
        const r = (e.currentTarget as SVGElement).getBoundingClientRect();
        const y = ((e.clientY - r.top) / r.height) * 100;
        const m = Math.round(LO + ((88 - y) / 76) * (HI - LO));
        onPlace(editIndex, Math.max(LO, Math.min(HI, m)));
      }}
    >
      {xs.map((x, i) => <line key={`g${i}`} x1={x} x2={x} y1="8" y2="92" stroke="rgba(255,255,255,.06)" strokeWidth="0.6" />)}
      {editIndex !== null && editIndex !== undefined && <rect x={xs[editIndex] - 6} y="6" width="12" height="88" rx="3" fill="rgba(122,92,240,.18)" stroke="#7a5cf0" strokeWidth="0.6" />}
      {score.items.map((it, i) =>
        it.pitches.length ? (
          <ellipse
            key={i}
            cx={xs[i]}
            cy={yOf(it.pitches[0])}
            rx="3.6"
            ry="5.4"
            fill={highlight === i ? '#f2b632' : marks.includes(i) ? '#ff7a66' : good ? '#9fe0b0' : '#eee9dd'}
            style={{ filter: `drop-shadow(0 0 2px ${highlight === i ? '#f2b632' : 'rgba(255,255,255,.6)'})`, transition: 'cy .2s' }}
          />
        ) : null,
      )}
    </svg>
  );
}
