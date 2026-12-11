/**
 * @fileoverview The entry point: wires the player, the audio analyser, the
 * visualizer, the control panel and the keyboard shortcuts together.
 */

import 'font-awesome/css/font-awesome.min.css';
import './styles/main.css';
import './styles/player.css';

import { AudioAnalyser } from './audio/analyser.js';
import { AUDIO, DEFAULT_TRACKS } from './config.js';
import { createControlPanel } from './gui/control-panel.js';
import { RESET_VALUES } from './gui/presets.js';
import { bindKeyboardShortcuts } from './input/keyboard.js';
import { Player } from './player/player.js';
import { PlayerView } from './player/player-view.js';
import { createSettings } from './settings.js';
import {
  isFullscreen,
  isFullscreenSupported,
  onFullscreenChange,
  toggleFullscreen,
} from './utils/fullscreen.js';
import { randomHexColor } from './utils/random.js';
import { Visualizer } from './visualizer/visualizer.js';

/** The Web Audio context constructor; older Safari versions prefix it. */
const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;

if (AudioContextClass) {
  start(new AudioContextClass());
} else {
  window.location.replace('alert.html');
}

/**
 * Starts the app.
 *
 * @param {!AudioContext} audioContext The context the player plays through.
 */
function start(audioContext) {
  const settings = createSettings();

  const view = new PlayerView();
  const player = new Player({ audioContext, view });

  const analyser = new AudioAnalyser(player.analyserNode, AUDIO);

  // 'audioprocess' fires once per animation frame while a track plays. The
  // peaks decay by the time since the previous update, capped so that resuming
  // after a pause doesn't drop them at once.
  let lastUpdate = performance.now();
  player.on('audioprocess', () => {
    const now = performance.now();
    const elapsed = Math.min((now - lastUpdate) / 1000, AUDIO.maxPeakDecayInterval);
    lastUpdate = now;
    analyser.update(settings.peakThreshold, settings.peakDecay, elapsed);
  });

  const visualizer = new Visualizer(document.getElementById('animate'), { analyser, settings });
  visualizer.start();

  /**
   * Pushes the settings that aren't read every frame to the analyser, the
   * player and the scene.
   */
  function applySettings() {
    analyser.smoothing = settings.smoothing;
    player.wavesurfer.setVolume(settings.volume);
    visualizer.applySettings(settings);
  }

  /**
   * Changes settings from code (not from the control panel), applies them
   * and refreshes the panel.
   *
   * @param {!Object} values The settings to change, keyed like `Settings`.
   */
  function updateSettings(values) {
    Object.assign(settings, values);
    applySettings();
    gui.updateDisplay();
  }

  /** Gives the wave lines a random color. */
  const randomWaveColor = () => updateSettings({ waveColor: randomHexColor() });

  const gui = createControlPanel(settings, {
    onChange: applySettings,
    actions: {
      /** Applies `RESET_VALUES` and moves the camera back to its start. */
      reset() {
        updateSettings(RESET_VALUES);
        visualizer.resetCamera();
      },
      randomWaveColor,
      toggleZoomOut: () => visualizer.toggleZoomOut(),
    },
  });

  // The whole page goes fullscreen; the canvas follows the window size.
  const canFullscreen = isFullscreenSupported();
  if (canFullscreen) {
    view.buttons.fullscreen.addEventListener('click', () => toggleFullscreen());
    onFullscreenChange(() => view.setFullscreen(isFullscreen()));
  } else {
    view.hideFullscreenButton();
  }

  bindKeyboardShortcuts({
    onEscape: () => {
      gui.close();
      view.hidePlaylist();
    },
    onTogglePlaylist: () => view.togglePlaylist(),
    onRandomWaveColor: randomWaveColor,
    onPlayPause: () => player.togglePlayback(),
    onSeek: (seconds) => player.seekBy(seconds),
    onToggleFullscreen: () => {
      if (canFullscreen) toggleFullscreen();
    },
  });

  player.loadDefaultPlaylist(DEFAULT_TRACKS);
}
