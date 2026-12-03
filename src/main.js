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
import { randomHexColor } from './utils/random.js';
import { Visualizer } from './visualizer/visualizer.js';

const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;

if (AudioContextClass) {
  start(new AudioContextClass());
} else {
  window.location.replace('alert.html');
}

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

  /** Pushes the settings that are not read on every frame to their consumers. */
  function applySettings() {
    analyser.smoothing = settings.smoothing;
    player.wavesurfer.setVolume(settings.volume);
    visualizer.applySettings(settings);
  }

  /** Changes settings from code (not from the GUI) and keeps the GUI in sync. */
  function updateSettings(values) {
    Object.assign(settings, values);
    applySettings();
    gui.updateDisplay();
  }

  const randomWaveColor = () => updateSettings({ waveColor: randomHexColor() });

  const gui = createControlPanel(settings, {
    onChange: applySettings,
    actions: {
      reset() {
        updateSettings(RESET_VALUES);
        visualizer.resetCamera();
      },
      randomWaveColor,
      toggleZoomOut: () => visualizer.toggleZoomOut(),
    },
  });

  bindKeyboardShortcuts({
    onEscape: () => {
      gui.close();
      view.hidePlaylist();
    },
    onTogglePlaylist: () => view.togglePlaylist(),
    onRandomWaveColor: randomWaveColor,
  });

  player.loadDefaultPlaylist(DEFAULT_TRACKS);
}
