import { describe, it, expect } from 'vitest';
import { SAMPLE_ROOTS, nearestSample, layerFor, fallbackLayer, sampleFile, releaseFile } from '../../src/audio/layers';

describe('layers', () => {
  it('has the 30 Salamander roots A0..C8 every minor third', () => {
    expect(SAMPLE_ROOTS).toHaveLength(30);
    expect(SAMPLE_ROOTS[0]).toBe(21);
    expect(SAMPLE_ROOTS[29]).toBe(108);
  });
  it('nearest sample', () => {
    expect(nearestSample(61)).toBe(60);
    expect(nearestSample(62)).toBe(63);
    expect(nearestSample(10)).toBe(21);
  });
  it('velocity → layer', () => {
    expect(layerFor(0.1)).toBe(4);
    expect(layerFor(0.5)).toBe(8);
    expect(layerFor(0.7)).toBe(12);
    expect(layerFor(0.9)).toBe(16);
  });
  it('falls back to the nearest loaded layer', () => {
    expect(fallbackLayer(16, new Set([8]))).toBe(8);
    expect(fallbackLayer(8, new Set([4, 12]))).toBe(4);
    expect(fallbackLayer(8, new Set())).toBeNull();
  });
  it('file names escape sharps', () => {
    expect(sampleFile(63, 8)).toBe('Ds4v8.mp3');
    expect(sampleFile(21, 16)).toBe('A0v16.mp3');
    expect(releaseFile(21)).toBe('rel/rel1.mp3');
  });
});
