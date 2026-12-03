/**
 * @fileoverview The dat.GUI control panel.
 */

import { GUI } from 'dat.gui';
import { BackSide, DoubleSide, FrontSide } from 'three';
import { PRESETS } from './presets.js';

/** @typedef {import('../settings.js').Settings} Settings */

/**
 * Builds the control panel, bound to the settings.
 *
 * The panel starts closed, with the "Default" preset applied.
 *
 * @param {!Settings} settings The settings, edited in place by the panel.
 * @param {!Object} options The panel's callbacks.
 * @param {function(): void} options.onChange Called after a change to a
 *     setting that `applySettings()` pushes to the scene and the player
 *     (smoothing, volume, colors, light intensities and side rendering).
 * @param {{reset: function(): void, randomWaveColor: function(): void,
 *     toggleZoomOut: function(): void}} options.actions The actions of the
 *     panel's buttons.
 * @return {!GUI} The control panel.
 */
export function createControlPanel(settings, { onChange, actions }) {
  const gui = new GUI({
    width: 300,
    load: structuredClone(PRESETS),
    preset: 'RockPreset',
    closeOnTop: true,
    closed: false,
  });
  // Must happen before the controllers are added so presets apply to them.
  gui.remember(settings);

  gui.add(actions, 'reset').name('SET DEFAULT');

  const audio = gui.addFolder('Audio');
  audio.open();
  audio.add(settings, 'smoothing', 0, 1, 0.01).name('Smoothness').onChange(onChange);
  audio.add(settings, 'peakThreshold', -255, 255, 0.5).name('PeaksThresholdUpdate');
  audio.add(settings, 'peakDecay', 0.5, 1, 0.001).name('PeaksDecreasingRate');
  audio.add(settings, 'volume', 0, 1, 0.01).name('Change Audio Volume').onChange(onChange);

  const colors = gui.addFolder('Colors and Light');
  colors.open();
  colors.add(actions, 'randomWaveColor').name('Change Wave Lines Colors (Random) [Press 1]');
  colors.addColor(settings, 'waveColor').name('Wave Color').onChange(onChange);
  colors.add(settings, 'bounceSpeed', -2, 2, 0.01).name('Bounce Speed');
  colors.addColor(settings, 'northLightColor').name('North Light Color').onChange(onChange);
  colors.addColor(settings, 'southLightColor').name('South Light Color').onChange(onChange);
  colors
    .add(settings, 'northLightIntensity', 0, 200, 0.5)
    .name('North Light Intensity')
    .onChange(onChange);
  colors
    .add(settings, 'southLightIntensity', 0, 200, 0.5)
    .name('South Light Intensity')
    .onChange(onChange);
  colors
    .add(settings, 'spiralSide', { Front: FrontSide, Back: BackSide, Double: DoubleSide })
    .name('Set Side Rendering (Material)')
    .onChange((value) => {
      // A dat.GUI dropdown writes the option value back as a string ("2"), but
      // three.js compares material.side with ===, so store it as a number.
      settings.spiralSide = Number(value);
      onChange();
    });

  const bars = gui.addFolder('Cubes/Bars');
  bars.add(settings, 'barScaleY', -1, 1, 0.005).name('cubeScale_L');
  bars.add(settings, 'barScaleX', -1, 1, 0.005).name('cubeScale_l');
  bars.add(settings, 'barScaleZ', -3, 3, 0.005).name('cubeScale_h');

  gui.add(actions, 'toggleZoomOut').name('ZOOM-OUT switch ON/OFF');

  // Apply the default preset (fires onChange for every controller).
  gui.preset = 'Default';
  gui.closed = true;

  return gui;
}
