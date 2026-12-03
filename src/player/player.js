import { AUDIO_DIR, WAVESURFER } from '../config.js';
import { WaveSurfer } from '../vendor/legacy-globals.js';
import { Playlist } from './playlist.js';
import { loadDefaultTracks, readDroppedTracks } from './track-loader.js';

/**
 * The music player: connects the playlist state, the wavesurfer playback
 * engine and the player view.
 */
export class Player {
  /**
   * @param {object} deps
   * @param {AudioContext} deps.audioContext
   * @param {import('./player-view.js').PlayerView} deps.view
   */
  constructor({ audioContext, view }) {
    this.view = view;
    this.playlist = new Playlist();
    /** Start playing as soon as a track is available (initially, and after the playlist empties). */
    this.autoStart = true;
    this.timer = 0;

    this.wavesurfer = Object.create(WaveSurfer);
    this.wavesurfer.init({ ...WAVESURFER, audioContext, container: view.wave });
    this.#bindWavesurferEvents();

    // Browsers create an AudioContext "suspended" until the user interacts with
    // the page, so the auto-started first track would stay silent: resume it on
    // the first click or key press.
    const resumeAudio = () => {
      if (audioContext.state === 'suspended') audioContext.resume();
    };
    document.addEventListener('pointerdown', resumeAudio);
    document.addEventListener('keydown', resumeAudio);

    view.bindControls({
      onPrevious: () => this.play(this.playlist.previous()),
      onPlay: () => {
        resumeAudio();
        this.wavesurfer.play();
      },
      onPause: () => this.wavesurfer.playPause(),
      onStop: () => this.wavesurfer.stop(),
      onNext: () => {
        const index = this.playlist.next();
        if (index !== null) this.play(index);
      },
      onShuffle: () => view.setShuffle(this.playlist.toggleShuffle()),
      onRepeat: () => view.setRepeat(this.playlist.cycleRepeat()),
      onSelect: (index) => this.play(index),
      onRemove: (index) => this.remove(index),
    });
    view.bindDropZone((dataTransfer) =>
      readDroppedTracks(dataTransfer, (track) => this.add(track)),
    );

    window.addEventListener('resize', () => this.#redrawWaveform());
  }

  /** The Web Audio AnalyserNode that wavesurfer plays through. */
  get analyserNode() {
    return this.wavesurfer.backend.analyser;
  }

  /**
   * Subscribes to a wavesurfer event ('audioprocess', 'ready', 'finish', ...).
   * @param {string} eventName
   * @param {Function} handler
   */
  on(eventName, handler) {
    this.wavesurfer.on(eventName, handler);
  }

  loadDefaultPlaylist(fileNames) {
    loadDefaultTracks(AUDIO_DIR, fileNames, (track) => this.add(track));
  }

  add(track) {
    const index = this.playlist.add(track);
    this.view.appendTrack(track, index);

    if (this.autoStart) {
      this.autoStart = false;
      this.view.setEnabled(true);
      this.play(0);
    }
  }

  /** Loads and plays the track at `index`; stops playback if there is none. */
  play(index) {
    const track = this.playlist.select(index);
    if (track) {
      this.wavesurfer.loadBlob(track.file);
    } else {
      this.wavesurfer.stop();
    }
  }

  remove(index) {
    const result = this.playlist.remove(index);
    if (!result) return;

    this.view.renderTrackList(this.playlist.tracks, this.playlist.current);

    if (result.wasCurrent) {
      this.play(this.playlist.current);
    }

    if (this.playlist.length === 0) {
      this.wavesurfer.empty();
      clearInterval(this.timer);
      this.view.showEmpty();
      this.autoStart = true;
    }
  }

  #bindWavesurferEvents() {
    const { wavesurfer, playlist, view } = this;

    wavesurfer.on('error', (error) => console.warn(error));

    wavesurfer.on('ready', () => {
      wavesurfer.play();

      const track = playlist.currentTrack;
      if (!track) return;

      view.showTrack(track, wavesurfer.getDuration());
      view.setActiveTrack(playlist.current);

      clearInterval(this.timer);
      this.timer = setInterval(() => view.setCurrentTime(wavesurfer.getCurrentTime()), 1000);
    });

    wavesurfer.on('finish', () => {
      const index = playlist.nextOnFinish();
      if (index === null) {
        wavesurfer.stop();
      } else {
        this.play(index);
      }
    });

    wavesurfer.on('seek', () => view.setCurrentTime(wavesurfer.getCurrentTime()));
  }

  #redrawWaveform() {
    if (!this.view.isWaveVisible) return;
    const { drawer } = this.wavesurfer;
    drawer.containerWidth = drawer.container.clientWidth;
    this.wavesurfer.drawBuffer();
  }
}
