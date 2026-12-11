/**
 * @fileoverview The music player.
 */

import WaveSurfer from 'wavesurfer.js';
import defaultPicture from '../assets/song-icon.png';
import { AUDIO_DIR, WAVESURFER } from '../config.js';
import { MediaSession } from './media-session.js';
import { Playlist } from './playlist.js';
import { loadDefaultTracks, readDroppedTracks } from './track-loader.js';
import { TrackStore, trackFromRecord } from './track-store.js';

/** @typedef {import('./player-view.js').PlayerView} PlayerView */
/** @typedef {import('./track-loader.js').Track} Track */

/**
 * The music player: connects the playlist state, the wavesurfer.js playback
 * engine and the player view.
 *
 * The playlist holds either the default playlist or the user's own music.
 * The first drop replaces the default playlist, and the dropped tracks are
 * saved so they come back on the next visit instead of the default playlist.
 */
export class Player {
  /** @type {!AudioContext} */
  #audioContext;
  /**
   * The saved tracks, or null where the browser can't save them.
   * @type {?TrackStore}
   */
  #store = null;
  /** Whether the playlist holds the user's music, not the default playlist. */
  #userMode = false;
  /**
   * The file names of the default playlist, to load it again on reset.
   * @type {!Array<string>}
   */
  #defaultFileNames = [];
  /**
   * Stops the downloads of the default playlist.
   * @type {?AbortController}
   */
  #defaultsAbort = null;
  /** Resolves once the saved tracks are restored or the defaults started. */
  #started = Promise.resolve();
  /** Whether the user was told that their music couldn't be saved. */
  #saveWarned = false;
  /**
   * The store key of each saved track, as a promise.
   * @type {!WeakMap<!Track, !Promise<number>>}
   */
  #savedIds = new WeakMap();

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

    /**
     * The system's media controls (media keys, headphone buttons, lock
     * screen), which work while the page is in the background.
     * @const {!MediaSession}
     */
    this.mediaSession = new MediaSession({
      play: () => this.resume(),
      pause: () => this.wavesurfer.pause(),
      stop: () => this.wavesurfer.stop(),
      previous: () => this.previous(),
      next: () => this.next(),
      seekTo: (seconds) => this.seekTo(seconds),
      seekBy: (seconds) => this.seekBy(seconds),
    });
    this.#bindWavesurferEvents();

    // Browsers create an AudioContext "suspended" until the user interacts with
    // the page, so the auto-started first track would stay silent: resume it on
    // the first click or key press.
    const resumeAudio = () => this.#resumeAudio();
    document.addEventListener('pointerdown', resumeAudio);
    document.addEventListener('keydown', resumeAudio);

