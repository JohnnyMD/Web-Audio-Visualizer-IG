/**
 * @fileoverview A clock that can stop and pick up where it stopped.
 */

/**
 * Turns wall-clock time into time that stands still while paused.
 *
 * Until the clock is first paused, `read()` returns the wall-clock time it is
 * given unchanged. After a pause it continues from where it stopped, without
 * a jump.
 */
export class PausableClock {
  /** The wall-clock time the clock stopped at, or null while it runs. */
  #pausedAt = null;
  /** The total time spent paused. */
  #pausedFor = 0;

  /**
   * Reads the clock.
   *
   * @param {number} now The wall-clock time, in any unit that only grows.
   * @param {boolean} paused Whether the clock should stand still.
   * @return {number} The time, in the unit of `now`.
   */
  read(now, paused) {
    if (paused) {
      this.#pausedAt ??= now;
      return this.#pausedAt - this.#pausedFor;
    }
    if (this.#pausedAt !== null) {
      this.#pausedFor += now - this.#pausedAt;
      this.#pausedAt = null;
    }
    return now - this.#pausedFor;
  }
}
