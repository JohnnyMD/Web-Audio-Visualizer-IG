/**
 * @fileoverview The audio analysis the visualizer reads.
 */

import { decayOver, updatePeaks } from './peaks.js';

/**
 * Wraps a Web Audio `AnalyserNode` and owns the arrays the visualizer reads.
 */
export class AudioAnalyser {
  /**
   * @param {!AnalyserNode} node The analyser the audio plays through. Its
   *     `fftSize` is set here.
   * @param {!Object} options The analysis options (see `AUDIO` in
   *     `config.js`).
   * @param {number} options.fftSize The FFT size per channel. It is also the
   *     number of peaks.
   * @param {number} options.peakDecayStepsPerSecond The number of steps per
   *     second that the peak decay factor is defined for.
   */
  constructor(node, { fftSize, peakDecayStepsPerSecond }) {
    /** @const {!AnalyserNode} */
    this.node = node;
    /** @private @const {number} */
    this.peakDecayStepsPerSecond = peakDecayStepsPerSecond;
    // One FFT of `fftSize` per input channel (an AnalyserNode has 2 channels by default).
    node.fftSize = fftSize * node.channelCount;

    /**
     * The frequency-domain data, 0 to 255 per bin.
     * @const {!Uint8Array}
     */
    this.fft = new Uint8Array(node.frequencyBinCount);
    /**
     * The time-domain data, 0 to 255 per sample (128 is silence).
     * @const {!Uint8Array}
     */
    this.tdd = new Uint8Array(node.fftSize);
    /**
     * The peak envelope that follows `fft` over time (see `updatePeaks()`).
     * @const {!Float32Array}
     */
    this.peaks = new Float32Array(fftSize);
  }

  /**
   * Sets the FFT averaging over time.
   *
   * @param {number} value The analyser's `smoothingTimeConstant`, from 0 (no
   *     averaging) to 1.
   */
  set smoothing(value) {
    this.node.smoothingTimeConstant = value;
  }

  /**
   * Reads the latest audio data and updates the peak envelope.
   *
   * @param {number} peakThreshold The margin below a peak above which the
   *     FFT value replaces it (see `updatePeaks()`).
   * @param {number} peakDecay The decay factor per step.
   * @param {number} elapsed The time since the previous update, in seconds.
   */
  update(peakThreshold, peakDecay, elapsed) {
    this.node.getByteFrequencyData(this.fft);
    this.node.getByteTimeDomainData(this.tdd);
    const decay = decayOver(peakDecay, elapsed, this.peakDecayStepsPerSecond);
    updatePeaks(this.peaks, this.fft, peakThreshold, decay);
  }

  /**
   * Tells whether real audio data has been read yet.
   *
   * @return {boolean} Whether `tdd` holds audio data. The arrays start
   *     filled with zeros, which no real signal produces.
   */
  get hasData() {
    return this.tdd[0] > 0;
  }

  /**
   * Computes the average of the time-domain data.
   *
   * @return {number} The mean of `tdd`, about 128 for silence.
   */
  timeDomainAverage() {
    let sum = 0;
    for (let i = 0; i < this.tdd.length; i++) sum += this.tdd[i];
    return sum / this.tdd.length;
  }
}
