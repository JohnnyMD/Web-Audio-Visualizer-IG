import { describe, expect, it } from 'vitest';
import { isAudioFile } from './track-loader.js';

describe('isAudioFile', () => {
  it.each([
    [{ type: 'audio/mpeg', name: 'song.mp3' }, true],
    [{ type: 'audio/mp3', name: 'song.mp3' }, true],
    [{ type: '', name: 'SONG.MP3' }, true],
    [{ type: 'audio/wav', name: 'song.wav' }, false],
    [{ type: 'audio/mpegurl', name: 'list.m3u' }, false],
    [{ type: 'image/png', name: 'cover.png' }, false],
  ])('%o → %s', (file, expected) => {
    expect(isAudioFile(file)).toBe(expected);
  });
});
