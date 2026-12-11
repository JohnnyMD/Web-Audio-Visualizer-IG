import { describe, expect, it } from 'vitest';
import { Playlist, RepeatMode } from './playlist.js';

/**
 * Creates a playlist with a scripted random sequence.
 *
 * @param {number} count The number of tracks, titled `a`, `b`, `c`, ...
 * @param {!Array<number>=} randoms The values the random source returns, in
 *     order. It returns 0 once they run out.
 * @return {!Playlist} The playlist.
 */
function playlistOf(count, randoms = []) {
  const sequence = [...randoms];
  const playlist = new Playlist({ random: () => sequence.shift() ?? 0 });
  for (let i = 0; i < count; i++) playlist.add({ title: String.fromCharCode(97 + i) });
  return playlist;
}

describe('Playlist', () => {
  it('select() makes a track current and records it', () => {
    const playlist = playlistOf(3);
    expect(playlist.select(2).title).toBe('c');
    expect(playlist.current).toBe(2);
    expect(playlist.history).toEqual([2]);
    expect(playlist.select(5)).toBeUndefined();
    expect(playlist.current).toBe(2);
  });

  it('clear() removes every track and keeps the modes', () => {
    const playlist = playlistOf(3);
    playlist.select(2);
    playlist.toggleShuffle();
    playlist.cycleRepeat();
    playlist.clear();
    expect(playlist.length).toBe(0);
    expect(playlist.current).toBe(0);
    expect(playlist.history).toEqual([]);
    expect(playlist.currentTrack).toBeUndefined();
    expect(playlist.shuffle).toBe(true);
    expect(playlist.repeat).toBe(RepeatMode.ALL);
  });

  describe('next()', () => {
    it('advances and wraps around', () => {
      const playlist = playlistOf(3);
      expect(playlist.next()).toBe(1);
      expect(playlist.next()).toBe(2);
      expect(playlist.next()).toBe(0);
    });

    it('picks a different random track in shuffle mode', () => {
      const playlist = playlistOf(3, [0.1, 0.1, 0.9]); // index 0, 0 (same, retried), 2
      playlist.toggleShuffle();
      expect(playlist.next()).toBe(2);
    });

    it('returns null on an empty playlist', () => {
      expect(playlistOf(0).next()).toBeNull();
    });
  });

  describe('previous()', () => {
    it('goes back and wraps to the last track', () => {
      const playlist = playlistOf(3);
      expect(playlist.previous()).toBe(2);
      expect(playlist.previous()).toBe(1);
    });

    it('returns to the previously played track in shuffle mode', () => {
      const playlist = playlistOf(4);
      playlist.select(0);
      playlist.select(3);
      playlist.select(1);
      playlist.toggleShuffle();
      expect(playlist.previous()).toBe(3);
      expect(playlist.history).toEqual([0]);
    });

    it('falls back to the first track when the shuffle history is empty', () => {
      const playlist = playlistOf(3);
      playlist.toggleShuffle();
      expect(playlist.previous()).toBe(0);
    });
  });

  describe('nextOnFinish()', () => {
    it('stops after the last track when repeat is off', () => {
      const playlist = playlistOf(2);
      expect(playlist.nextOnFinish()).toBe(1);
      expect(playlist.nextOnFinish()).toBeNull();
    });

    it('starts over when repeating all', () => {
      const playlist = playlistOf(2);
      playlist.repeat = RepeatMode.ALL;
      playlist.current = 1;
      expect(playlist.nextOnFinish()).toBe(0);
    });

    it('repeats the current track when repeating one, also in shuffle mode', () => {
      const playlist = playlistOf(3);
      playlist.repeat = RepeatMode.ONE;
      playlist.current = 1;
      expect(playlist.nextOnFinish()).toBe(1);
      playlist.toggleShuffle();
      expect(playlist.nextOnFinish()).toBe(1);
    });

    it('keeps playing random tracks in shuffle mode', () => {
      const playlist = playlistOf(3, [0.5]);
      playlist.toggleShuffle();
      expect(playlist.nextOnFinish()).toBe(1);
    });

    it('stops in shuffle mode with a single track', () => {
      const playlist = playlistOf(1);
      playlist.toggleShuffle();
      expect(playlist.nextOnFinish()).toBeNull();
    });
  });

  describe('remove()', () => {
    it('keeps the index of the current track when it is removed', () => {
      const playlist = playlistOf(3);
      playlist.current = 1;
      expect(playlist.remove(1)).toEqual({ removed: { title: 'b' }, wasCurrent: true });
      expect(playlist.current).toBe(1);
      expect(playlist.currentTrack.title).toBe('c');
    });

    it('wraps to the first track when the removed current track was the last', () => {
      const playlist = playlistOf(3);
      playlist.current = 2;
      playlist.remove(2);
      expect(playlist.current).toBe(0);
    });

    it('keeps the same current track when an earlier track is removed', () => {
      const playlist = playlistOf(4);
      playlist.current = 2;
      expect(playlist.remove(0).wasCurrent).toBe(false);
      expect(playlist.current).toBe(1);
      expect(playlist.currentTrack.title).toBe('c');
    });

    it('does not move the current track when a later track is removed', () => {
      const playlist = playlistOf(4);
      playlist.current = 1;
      playlist.remove(3);
      expect(playlist.currentTrack.title).toBe('b');
    });

    it('drops the removed track from the history and shifts the rest', () => {
      const playlist = playlistOf(4);
      [3, 1, 2, 0].forEach((i) => playlist.select(i));
      playlist.remove(1);
      expect(playlist.history).toEqual([2, 1, 0]);
    });

    it('returns null for an unknown index', () => {
      expect(playlistOf(1).remove(4)).toBeNull();
    });
  });

  it('cycles the repeat mode OFF → ALL → ONE → OFF', () => {
    const playlist = playlistOf(1);
    expect([playlist.cycleRepeat(), playlist.cycleRepeat(), playlist.cycleRepeat()]).toEqual([
      RepeatMode.ALL,
      RepeatMode.ONE,
      RepeatMode.OFF,
    ]);
  });
});
