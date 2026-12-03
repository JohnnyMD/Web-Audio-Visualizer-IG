import { describe, expect, it } from 'vitest';
import { updatePeaks } from './peaks.js';

describe('updatePeaks', () => {
  it('takes the new value when it rises above peak - threshold', () => {
    const peaks = new Float32Array([100]);
    updatePeaks(peaks, new Uint8Array([95]), 10, 0.5);
    expect(peaks[0]).toBe(95);
  });

  it('decays the peak otherwise', () => {
    const peaks = new Float32Array([100]);
    updatePeaks(peaks, new Uint8Array([80]), 10, 0.5);
    expect(peaks[0]).toBe(50);
  });

  it('never decays with a decay of 1', () => {
    const peaks = new Float32Array([100]);
    updatePeaks(peaks, new Uint8Array([0]), 10, 1);
    expect(peaks[0]).toBe(100);
  });

  it('needs a clear jump with a negative threshold', () => {
    const peaks = new Float32Array([100, 100]);
    updatePeaks(peaks, new Uint8Array([150, 160]), -55.5, 1);
    expect(Array.from(peaks)).toEqual([100, 160]);
  });

  it('only touches bins present in both arrays', () => {
    const peaks = new Float32Array([0, 0, 7]);
    updatePeaks(peaks, new Uint8Array([5, 6]), 10, 1);
    expect(Array.from(peaks)).toEqual([5, 6, 7]);
  });
});
