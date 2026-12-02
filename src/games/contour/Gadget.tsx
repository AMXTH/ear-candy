import { useRef, useState } from 'react';
import type { GadgetProps } from '../core/types';
import { Screen, Led, Grille } from '../../ui/hw';
import { Pick, MiniContour } from '../core/Pick';
import type { TwinAnswer } from './logic';

type Pt = { x: number; y: number };

export function ContourGadget({ round, phase, submit, showAnswer, disabled, sounding, result }: GadgetProps<number[], Pt[]>) {
  const ref = useRef<HTMLDivElement>(null);
  const [pts, setPts] = useState<Pt[]>([]);
  const drawing = useRef(false);
  const n = round.answer.length;
  const W = 300, H = 220;

  const local = (e: React.PointerEvent): Pt => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const ghost = () => {
    const lo = Math.min(...round.answer), hi = Math.max(...round.answer);
    const x0 = pts.length > 1 ? Math.min(...pts.map((p) => p.x)) : 30;
    const x1 = pts.length > 1 ? Math.max(...pts.map((p) => p.x)) : W - 30;
    return round.answer
      .map((m, i) => `${x0 + ((x1 - x0) * i) / (n - 1)},${hi === lo ? H / 2 : H - 30 - ((m - lo) / (hi - lo)) * (H - 60)}`)
      .join(' ');
  };
  const path = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const showGhost = showAnswer || phase === 'guided';
  const tone = result ? (result.correct ? '#9fe0b0' : '#ff7a66') : '#e5493a';

  return (
    <div>
      <Screen style={{ height: H }}>
        <div style={{ position: 'absolute', top: 10, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 8, zIndex: 3 }}>
          {Array.from({ length: n }, (_, i) => <Led key={i} on={sounding === i} color="amber" />)}
        </div>
        <div
          ref={ref}
          role="img"
          aria-label="Drawing pad"
          style={{ position: 'absolute', inset: 0, touchAction: 'none', cursor: disabled ? 'default' : 'crosshair', zIndex: 4 }}
          onPointerDown={(e) => {
            if (disabled) return;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            drawing.current = true;
            setPts([local(e)]);
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const p = local(e);
            setPts((a) => (a.length && Math.hypot(a[a.length - 1].x - p.x, a[a.length - 1].y - p.y) < 3 ? a : [...a, p]));
          }}
          onPointerUp={() => {
            if (!drawing.current) return;
            drawing.current = false;
            const xs = pts.map((p) => p.x);
            if (pts.length >= 2 && Math.max(...xs) - Math.min(...xs) > W * 0.25) submit(pts);
            else setPts([]);
          }}
        >
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: '100%' }} preserveAspectRatio="none">
            {showGhost && <polyline points={ghost()} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="2.5" strokeDasharray="4 7" strokeLinecap="round" />}
            {showAnswer && round.answer.map((_, i) => {
              const [x, y] = ghost().split(' ')[i].split(',').map(Number);
              return <circle key={i} cx={x} cy={y} r={sounding === i ? 8 : 5} fill={sounding === i ? '#f2b632' : 'rgba(255,255,255,.7)'} />;
            })}
            {pts.length > 1 && <polyline points={path} fill="none" stroke={tone} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 5px ${tone})` }} />}
            {pts.length > 0 && <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="8" fill="#fff" opacity=".85" />}
          </svg>
        </div>
      </Screen>
      <Grille style={{ marginTop: 14 }} />
    </div>
  );
}

export function TwinGadget({ round, play, sounding, submit, showAnswer, disabled }: GadgetProps<TwinAnswer, number>) {
  const cands = (round.meta as { cands: number[][] }).cands;
  return (
    <Pick
      count={3}
      segOf={(i) => i + 1}
      play={play}
      sounding={sounding}
      answer={round.answer}
      showAnswer={showAnswer}
      disabled={disabled}
      submit={submit}
      face={(i, rev) => (rev ? <MiniContour notes={cands[i]} /> : undefined)}
    />
  );
}
