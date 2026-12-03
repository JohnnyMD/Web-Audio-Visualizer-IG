/**
 * dat.GUI preset definitions (the format produced by the GUI's gear button).
 * Keys inside "remembered" match the properties of the settings object.
 */
const SIDE_DOUBLE = 2; // THREE.DoubleSide

const LIGHTS = {
  northLightColor: '#FC0000',
  southLightColor: '#FC0000',
  northLightIntensity: 30,
  southLightIntensity: 30,
  spiralSide: SIDE_DOUBLE,
};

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

/** Values applied by the "SET DEFAULT" button. */
export const RESET_VALUES = BASIC;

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
