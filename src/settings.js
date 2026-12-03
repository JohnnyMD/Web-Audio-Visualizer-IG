import { DoubleSide } from 'three';

/**
 * Runtime parameters the user can tune from the control panel.
 *
 * This object is the single source of truth: the GUI binds to it directly,
 * presets (gui/presets.js) use the same keys, and the rest of the app either
 * reads it every frame or gets it pushed through `applySettings()`.
 *
 * The defaults match the "Default" preset that is applied at startup.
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
