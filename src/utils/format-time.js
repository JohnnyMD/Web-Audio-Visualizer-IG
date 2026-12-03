/**
 * @fileoverview Formatting of playback times.
 */

/**
 * Formats a duration as minutes and seconds.
 *
 * @param {number} seconds The duration in seconds. It is rounded to the
 *     nearest second.
 * @return {string} The duration as `m:ss`, for example `3:07`.
 */
export function formatTime(seconds) {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total - minutes * 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
