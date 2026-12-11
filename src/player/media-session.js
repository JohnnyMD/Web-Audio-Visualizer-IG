/**
 * @fileoverview Connects the player to the system's media controls (media
 * keys, headphone buttons, the lock screen and the OS media widgets) through
 * the Media Session API, so they work while the page is in the background.
 */

/** @typedef {import('./track-loader.js').Track} Track */

/**
 * The length of the silent loop, in seconds. Chrome ignores media shorter
 * than 5 seconds for the media controls.
 */
const SILENCE_SECONDS = 10;
/** The sample rate of the silent loop: low, to keep it small (80 kB). */
const SILENCE_SAMPLE_RATE = 8000;
/** How far the seek backward and forward actions move by default. */
const DEFAULT_SEEK_OFFSET = 10;

/**
 * Builds a WAV file of silence: mono, 8-bit PCM, where 128 is the zero
 * level.
 *
 * @param {number} seconds The length.
 * @param {number} sampleRate The samples per second.
 * @return {!Uint8Array} The bytes of the file.
 */
export function silentWav(seconds, sampleRate) {
  const samples = Math.round(seconds * sampleRate);
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const ascii = (offset, text) =>
    [...text].forEach((c, i) => (bytes[offset + i] = c.charCodeAt(0)));
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true); // size of the fmt chunk
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true); // bytes per second
  view.setUint16(32, 1, true); // bytes per frame
  view.setUint16(34, 8, true); // bits per sample
  ascii(36, 'data');
  view.setUint32(40, samples, true);
  bytes.fill(128, 44);
  return bytes;
}

/**
 * Builds the position state the Media Session API accepts: a finite
 * duration and a position within it.
 *
 * @param {number} position The playback position, in seconds.
 * @param {number} duration The length of the track, in seconds.
 * @return {?MediaPositionState} The state, or null if the duration isn't
 *     known yet.
 */
export function positionState(position, duration) {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  const clamped = Math.min(Math.max(Number.isFinite(position) ? position : 0, 0), duration);
  return { duration, position: clamped, playbackRate: 1 };
}

/**
 * Reports the player to the system's media controls and runs their actions.
 *
 * Browsers only route media keys to a page that plays an `<audio>` or
 * `<video>` element, and the player plays through the Web Audio API. A
 * silent, looping `<audio>` element plays alongside the music to keep the
 * page in charge of the media keys.
 *
 * Does nothing where the browser has no Media Session API.
 */
export class MediaSession {
  /** @type {?MediaSession} */
  #session = typeof navigator !== 'undefined' ? (navigator.mediaSession ?? null) : null;
  /** @type {?HTMLAudioElement} */
  #silence = null;

  /**
   * @param {!Object} actions What the media controls do.
   * @param {function(): void} actions.play Resumes playback.
   * @param {function(): void} actions.pause Pauses playback.
   * @param {function(): void} actions.stop Stops playback.
   * @param {function(): void} actions.previous Plays the previous track.
   * @param {function(): void} actions.next Plays the next track.
   * @param {function(number): void} actions.seekTo Jumps to a position, in
   *     seconds.
   * @param {function(number): void} actions.seekBy Moves the position by
   *     some seconds, back if negative.
   */
  constructor(actions) {
    if (!this.#session) return;

    const blob = new Blob([silentWav(SILENCE_SECONDS, SILENCE_SAMPLE_RATE)], {
      type: 'audio/wav',
    });
    this.#silence = new Audio(URL.createObjectURL(blob));
    this.#silence.loop = true;

    const handlers = {
      play: actions.play,
      pause: actions.pause,
      stop: actions.stop,
      previoustrack: actions.previous,
      nexttrack: actions.next,
      seekto: (details) => actions.seekTo(details.seekTime),
      seekbackward: (details) => actions.seekBy(-(details.seekOffset ?? DEFAULT_SEEK_OFFSET)),
      seekforward: (details) => actions.seekBy(details.seekOffset ?? DEFAULT_SEEK_OFFSET),
    };
    for (const [action, handler] of Object.entries(handlers)) {
      try {
        this.#session.setActionHandler(action, handler);
      } catch {
        // This browser doesn't know the action.
      }
    }
  }

  /**
   * Shows a track in the media controls.
   *
   * @param {!Track} track The track.
   */
  setTrack(track) {
    if (!this.#session) return;
    this.#session.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: track.album,
      artwork: [{ src: new URL(track.picture, document.baseURI).href }],
    });
  }

  /**
   * Shows whether the music plays, and keeps the silent loop in step.
   *
   * @param {boolean} playing Whether the music plays.
   */
  setPlaying(playing) {
    if (!this.#session) return;
    this.#session.playbackState = playing ? 'playing' : 'paused';
    if (playing) {
      // Refused until the user interacts with the page; played again then.
      this.#silence.play().catch(() => {});
    } else {
      this.#silence.pause();
    }
  }

  /**
   * Shows the playback position, which the controls advance on their own
   * while playing.
   *
   * @param {number} position The position, in seconds.
   * @param {number} duration The length of the track, in seconds.
   */
  setPosition(position, duration) {
    const state = positionState(position, duration);
    if (!this.#session || !state) return;
    try {
      this.#session.setPositionState(state);
    } catch {
      // Older browsers have no position state.
    }
  }

  /** Clears the media controls, when the playlist empties. */
  clear() {
    if (!this.#session) return;
    this.#session.metadata = null;
    this.#session.playbackState = 'none';
    this.#silence.pause();
  }
}
