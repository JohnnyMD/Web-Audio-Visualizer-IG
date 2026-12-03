import { updatePeaks } from './peaks.js';

/**
 * Wraps the Web Audio AnalyserNode and owns the arrays the visualizer reads:
 * - `fft`: frequency-domain data (0–255 per bin)
 * - `tdd`: time-domain data (0–255, 128 = silence)
 * - `peaks`: smoothed frequency envelope, see `updatePeaks`
 */
export class AudioAnalyser {
  /**
   * @param {AnalyserNode} node
   * @param {{ fftSize: number }} options fftSize per channel
   */
  constructor(node, { fftSize }) {
    this.node = node;
    // One FFT of `fftSize` per input channel (an AnalyserNode has 2 channels by default).
    node.fftSize = fftSize * node.channelCount;

    this.fft = new Uint8Array(node.frequencyBinCount);
    this.tdd = new Uint8Array(node.fftSize);
    this.peaks = new Float32Array(fftSize);
  }

  /** FFT time averaging, 0 (immediate) to 1. */
  set smoothing(value) {
    this.node.smoothingTimeConstant = value;
  }

  /** Reads the latest audio frame and updates the peaks envelope. */
  update(peakThreshold, peakDecay) {
    this.node.getByteFrequencyData(this.fft);
    this.node.getByteTimeDomainData(this.tdd);
    updatePeaks(this.peaks, this.fft, peakThreshold, peakDecay);
  }

  /** True once real audio data has been read (the arrays start zero-filled). */
  get hasData() {
    return this.tdd[0] > 0;
  }

  timeDomainAverage() {
    let sum = 0;
    for (let i = 0; i < this.tdd.length; i++) sum += this.tdd[i];
    return sum / this.tdd.length;
  }
}
