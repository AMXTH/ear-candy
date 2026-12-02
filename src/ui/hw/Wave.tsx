import { useMemo } from 'react';

export function Wave({ bars = 40, seed = 7, live = false, color, style }: { bars?: number; seed?: number; live?: boolean; color?: string; style?: React.CSSProperties }) {
  const heights = useMemo(() => {
    let s = seed || 5;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: bars }, (_, i) => {
      const env = Math.sin((Math.PI * i) / bars) * 0.7 + 0.3;
      return Math.max(6, Math.round(r() * 100 * env));
    });
  }, [bars, seed]);
  return (
    <div className={`hw-wave ${live ? 'live' : ''}`} style={style} aria-hidden="true">
      {heights.map((h, i) => (
        <i key={i} style={{ height: `${h}%`, background: color, animationDelay: `${(i % 7) * 0.09}s` }} />
      ))}
    </div>
  );
}
