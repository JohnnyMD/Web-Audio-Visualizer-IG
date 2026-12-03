/**
 * Updates the smoothed frequency envelope in place.
 *
 * A bin takes the new FFT value when it rises above `peak - threshold`
 * (a negative threshold therefore needs a clear jump); otherwise the peak
 * decays by `decay` (1 = never decays).
 */
/**
 * The decay factor for `seconds` of audio, from a factor `decay` per step at
 * `stepsPerSecond`. Keeps the bars falling at the same speed whatever the
 * update rate.
 */
export function decayOver(decay, seconds, stepsPerSecond) {
  return decay ** (seconds * stepsPerSecond);
}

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
