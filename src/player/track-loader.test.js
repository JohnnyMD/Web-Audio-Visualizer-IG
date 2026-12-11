import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  audioFormatOf,
  isAudioFile,
  loadDefaultTracks,
  looksLikeAudio,
  tagsFromFileName,
} from './track-loader.js';

/** A browser that plays every format. */
const playsAll = () => true;

describe('audioFormatOf', () => {
  it.each([
    [{ type: 'audio/mpeg', name: 'song.mp3' }, 'audio/mpeg'],
    [{ type: '', name: 'SONG.MP3' }, 'audio/mpeg'],
    [{ type: 'audio/flac', name: 'song.flac' }, 'audio/flac'],
    [{ type: '', name: 'song.FLAC' }, 'audio/flac'],
    [{ type: 'audio/x-wav', name: 'song.wav' }, 'audio/wav'],
    [{ type: '', name: 'song.m4a' }, 'audio/mp4'],
    [{ type: '', name: 'song.ogg' }, 'audio/ogg'],
    [{ type: '', name: 'song.opus' }, 'audio/ogg; codecs=opus'],
  ])('%o → %s', (file, format) => {
    expect(audioFormatOf(file)).toBe(format);
  });

  it('falls back to the MIME type, including its aliases', () => {
    expect(audioFormatOf({ type: 'audio/mp3', name: 'blob' })).toBe('audio/mpeg');
    expect(audioFormatOf({ type: 'audio/x-flac', name: 'track' })).toBe('audio/flac');
    expect(audioFormatOf({ type: 'audio/wave' })).toBe('audio/wav');
  });

  it.each([
    { type: 'audio/mpegurl', name: 'list.m3u' },
    { type: 'image/png', name: 'cover.png' },
    { type: 'audio/x-ms-wma', name: 'song.wma' },
    { type: '', name: 'notes.txt' },
  ])('rejects %o', (file) => {
    expect(audioFormatOf(file)).toBeNull();
  });
});

describe('isAudioFile', () => {
  it('accepts the formats the browser can play', () => {
    expect(isAudioFile({ type: '', name: 'song.flac' }, playsAll)).toBe(true);
    expect(isAudioFile({ type: 'audio/wav', name: 'song.wav' }, playsAll)).toBe(true);
  });

  it('rejects a supported format the browser can not play', () => {
    const noOgg = (type) => !type.startsWith('audio/ogg');
    expect(isAudioFile({ type: '', name: 'song.ogg' }, noOgg)).toBe(false);
    expect(isAudioFile({ type: '', name: 'song.mp3' }, noOgg)).toBe(true);
  });

  it('rejects files that are not audio', () => {
    expect(isAudioFile({ type: 'image/jpeg', name: 'cover.jpg' }, playsAll)).toBe(false);
  });
});

describe('looksLikeAudio', () => {
  it.each([
    ['song.wma', true],
    ['song.aiff', true],
    ['song.flac', true],
    ['cover.jpg', false],
    ['album.cue', false],
    ['rip.log', false],
  ])('%s → %s', (name, expected) => {
    expect(looksLikeAudio({ type: '', name })).toBe(expected);
  });
});

describe('tagsFromFileName', () => {
  it.each([
    ['Radiohead - Creep.flac', { artist: 'Radiohead', title: 'Creep' }],
    ['01 - Radiohead - Creep.flac', { artist: 'Radiohead', title: 'Creep' }],
    ['1. Creep.wav', { artist: '', title: 'Creep' }],
    ['Creep.wav', { artist: '', title: 'Creep' }],
    ['AC - DC - Thunderstruck.mp3', { artist: 'AC', title: 'DC - Thunderstruck' }],
    ['50 Cent - In Da Club.m4a', { artist: '50 Cent', title: 'In Da Club' }],
    ['1999 - Prince.flac', { artist: '1999', title: 'Prince' }],
    [
      'Me & My Toothbrush - Push the Tempo.mp3',
      { artist: 'Me & My Toothbrush', title: 'Push the Tempo' },
    ],
  ])('%s', (name, tags) => {
    expect(tagsFromFileName(name)).toEqual(tags);
  });
});

describe('loadDefaultTracks', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Serves every file as a few bytes, and records the requested URLs. */
  const stubFetch = () => {
    const fetch = vi.fn(async (url, { signal } = {}) => {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      return new Response(new Uint8Array(4));
    });
    vi.stubGlobal('fetch', fetch);
    return fetch;
  };

  it('reports each track in order', async () => {
    const fetch = stubFetch();
    const titles = [];
    await loadDefaultTracks('/audio/', ['A - One.flac', 'B & C.wav'], (track) =>
      titles.push(track.title),
    );
    expect(titles).toEqual(['One', 'B & C']);
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      '/audio/A%20-%20One.flac',
      '/audio/B%20%26%20C.wav',
    ]);
  });

  it('reports no track after the signal aborts', async () => {
    const fetch = stubFetch();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const controller = new AbortController();
    const titles = [];
    const onTrack = (track) => {
      titles.push(track.title);
      controller.abort();
    };
    await loadDefaultTracks('/audio/', ['One.flac', 'Two.flac'], onTrack, controller.signal);
    expect(titles).toEqual(['One']);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('drops a track whose download was under way when the signal aborted', async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        controller.abort();
        return new Response(new Uint8Array(4));
      }),
    );
    const onTrack = vi.fn();
    await loadDefaultTracks('/audio/', ['One.flac'], onTrack, controller.signal);
    expect(onTrack).not.toHaveBeenCalled();
  });
});
