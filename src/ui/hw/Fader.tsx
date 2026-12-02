import { useRef, useState } from 'react';

type Props = {
  label: string;
  value: number; // -1..1, 0 centre
  onChange: (v: number) => void;
  onRelease?: (v: number) => void;
  length?: number;
  thickness?: number;
  vertical?: boolean;
  springBack?: boolean;
  disabled?: boolean;
};

/** A recessed slot with a rubber cap. Vertical: up is +1. */
export function Fader({ label, value, onChange, onRelease, length = 200, thickness = 56, vertical = true, springBack, disabled }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const capLen = Math.round(thickness * 0.62);
  const travel = length - capLen - 12;
  const pos = ((1 - value) / 2) * travel + 6; // px from top/left
  const toValue = (clientX: number, clientY: number) => {
    const r = ref.current!.getBoundingClientRect();
    const p = vertical ? clientY - r.top : clientX - r.left;
    const v = 1 - ((p - 6 - capLen / 2) / travel) * 2;
    return Math.max(-1, Math.min(1, vertical ? v : -v));
  };
  const valRef = useRef(value);
  valRef.current = value;
  return (
    <div
      ref={ref}
      role="slider"
      aria-label={label}
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      aria-valuemin={-1}
      aria-valuemax={1}
      aria-valuenow={Math.round(value * 100) / 100}
      tabIndex={disabled ? -1 : 0}
      className={`hw-fader ${dragging ? 'dragging' : ''}`}
      style={vertical ? { width: thickness, height: length } : { width: length, height: thickness }}
      onPointerDown={(e) => {
        if (disabled) return;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setDragging(true);
        onChange(toValue(e.clientX, e.clientY));
      }}
      onPointerMove={(e) => dragging && onChange(toValue(e.clientX, e.clientY))}
      onPointerUp={() => {
        if (!dragging) return;
        setDragging(false);
        onRelease?.(valRef.current);
        if (springBack) onChange(0);
      }}
      onPointerCancel={() => setDragging(false)}
      onKeyDown={(e) => {
        if (disabled) return;
        const d = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
        if (d) { e.preventDefault(); onChange(d); onRelease?.(d); }
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(0); onRelease?.(0); }
      }}
    >
      <div className="slot" style={vertical ? { left: '50%', top: 12, bottom: 12, width: 3, marginLeft: -1.5 } : { top: '50%', left: 12, right: 12, height: 3, marginTop: -1.5 }} />
      <div className="tick" style={vertical ? { left: 8, right: 8, top: '50%', height: 1 } : { top: 8, bottom: 8, left: '50%', width: 1 }} />
      <div
        className="cap hw-pad"
        style={
          vertical
            ? { left: 5, right: 5, top: pos, height: capLen, minHeight: 0, minWidth: 0 }
            : { top: 5, bottom: 5, left: length - pos - capLen, width: capLen, minHeight: 0, minWidth: 0 }
        }
      />
    </div>
  );
}
