import { describe, expect, it } from 'vitest';
import { pickOne, randomHexColor, randomRange } from './random.js';

describe('randomRange', () => {
  it('maps [0, 1) onto [min, max)', () => {
    expect(randomRange(10, 20, () => 0)).toBe(10);
    expect(randomRange(10, 20, () => 0.5)).toBe(15);
  });
});

describe('pickOne', () => {
  it('picks the first value below 0.5 and the second otherwise', () => {
    expect(pickOne('a', 'b', () => 0.49)).toBe('a');
    expect(pickOne('a', 'b', () => 0.5)).toBe('b');
  });
});

describe('randomHexColor', () => {
  it('always returns a 6-digit hex color', () => {
    expect(randomHexColor(() => 0)).toBe('#000000');
    expect(randomHexColor(() => 0.9999999999)).toBe('#ffffff');
    expect(randomHexColor(() => 1 / 0x1000000)).toBe('#000001');
    for (let i = 0; i < 1000; i++) {
      expect(randomHexColor()).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});
