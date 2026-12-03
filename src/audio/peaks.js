/**
 * @fileoverview The peak envelope that drives the bars.
 */

/**
 * Converts a decay factor per step into the factor for a span of time.
 *
 * Applying the result once per update makes the peaks fall at the same speed
 * whatever the update rate.
 *
 * @param {number} decay The decay factor per step.
 * @param {number} seconds The time since the previous update, in seconds.
 * @param {number} stepsPerSecond The number of steps per second that `decay`
 *     is defined for.
 * @return {number} The decay factor to apply for `seconds`.
 */
export function decayOver(decay, seconds, stepsPerSecond) {
  return decay ** (seconds * stepsPerSecond);
}

/**
 * Updates the peak envelope in place.
 *
 * A bin takes the new FFT value when it rises above `peak - threshold`, so a
 * negative threshold needs a clear jump. Otherwise its peak is multiplied by
 * `decay`. Only the bins present in both arrays are updated.
 *
 * @param {!Float32Array} peaks The envelope, one value per bin.
 * @param {!Uint8Array} fft The current frequency data, 0 to 255 per bin.
 * @param {number} threshold The margin below the peak above which the FFT
 *     value replaces it.
 * @param {number} decay The factor applied to the peaks that aren't
 *     replaced. 1 keeps them.
 */
export function updatePeaks(peaks, fft, threshold, decay) {
  const length = Math.min(peaks.length, fft.length);
  for (let i = 0; i < length; i++) {
    if (peaks[i] < fft[i] + threshold) {
      peaks[i] = fft[i];
    } else {
      peaks[i] *= decay;
    }
  }
}
