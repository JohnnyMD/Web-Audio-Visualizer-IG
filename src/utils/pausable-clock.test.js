import { describe, expect, it } from 'vitest';
import { PausableClock } from './pausable-clock.js';

describe('PausableClock', () => {
  it('returns the wall-clock time until it is paused', () => {
    const clock = new PausableClock();
    expect(clock.read(100, false)).toBe(100);
    expect(clock.read(250.5, false)).toBe(250.5);
  });

  it('stands still while paused', () => {
    const clock = new PausableClock();
    clock.read(100, false);
    expect(clock.read(110, true)).toBe(110);
    expect(clock.read(150, true)).toBe(110);
  });

  it('continues from where it stopped, without a jump', () => {
    const clock = new PausableClock();
    clock.read(110, true);
    clock.read(150, true);
    expect(clock.read(150, false)).toBe(110);
    expect(clock.read(160, false)).toBe(120);
  });

  it('adds up several pauses', () => {
    const clock = new PausableClock();
    clock.read(0, true);
    clock.read(10, false); // paused for 10
    clock.read(20, true);
    expect(clock.read(50, false)).toBe(10); // paused for 30 more
  });
});
