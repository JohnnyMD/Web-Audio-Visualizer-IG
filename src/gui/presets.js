/**
 * @fileoverview The dat.GUI presets, in the format the panel's gear button
 * saves. The keys inside `remembered` match the properties of `Settings`.
 */

/** The value of `THREE.DoubleSide`, as the presets store it. */
const SIDE_DOUBLE = 2;

/** The light and pole sphere values that every preset shares. */
const LIGHTS = {
  northLightColor: '#FC0000',
  southLightColor: '#FC0000',
  northLightIntensity: 30,
  southLightIntensity: 30,
  spiralSide: SIDE_DOUBLE,
};

/**
 * The values of "BasicPreset", also applied by SET DEFAULT: bars at their
 * base size and peaks that decay.
 */
const BASIC = {
  smoothing: 0,
  peakThreshold: 10,
  peakDecay: 0.96,
  volume: 1,
  bounceSpeed: 0.23,
  ...LIGHTS,
  barScaleY: 0,
  barScaleX: 0,
  barScaleZ: 0,
};

/**
 * The values of "RockPreset": smaller bars and peaks that never decay.
 * "Default" adds the red wave color.
 */
const ROCK = {
  smoothing: 0,
  peakThreshold: -55.5,
  peakDecay: 1,
  volume: 1,
  bounceSpeed: 0.23,
  ...LIGHTS,
  barScaleY: -0.7,
  barScaleX: -0.7,
  barScaleZ: -1.19,
};

/** The values the SET DEFAULT button applies. */
export const RESET_VALUES = BASIC;

/** The presets loaded into the control panel (the dat.GUI `load` option). */
export const PRESETS = {
  preset: 'Default',
  closeOnTop: true,
  closed: false,
  remembered: {
    Default: { 0: { ...ROCK, waveColor: 0xfc0000 } },
    BasicPreset: { 0: BASIC },
    RocketPreset: { 0: { ...BASIC, peakThreshold: -230 } },
    Rocket_2_Preset: {
      0: { ...BASIC, peakThreshold: -230, barScaleY: -0.21, barScaleX: -0.405, barScaleZ: -1.005 },
    },
    RockPreset: { 0: ROCK },
  },
  folders: {
    Audio: { preset: 'RockPreset', closed: false, folders: {} },
    'Colors and Light': { preset: 'RockPreset', closed: true, folders: {} },
    'Cubes/Bars': { preset: 'RockPreset', closed: true, folders: {} },
  },
};
