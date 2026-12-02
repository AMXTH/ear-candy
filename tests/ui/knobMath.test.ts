import { describe, it, expect } from 'vitest';
import { angleFor, valueFromDrag, snap } from '../../src/ui/hw/knobMath';

describe('knobMath', () => {
  it('min maps to -135deg', () => expect(angleFor(0, 0, 10)).toBe(-135));
  it('max maps to 135deg', () => expect(angleFor(10, 0, 10)).toBe(135));
  it('middle maps to 0', () => expect(angleFor(5, 0, 10)).toBe(0));
  it('dragging up 200px spans the full range and clamps', () => expect(valueFromDrag(5, -200, [0, 10])).toBe(10));
  it('dragging down lowers the value', () => expect(valueFromDrag(5, 100, [0, 10])).toBe(0));
  it('small drags move proportionally', () => expect(valueFromDrag(0, -20, [0, 10])).toBeCloseTo(1));
  it('snaps to detents', () => {
    expect(snap(3.4, 0, 10, 11)).toBe(3);
    expect(snap(0.74, 0, 1, 5)).toBe(0.75);
    expect(snap(3.4, 0, 10, undefined)).toBe(3.4);
  });
});
