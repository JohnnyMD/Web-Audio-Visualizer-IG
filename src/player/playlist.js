/**
 * @fileoverview The playlist state and its navigation rules.
 */

/** @typedef {import('./track-loader.js').Track} Track */

/**
 * What happens when a track ends.
 *
 * @enum {number}
 */
export const RepeatMode = Object.freeze({
  /** Stop at the end of the playlist. */
  OFF: 0,
  /** Start again from the first track. */
  ALL: 1,
  /** Repeat the current track. */
  ONE: 2,
});

/**
 * The playlist state and navigation rules, independent of the DOM and of the
 * audio backend.
 *
 * Methods that pick a track return its index, or null when there is nothing
 * to play. The caller then plays it with `select()`.
 */
export class Playlist {
  /**
   * @param {!Object=} options The playlist options.
   * @param {(function(): number)=} options.random The random source for
   *     shuffle, returning values in `[0, 1)`. Defaults to `Math.random`.
   */
  constructor({ random = Math.random } = {}) {
    /** @private @const {function(): number} */
    this.random = random;
    /**
     * The tracks, in playlist order.
     * @type {!Array<!Track>}
     */
    this.tracks = [];
    /**
     * The index of the current track.
     * @type {number}
     */
    this.current = 0;
    /**
     * Whether "next" and the end of a track pick a random track.
     * @type {boolean}
     */
    this.shuffle = false;
    /**
     * What happens when a track ends.
     * @type {number}
     */
    this.repeat = RepeatMode.OFF;
    /**
     * The indices in the order they were played, used by "previous" in
     * shuffle mode.
     * @type {!Array<number>}
     */
    this.history = [];
  }

  /**
   * Gets the number of tracks.
   *
   * @return {number} The number of tracks.
   */
  get length() {
    return this.tracks.length;
  }

  /**
   * Gets the current track.
   *
   * @return {!Track|undefined} The current track, or undefined if the
   *     playlist is empty.
   */
  get currentTrack() {
    return this.tracks[this.current];
  }

  /**
   * Adds a track at the end of the playlist.
   *
   * @param {!Track} track The track to add.
   * @return {number} The index of the added track.
   */
  add(track) {
    this.tracks.push(track);
    return this.tracks.length - 1;
  }

  /**
   * Removes every track. The shuffle and repeat modes stay as they are.
   */
  clear() {
    this.tracks = [];
    this.current = 0;
    this.history = [];
  }

  /**
   * Makes the track at `index` the current one and records it in the
   * history.
   *
   * @param {number} index The index of the track.
   * @return {!Track|undefined} The track, or undefined if there is no track
   *     at `index`.
   */
  select(index) {
    const track = this.tracks[index];
    if (track) {
      this.current = index;
      this.history.push(index);
    }
    return track;
  }

  /**
   * Picks the track for the Next button: the following one, wrapping around,
   * or a random other one in shuffle mode.
   *
   * @return {?number} The index of the track to play, or null if the
   *     playlist is empty.
   */
  next() {
    if (!this.shuffle) {
      this.current = this.current + 1 > this.length - 1 ? 0 : this.current + 1;
    } else if (this.length > 1) {
      this.current = this.#randomOtherIndex();
    }
    return this.currentTrack ? this.current : null;
  }

  /**
   * Picks the track for the Previous button: the one before, wrapping
   * around, or the previously played one in shuffle mode.
   *
   * @return {number} The index of the track to play. It is 0 when the
   *     shuffle history runs out.
   */
  previous() {
    if (!this.shuffle) {
      this.current = this.current === 0 ? this.length - 1 : this.current - 1;
    } else {
      this.history.pop(); // the current track
      this.current = this.history.pop();
    }
    if (this.current === undefined || this.current < 0) {
      this.current = 0;
    }
    return this.current;
  }

  /**
   * Picks the track to play when the current one ends, following the repeat
   * and shuffle modes.
   *
   * @return {?number} The index of the track to play, or null to stop.
   */
  nextOnFinish() {
    if (this.repeat === RepeatMode.ONE) {
      return this.currentTrack ? this.current : null;
    }

    if (this.shuffle) {
      if (this.length <= 1) return null;
      this.current = this.#randomOtherIndex();
      return this.current;
    }

    const isLast = this.current >= this.length - 1;
    if (this.repeat === RepeatMode.OFF) {
      if (isLast) return null;
      this.current += 1;
    } else {
      this.current = isLast ? 0 : this.current + 1;
    }
    return this.current;
  }

  /**
   * Removes the track at `index`.
   *
   * The current index keeps pointing at the same track. If the current track
   * is removed, the one that takes its place becomes current, or the first
   * one if it was the last.
   *
   * @param {number} index The index of the track to remove.
   * @return {?{removed: !Track, wasCurrent: boolean}} The removed track and
   *     whether it was the current one, or null if there is no track at
   *     `index`.
   */
  remove(index) {
    const removed = this.tracks[index];
    if (!removed) return null;

    const wasCurrent = index === this.current;
    this.tracks.splice(index, 1);
    if (index < this.current) {
      // Keep pointing at the same track.
      this.current -= 1;
    } else if (wasCurrent && this.current >= this.length) {
      this.current = 0;
    }
    // Drop the removed track from the history and shift the indices after it.
    this.history = this.history.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i));
    return { removed, wasCurrent };
  }

  /**
   * Turns shuffle mode on or off.
   *
   * @return {boolean} Whether shuffle mode is now on.
   */
  toggleShuffle() {
    this.shuffle = !this.shuffle;
    return this.shuffle;
  }

  /**
   * Switches to the next repeat mode: `OFF` → `ALL` → `ONE` → `OFF`.
   *
   * @return {number} The new `RepeatMode`.
   */
  cycleRepeat() {
    this.repeat = (this.repeat + 1) % 3;
    return this.repeat;
  }

  /**
   * Picks a random index other than the current one. Needs at least two
   * tracks.
   *
   * @return {number} The random index.
   */
  #randomOtherIndex() {
    let index = this.current;
    while (index === this.current) {
      index = Math.floor(this.random() * this.length);
    }
    return index;
  }
}