    view.bindControls({
      onPrevious: () => this.previous(),
      onPlay: () => this.resume(),
      onPause: () => this.wavesurfer.playPause(),
      onStop: () => this.wavesurfer.stop(),
      onNext: () => this.next(),
      onShuffle: () => view.setShuffle(this.playlist.toggleShuffle()),
      onRepeat: () => view.setRepeat(this.playlist.cycleRepeat()),
      onSelect: (index) => this.play(index),
      onRemove: (index) => this.remove(index),
      onReset: () => this.resetToDefaults(),
    });
    view.bindDropZone((dataTransfer) =>
      readDroppedTracks(
        dataTransfer,
        (track) => this.#addDropped(track),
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

  /** Plays the current track if it is paused or stopped. */
  resume() {
    this.#resumeAudio();
    this.wavesurfer.play();
  }

  /**
   * Plays the track before the current one, or the one played before in
   * shuffle mode.
   */
  previous() {
    this.play(this.playlist.previous());
  }

  /** Plays the next track, or a random one in shuffle mode. */
  next() {
    const index = this.playlist.next();
    if (index !== null) this.play(index);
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
   * Jumps to a position in the current track. Does nothing until a track is
   * loaded.
   *
   * @param {number} seconds The position, from the start of the track.
   */
  seekTo(seconds) {
    if (!this.wavesurfer.isReady) return;
    this.wavesurfer.setCurrentTime(Math.min(Math.max(seconds, 0), this.wavesurfer.getDuration()));
  }

  /**
   * Fills the playlist on startup: with the user's saved tracks if there are
   * any, otherwise with the default playlist from `AUDIO_DIR`.
   *
   * @param {!Array<string>} fileNames The file names of the default
   *     playlist, in playlist order.
   * @return {!Promise<void>} Resolves once the saved tracks are restored or
   *     the default playlist has started downloading.
   */
  loadPlaylist(fileNames) {
    this.#defaultFileNames = fileNames;
    this.#started = this.#restore();
    return this.#started;
  }

  /**
   * Replaces the user's music with the default playlist, and forgets the
   * saved tracks.
   */
  async resetToDefaults() {
    if (!this.#userMode) return;
    this.#setUserMode(false);
    this.#clear();
    this.view.showEmpty();
    this.#loadDefaults();
    try {
      // Runs after any save still pending: IndexedDB orders the transactions.
      await this.#store?.clear();
    } catch (error) {
      console.warn('Could not delete the saved tracks:', error);
    }
  }

  /** Restores the saved tracks, or loads the default playlist if none. */
  async #restore() {
    this.#store = await TrackStore.open();
    let records = [];
    try {
      records = (await this.#store?.getAll()) ?? [];
    } catch (error) {
      console.warn('Could not read the saved tracks:', error);
    }
    if (!records.length) {
      this.#loadDefaults();
      return;
    }
    this.#setUserMode(true);
    for (const record of records) {
      const track = trackFromRecord(record, defaultPicture);
      this.#savedIds.set(track, Promise.resolve(record.id));
      this.add(track);
    }
  }

  /** Starts downloading the default playlist, in a way that can be stopped. */
  #loadDefaults() {
    this.#defaultsAbort = new AbortController();
    loadDefaultTracks(
      AUDIO_DIR,
      this.#defaultFileNames,
      (track) => this.add(track),
      this.#defaultsAbort.signal,
    );
  }

  /**
   * Adds a dropped track and saves it. The first one replaces the default
   * playlist.
   *
   * @param {!Track} track The dropped track.
   */
  async #addDropped(track) {
    // Saved tracks being restored come first.
    await this.#started;
    if (!this.#userMode) {
      this.#clear();
      this.#setUserMode(true);
    }
    this.add(track);
    this.#save(track);
  }

  /**
   * Saves a dropped track. Tells the user once if the browser can't keep it.
   *
   * @param {!Track} track The track.
   */
  #save(track) {
    const id = this.#store ? this.#store.add(track) : Promise.reject(new Error('No IndexedDB'));
    this.#savedIds.set(track, id);
    id.catch((error) => {
      console.warn(`Could not save "${track.title}":`, error);
      if (this.#saveWarned) return;
      this.#saveWarned = true;
      this.view.showNotice(
        "Your music couldn't be saved in this browser, so it won't be here on your next visit.",
      );
    });
  }

  /**
   * Empties the playlist and stops the default playlist's downloads. The
   * next added track plays at once.
   */
  #clear() {
    this.#defaultsAbort?.abort();
    this.playlist.clear();
    this.view.renderTrackList([], 0);
    this.wavesurfer.empty();
    clearInterval(this.timer);
    this.mediaSession.clear();
    this.autoStart = true;
  }

  /**
   * Switches between the user's music and the default playlist, and shows
   * the reset button with the user's music.
   *
   * @param {boolean} userMode Whether the playlist holds the user's music.
   */
  #setUserMode(userMode) {
    this.#userMode = userMode;
    this.view.setResetVisible(userMode);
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
   * A saved track is deleted from the store too.
   *
   * @param {number} index The index of the track to remove.
   */
  remove(index) {
    const result = this.playlist.remove(index);
    if (!result) return;

    this.#savedIds
      .get(result.removed)
      ?.then(
        (id) => this.#store?.delete(id),
        () => {}, // Never saved.
      )
      .catch((error) => console.warn('Could not delete the saved track:', error));

    this.view.renderTrackList(this.playlist.tracks, this.playlist.current);

    if (result.wasCurrent) {
      this.play(this.playlist.current);
    }

    if (this.playlist.length === 0) {
      this.wavesurfer.empty();
      clearInterval(this.timer);
      this.mediaSession.clear();
      this.view.showEmpty();
      this.autoStart = true;
    }
  }

  /**
   * Resumes the audio context if the browser started it suspended, and the
   * media controls' silent loop, which waits for the same interaction.
   */
  #resumeAudio() {
    if (this.#audioContext.state === 'suspended') this.#audioContext.resume();
    if (this.wavesurfer?.isPlaying()) this.mediaSession.setPlaying(true);
  }

  /**
   * Ends the track if it has played to the end while the page is hidden.
   *
   * wavesurfer.js notices the end of a track in a `requestAnimationFrame()`
   * loop, which browsers stop in hidden pages: the next track would only
   * start once the page is shown again. This repeats the loop's end check
   * from the one-second timer, so the playlist goes on in the background,
   * where the media keys can control it.
   */
  #finishInBackground() {
    const { wavesurfer } = this;
    if (!document.hidden || !wavesurfer.isPlaying()) return;
    if (wavesurfer.getCurrentTime() < wavesurfer.getDuration()) return;
    // What the WebAudio backend's own loop does at the end (`addOnAudioProcess()`).
    wavesurfer.backend.setState('finished');
    wavesurfer.backend.fireEvent('pause');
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
      this.mediaSession.setTrack(track);
      this.mediaSession.setPosition(0, wavesurfer.getDuration());

      clearInterval(this.timer);
      this.timer = setInterval(() => {
        view.setCurrentTime(wavesurfer.getCurrentTime());
        this.#finishInBackground();
      }, 1000);
    });

    wavesurfer.on('finish', () => {
      const index = playlist.nextOnFinish();
      if (index === null) {
        wavesurfer.stop();
      } else {
        this.play(index);
      }
    });

    wavesurfer.on('seek', () => {
      view.setCurrentTime(wavesurfer.getCurrentTime());
      this.mediaSession.setPosition(wavesurfer.getCurrentTime(), wavesurfer.getDuration());
    });

    // Keep the media controls in step, whatever started or paused the music.
    const reportPlayback = () => {
      this.mediaSession.setPlaying(wavesurfer.isPlaying());
      this.mediaSession.setPosition(wavesurfer.getCurrentTime(), wavesurfer.getDuration());
    };
    wavesurfer.on('play', reportPlayback);
    wavesurfer.on('pause', reportPlayback);
  }
}
