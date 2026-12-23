import { describe, expect, it } from 'vitest';
import { zoomedDistance } from './zoom-curve.js';

describe('zoomedDistance', () => {
  it('keeps the distance when the factor is 1', () => {
    expect(zoomedDistance(250, 1, 100)).toBe(250);
  });

  it('matches plain scaling when there is no offset', () => {
    expect(zoomedDistance(200, 0.9, 0)).toBeCloseTo(180);
  });

  it('still moves the camera a usable amount near the target', () => {
    const step = 1 - zoomedDistance(1, 0.97, 100);
    expect(step).toBeGreaterThan(2.5);
  });

  it('undoes a step in with the inverse step out', () => {
    const inward = zoomedDistance(40, 0.97, 100);
    expect(zoomedDistance(inward, 1 / 0.97, 100)).toBeCloseTo(40);
  });

  it('can overshoot past the target, for the caller to clamp', () => {
    expect(zoomedDistance(1, 0.5, 100)).toBeLessThan(0);
  });
});
