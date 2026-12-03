/**
 * @fileoverview The music player.
 */

import WaveSurfer from 'wavesurfer.js';
import { AUDIO_DIR, WAVESURFER } from '../config.js';
import { Playlist } from './playlist.js';
import { loadDefaultTracks, readDroppedTracks } from './track-loader.js';

/** @typedef {import('./player-view.js').PlayerView} PlayerView */
/** @typedef {import('./track-loader.js').Track} Track */

/**
 * The music player: connects the playlist state, the wavesurfer.js playback
 * engine and the player view.
 */
export class Player {
  /** @type {!AudioContext} */
  #audioContext;

  /**
   * @param {!Object} deps The player's dependencies.
   * @param {!AudioContext} deps.audioContext The context to play through. It
   *     is resumed on the first click or key press.
   * @param {!PlayerView} deps.view The player UI.
   */
  constructor({ audioContext, view }) {
    this.#audioContext = audioContext;
    /** @const {!PlayerView} */
    this.view = view;
    /** @const {!Playlist} */
    this.playlist = new Playlist();
    /**
     * Whether to start playing as soon as a track is added: initially, and
     * after the playlist empties.
     * @type {boolean}
     */
    this.autoStart = true;
    /**
     * The interval that refreshes the playback time once a second.
     * @type {number}
     */
    this.timer = 0;

    /**
     * The playback engine, which also draws the waveform.
     * @const {!WaveSurfer}
     */
    this.wavesurfer = WaveSurfer.create({ ...WAVESURFER, audioContext, container: view.wave });
    this.#bindWavesurferEvents();

    // Browsers create an AudioContext "suspended" until the user interacts with
    // the page, so the auto-started first track would stay silent: resume it on
    // the first click or key press.
    const resumeAudio = () => this.#resumeAudio();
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
      readDroppedTracks(
        dataTransfer,
        (track) => this.add(track),
        (file) => this.#reportUnplayable(file),
      ),
    );
  }

  /** The names of dropped files that can't be played, not reported yet. */
  #unplayable = [];

  /**
   * Collects a dropped audio file the browser can't play, and reports the
   * files of one drop together in a notice.
   *
   * @param {!File} file The file.
   */
  #reportUnplayable(file) {
    console.warn(`Skipped "${file.name}": this browser can't play it.`);
    if (this.#unplayable.push(file.name) > 1) return;
    // Files of one drop arrive one by one, folders asynchronously.
    setTimeout(() => {
      const names = this.#unplayable.splice(0);
      const list =
        names.length > 3
          ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`
          : names.join(', ');
      this.view.showNotice(
        `This browser can't play ${names.length === 1 ? 'this file' : `these ${names.length} files`}: ${list}`,
      );
    }, 300);
  }

  /**
   * Gets the analyser that wavesurfer.js plays through.
   *
   * @return {!AnalyserNode} The analyser of the WebAudio backend.
   */
  get analyserNode() {
    return this.wavesurfer.backend.analyser;
  }

  /**
   * Subscribes to a wavesurfer.js event, such as `audioprocess`, `ready` or
   * `finish`.
   *
   * @param {string} eventName The name of the event.
   * @param {function(...*): void} handler Called on each event.
   */
  on(eventName, handler) {
    this.wavesurfer.on(eventName, handler);
  }

  /**
   * Pauses the current track, or plays it if it is paused. Does nothing
   * until a track is loaded.
   */
  togglePlayback() {
    if (!this.wavesurfer.isReady) return;
    this.#resumeAudio();
    this.wavesurfer.playPause();
  }

  /**
   * Moves the playback position, within the bounds of the current track.
   * Does nothing until a track is loaded.
   *
   * @param {number} seconds How far to move: forward if positive, back if
   *     negative.
   */
  seekBy(seconds) {
    if (!this.wavesurfer.isReady) return;
    this.wavesurfer.skip(seconds);
  }

  /**
   * Downloads the default playlist from `AUDIO_DIR` and adds its tracks in
   * order.
   *
   * @param {!Array<string>} fileNames The MP3 file names, in playlist order.
   */
  loadDefaultPlaylist(fileNames) {
    loadDefaultTracks(AUDIO_DIR, fileNames, (track) => this.add(track));
  }

  /**
   * Adds a track to the playlist, and plays it if `autoStart` is set.
   *
   * @param {!Track} track The track to add.
   */
  add(track) {
    const index = this.playlist.add(track);
    this.view.appendTrack(track, index);

    if (this.autoStart) {
      this.autoStart = false;
      this.view.setEnabled(true);
      this.play(0);
    }
  }

  /**
   * Loads the track at `index`, which starts playing once it is decoded
   * (the `ready` event). Stops playback if there is no track at `index`.
   *
   * @param {number} index The index of the track.
   */
  play(index) {
    const track = this.playlist.select(index);
    if (track) {
      this.wavesurfer.loadBlob(track.file);
    } else {
      this.wavesurfer.stop();
    }
  }

  /**
   * Removes the track at `index`.
   *
   * Removing the current track plays the one that takes its place. Removing
   * the last one empties the player, and the next added track plays at once.
   *
   * @param {number} index The index of the track to remove.
   */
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

  /** Resumes the audio context if the browser started it suspended. */
  #resumeAudio() {
    if (this.#audioContext.state === 'suspended') this.#audioContext.resume();
  }

  /**
   * Plays each track once it is decoded, keeps the view in sync, and picks
   * the next track when one ends.
   */
  #bindWavesurferEvents() {
    const { wavesurfer, playlist, view } = this;

    wavesurfer.on('error', (error) => {
      console.warn(error);
      const track = playlist.currentTrack;
      view.showNotice(`Could not play ${track ? `"${track.title}"` : 'this track'}.`);
    });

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
}
