import type { Midi } from './pitch';

export type Dir = 'up' | 'down' | 'same';

export function contourOf(ms: Midi[]): Dir[] {
  return ms.slice(1).map((m, i) => (m > ms[i] ? 'up' : m < ms[i] ? 'down' : 'same'));
}

function znorm(v: number[]): number[] {
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
  return v.map((x) => (sd < 1e-9 ? 0 : (x - mean) / sd));
}

/**
 * Score a drawn path against a melody. Screen y grows downward, so it is negated.
 * Path is resampled at evenly spaced x positions (one per note), both are z-normalized,
 * and the score is 1 - mean|diff| / 2, clamped to 0..1.
 */
export function shapeScore(drawn: { x: number; y: number }[], target: Midi[]): number {
  if (drawn.length < 2 || target.length < 2) return 0;
  const pts = [...drawn].sort((a, b) => a.x - b.x);
  const x0 = pts[0].x, x1 = pts[pts.length - 1].x;
  if (x1 - x0 < 1e-6) return 0;
  const sample = target.map((_, i) => {
    const x = x0 + ((x1 - x0) * i) / (target.length - 1);
    let j = 0;
    while (j < pts.length - 2 && pts[j + 1].x < x) j++;
    const a = pts[j], b = pts[j + 1];
    const t = b.x === a.x ? 0 : Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
    return -(a.y + (b.y - a.y) * t);
  });
  const allSame = target.every((m) => m === target[0]);
  const s = znorm(sample), t = znorm(target);
  if (allSame) {
    const spread = Math.max(...sample) - Math.min(...sample);
    const h = Math.max(1, Math.abs(x1 - x0));
    return Math.max(0, 1 - spread / (0.3 * h));
  }
  const mad = s.reduce((acc, v, i) => acc + Math.abs(v - t[i]), 0) / s.length;
  return Math.max(0, Math.min(1, 1 - mad / 2));
}
