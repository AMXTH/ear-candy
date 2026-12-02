export const SWEEP = 135;

export function angleFor(v: number, min: number, max: number): number {
  const t = max === min ? 0 : (Math.min(max, Math.max(min, v)) - min) / (max - min);
  return -SWEEP + t * 2 * SWEEP;
}

/** Vertical drag: dragging up (negative dy) by `sensitivityPx` spans the full range. */
export function valueFromDrag(start: number, dyPx: number, range: [number, number], sensitivityPx = 200): number {
  const [lo, hi] = range;
  const v = start - (dyPx / sensitivityPx) * (hi - lo);
  return Math.min(hi, Math.max(lo, v));
}

/** Snap to `detents` evenly spaced positions across min..max (inclusive). */
export function snap(v: number, min: number, max: number, detents?: number): number {
  if (!detents || detents < 2) return v;
  const stepSize = (max - min) / (detents - 1);
  return min + Math.round((v - min) / stepSize) * stepSize;
}
