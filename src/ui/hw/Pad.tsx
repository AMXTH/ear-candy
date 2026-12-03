import { useState, type CSSProperties, type ReactNode } from 'react';

/**
 * Pads act on pointerdown. If that swaps the screen, the browser still sends the
 * tap's click to whatever is now under the finger. Swallow that one ghost click.
 */
let guardUntil = 0;
let guardEl: Element | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    (e) => {
      if (e.detail > 0 && performance.now() < guardUntil && !(guardEl && guardEl.isConnected && guardEl.contains(e.target as Node))) {
        e.preventDefault();
        e.stopPropagation();
        guardUntil = 0;
      }
    },
    true,
  );
}

export type PadTone = 'cream' | 'grey' | 'red' | 'black' | 'amber';
export type Glow = 'amber' | 'red' | 'white' | 'good' | 'bad' | null | undefined;

type Props = {
  label: string;
  onPress?: () => void;
  tone?: PadTone;
  glow?: Glow;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  pressed?: boolean;
};

export function Pad({ label, onPress, tone = 'cream', glow, disabled, className = '', style, children, pressed }: Props) {
  const [down, setDown] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      disabled={disabled}
      className={`hw-pad t-${tone} ${glow ? `g-${glow}` : ''} ${down || pressed ? 'is-down' : ''} ${className}`}
      style={style}
      onPointerDown={(e) => {
        if (disabled) return;
        guardUntil = performance.now() + 380;
        guardEl = e.currentTarget;
        setDown(true);
        try {
          (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
        } catch {
          /* synthetic or already released */
        }
        onPress?.();
      }}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onPointerCancel={() => setDown(false)}
      onClick={(e) => {
        if (!disabled && e.detail === 0) onPress?.();
      }}
    >
      {children}
    </button>
  );
}
