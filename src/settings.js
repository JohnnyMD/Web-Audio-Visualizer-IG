/**
 * @fileoverview The runtime parameters the user can tune from the control
 * panel.
 */

import { DoubleSide } from 'three';

/**
 * The runtime parameters the user can tune from the control panel.
 *
 * @typedef {Object} Settings
 * @property {number} smoothing The analyser's `smoothingTimeConstant`, from 0
 *     (no averaging over time) to 1.
 * @property {number} peakThreshold A bin's peak takes the new FFT value when
 *     `peak < fft + peakThreshold`. See `updatePeaks()`.
 * @property {number} peakDecay The factor a peak is multiplied by per 1/172 s
 *     step when it isn't replaced. 1 never lowers it.
 * @property {number} volume The playback volume, from 0 to 1.
 * @property {number|string} waveColor The wave line color.
 * @property {number} bounceSpeed Scales the audio level into the pole sphere
 *     texture offset and the light bounce.
 * @property {string} northLightColor The color of the light in the north
 *     pole sphere.
 * @property {string} southLightColor The color of the light in the south
 *     pole sphere.
 * @property {number} northLightIntensity The intensity of the north light,
 *     in three.js r107 units (see `SPIRAL_SPHERES.legacyIntensityScale`).
 * @property {number} southLightIntensity The intensity of the south light,
 *     in three.js r107 units.
 * @property {number} spiralSide The side of the pole spheres that is drawn:
 *     `THREE.FrontSide`, `THREE.BackSide` or `THREE.DoubleSide`.
 * @property {number} barScaleX The offset added to each bar's base scale
 *     along x (the "cubeScale_l" control).
 * @property {number} barScaleY The offset added to each bar's base scale
 *     along y (the "cubeScale_L" control).
 * @property {number} barScaleZ The offset added to each bar's base scale
 *     along z, its height (the "cubeScale_h" control).
 */

/**
 * Creates the settings object with its startup values.
 *
 * This object is the single source of truth: the control panel edits it in
 * place, the presets in `gui/presets.js` use its keys, and the rest of the
 * app either reads it every frame or gets it pushed through
 * `applySettings()`. The values match the "Default" preset, which is applied
 * at startup.
 *
 * @return {!Settings} A new settings object.
 */
export function createSettings() {
  return {
    // Audio
    smoothing: 0,
    peakThreshold: -55.5,
    peakDecay: 1,
    volume: 1,

    // Colors and light
    waveColor: 0xfc0000,
    bounceSpeed: 0.23,
    northLightColor: '#FC0000',
    southLightColor: '#FC0000',
    northLightIntensity: 30,
    southLightIntensity: 30,
    spiralSide: DoubleSide,

    // Bars: offsets added to each bar's base scale, per axis
    barScaleX: -0.7,
    barScaleY: -0.7,
    barScaleZ: -1.19,
  };
}
