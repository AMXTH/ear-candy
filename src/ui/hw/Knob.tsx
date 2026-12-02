import { useRef, type CSSProperties } from 'react';
import { angleFor, snap, valueFromDrag } from './knobMath';

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  onRelease?: (v: number) => void;
  size?: number;
  finish?: 'dark' | 'cream';
  detents?: number;
  arc?: boolean;
  sensitivityPx?: number;
  step?: number;
  style?: CSSProperties;
};

export function Knob({ label, value, min, max, onChange, onRelease, size = 72, finish = 'dark', detents, arc, sensitivityPx = 220, step, style }: Props) {
  const drag = useRef<{ y: number; x: number; v: number } | null>(null);
  const last = useRef(value);
  last.current = value;
  const st = step ?? (detents && detents > 1 ? (max - min) / (detents - 1) : (max - min) / 100);
  const set = (v: number) => {
    const s = snap(Math.min(max, Math.max(min, v)), min, max, detents);
    const r = Math.round(s * 1000) / 1000;
    if (r !== last.current) onChange(r);
    last.current = r;
  };
  const a = angleFor(value, min, max);
  const arcLen = ((a + 135) / 270) * 0.75;
  return (
    <div
      role="slider"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      tabIndex={0}
      className={`hw-knob ${finish === 'cream' ? 'k-cream' : ''}`}
      style={{ width: size, height: size, ...style }}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        drag.current = { y: e.clientY, x: e.clientX, v: value };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const dy = e.clientY - drag.current.y - (e.clientX - drag.current.x);
        set(valueFromDrag(drag.current.v, dy, [min, max], sensitivityPx));
      }}
      onPointerUp={() => {
        if (drag.current) onRelease?.(last.current);
        drag.current = null;
      }}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); set(value + st); }
        if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); set(value - st); }
      }}
      onKeyUp={(e) => {
        if (e.key.startsWith('Arrow')) onRelease?.(last.current);
      }}
    >
      {arc && (
        <svg className="hw-knob-arc" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(0,0,0,.25)" strokeWidth="3" strokeDasharray="216.8 289" transform="rotate(135 50 50)" strokeLinecap="round" />
          <circle cx="50" cy="50" r="46" fill="none" stroke="#f2b632" strokeWidth="3" strokeDasharray={`${arcLen * 289} 289`} transform="rotate(135 50 50)" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 3px #f2b632)' }} />
        </svg>
      )}
      <div className="ring" />
      <div className="cap" style={{ transform: `rotate(${a}deg)` }} />
    </div>
  );
}
