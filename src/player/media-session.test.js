import { describe, expect, it } from 'vitest';
import { positionState, silentWav } from './media-session.js';

describe('silentWav', () => {
  const bytes = silentWav(2, 8000);
  const view = new DataView(bytes.buffer);
  const ascii = (offset) => String.fromCharCode(...bytes.slice(offset, offset + 4));

  it('writes a mono 8-bit PCM WAV header', () => {
    expect(bytes.length).toBe(44 + 16000);
    expect([ascii(0), ascii(8), ascii(12), ascii(36)]).toEqual(['RIFF', 'WAVE', 'fmt ', 'data']);
    expect(view.getUint32(4, true)).toBe(36 + 16000);
    expect(view.getUint16(20, true)).toBe(1); // PCM
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(8000);
    expect(view.getUint16(34, true)).toBe(8);
    expect(view.getUint32(40, true)).toBe(16000);
  });

  it('holds only the zero level', () => {
    expect(bytes.slice(44).every((sample) => sample === 128)).toBe(true);
  });
});

describe('positionState', () => {
  it('clamps the position into the track', () => {
    expect(positionState(12.5, 180)).toEqual({ duration: 180, position: 12.5, playbackRate: 1 });
    expect(positionState(-1, 180).position).toBe(0);
    expect(positionState(200, 180).position).toBe(180);
    expect(positionState(NaN, 180).position).toBe(0);
  });

  it('is null while the duration is unknown', () => {
    expect(positionState(0, 0)).toBeNull();
    expect(positionState(0, NaN)).toBeNull();
    expect(positionState(0, Infinity)).toBeNull();
  });
});
