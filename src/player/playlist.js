export const RepeatMode = Object.freeze({
  /** Stop at the end of the playlist. */
  OFF: 0,
  /** Start again from the first track. */
  ALL: 1,
  /** Repeat the current track. */
  ONE: 2,
});

/**
 * Playlist state and navigation rules, independent of the DOM and of the
 * audio backend. Methods that pick a track return its index (or null when
 * there is nothing to play); the caller then plays it with `select()`.
 */
export class Playlist {
  /** @param {{ random?: () => number }} [options] injectable RNG for shuffle */
  constructor({ random = Math.random } = {}) {
    this.random = random;
    this.tracks = [];
    this.current = 0;
    this.shuffle = false;
    this.repeat = RepeatMode.OFF;
    /** Indices in the order they were played, used by "previous" in shuffle mode. */
    this.history = [];
  }

  get length() {
    return this.tracks.length;
  }

  get currentTrack() {
    return this.tracks[this.current];
  }

  /** @returns {number} index of the added track */
  add(track) {
    this.tracks.push(track);
    return this.tracks.length - 1;
  }

  /**
   * Makes `index` the current track and records it in the history.
   * @returns the track, or undefined if there is no track at `index`
   */
  select(index) {
    const track = this.tracks[index];
    if (track) {
      this.current = index;
      this.history.push(index);
    }
    return track;
  }

  /** Next track for the "next" button: the following one (wrapping), or a random one in shuffle mode. */
  next() {
    if (!this.shuffle) {
      this.current = this.current + 1 > this.length - 1 ? 0 : this.current + 1;
    } else if (this.length > 1) {
      this.current = this.#randomOtherIndex();
    }
    return this.currentTrack ? this.current : null;
  }

  /** Previous track: the one before (wrapping), or the previously played one in shuffle mode. */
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

  /** Track to play when the current one ends, or null to stop. */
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
   * @returns {{ removed: object, wasCurrent: boolean } | null}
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

  toggleShuffle() {
    this.shuffle = !this.shuffle;
    return this.shuffle;
  }

  /** Cycles OFF → ALL → ONE → OFF. */
  cycleRepeat() {
    this.repeat = (this.repeat + 1) % 3;
    return this.repeat;
  }

  #randomOtherIndex() {
    let index = this.current;
    while (index === this.current) {
      index = Math.floor(this.random() * this.length);
    }
    return index;
  }
}
