/**
 * @fileoverview All DOM access of the player UI.
 */

import { formatTime } from '../utils/format-time.js';
import { RepeatMode } from './playlist.js';

/** @typedef {import('./track-loader.js').Track} Track */

/** The text shown in place of the track title while the playlist is empty. */
const EMPTY_MESSAGE = 'There are no tracks loaded in the player.';

/** The tooltip of the repeat button for each `RepeatMode`. */
const REPEAT_TITLES = {
  [RepeatMode.OFF]: 'Repeat Off',
  [RepeatMode.ALL]: 'Repeat All',
  [RepeatMode.ONE]: 'Repeat Current',
};

/**
 * The player UI: the player bar, the waveform strip, the playlist and the
 * drop zone.
 */
export class PlayerView {
  /**
   * @param {!ParentNode=} root The node to look the player elements up in.
   *     Defaults to `document`.
   */
  constructor(root = document) {
    const $ = (selector) => root.querySelector(selector);

    this.container = $('#container');
    /**
     * The container of the waveform, drawn by wavesurfer.js.
     * @const {!HTMLElement}
     */
    this.wave = $('#wave');
    this.list = $('#list');
    this.expandBar = $('#expand-bar');
    this.trackDetails = $('#track-details');
    this.trackDescription = $('#track-desc');
    this.currentTime = $('#current');
    this.totalTime = $('#total');
    this.dropZone = $('#drop-zone');
    this.buttons = {
      previous: $('#previous-button'),
      play: $('#play-button'),
      pause: $('#pause-button'),
      stop: $('#stop-button'),
      next: $('#next-button'),
      shuffle: $('#shuffle-button'),
      repeat: $('#repeat-button'),
    };

    // Clicking the empty area around the visualization closes the playlist.
    this.container.addEventListener('click', (event) => {
      if (event.target === this.container) this.hidePlaylist();
    });
    this.trackDetails.addEventListener('click', () => this.togglePlaylist());
  }

  /**
   * Binds the player buttons and the clicks on the playlist.
   *
   * @param {!Object} handlers The actions of the controls.
   * @param {function(): void} handlers.onPrevious Called by the Previous
   *     button.
   * @param {function(): void} handlers.onPlay Called by the Play button.
   * @param {function(): void} handlers.onPause Called by the Pause button.
   * @param {function(): void} handlers.onStop Called by the Stop button.
   * @param {function(): void} handlers.onNext Called by the Next button.
   * @param {function(): void} handlers.onShuffle Called by the Shuffle
   *     button.
   * @param {function(): void} handlers.onRepeat Called by the Repeat button.
   * @param {function(number): void} handlers.onSelect Called with the index
   *     of a clicked track.
   * @param {function(number): void} handlers.onRemove Called with the index
   *     of a track whose remove button was clicked.
   */
  bindControls(handlers) {
    const { buttons } = this;
    buttons.previous.addEventListener('click', handlers.onPrevious);
    buttons.play.addEventListener('click', handlers.onPlay);
    buttons.pause.addEventListener('click', handlers.onPause);
    buttons.stop.addEventListener('click', handlers.onStop);
    buttons.next.addEventListener('click', handlers.onNext);
    buttons.shuffle.addEventListener('click', handlers.onShuffle);
    buttons.repeat.addEventListener('click', handlers.onRepeat);

    this.list.addEventListener('click', (event) => {
      const item = event.target.closest('.track');
      if (!item) return;
      const index = Number(item.dataset.index);
      if (event.target.classList.contains('remove-track')) {
        handlers.onRemove(index);
      } else {
        handlers.onSelect(index);
      }
    });
  }

  /**
   * Shows the drop zone while files are dragged over the page, and reports
   * the dropped files.
   *
   * @param {function(!DataTransfer): void} onDrop Called with the data of
   *     each drop.
   */
  bindDropZone(onDrop) {
    const { dropZone } = this;
    const stop = (event) => {
      event.stopPropagation();
      event.preventDefault();
    };

    document.addEventListener('dragover', (event) => {
      stop(event);
      dropZone.classList.remove('hidden');
    });
    dropZone.addEventListener('dragleave', (event) => {
      stop(event);
      dropZone.classList.add('hidden');
    });
    dropZone.addEventListener('dragover', (event) => {
      stop(event);
      event.dataTransfer.dropEffect = 'copy';
    });
    dropZone.addEventListener('drop', (event) => {
      stop(event);
      onDrop(event.dataTransfer);
      dropZone.classList.add('hidden');
    });
  }

  /**
   * Adds a track at the end of the playlist.
   *
   * @param {!Track} track The track to add.
   * @param {number} index The index of the track in the playlist.
   * @param {boolean=} active Whether to highlight it as the current track.
   *     Defaults to false.
   */
  appendTrack(track, index, active = false) {
    this.list.append(createTrackItem(track, index, active));
  }

  /**
   * Redraws the whole playlist.
   *
   * @param {!Array<!Track>} tracks The tracks, in playlist order.
   * @param {number} activeIndex The index of the track to highlight.
   */
  renderTrackList(tracks, activeIndex) {
    this.list.replaceChildren(
      ...tracks.map((track, index) => createTrackItem(track, index, index === activeIndex)),
    );
  }

  /**
   * Highlights one track of the playlist and clears the others.
   *
   * @param {number} index The index of the track to highlight.
   */
  setActiveTrack(index) {
    this.list.querySelectorAll('.track').forEach((item, i) => {
      item.classList.toggle('active', i === index);
    });
  }

  /**
   * Shows a track in the player bar and in the page title, with the time
   * reset to `0:00`.
   *
   * @param {!Track} track The track that is playing.
   * @param {number} duration The length of the track, in seconds.
   */
  showTrack(track, duration) {
    document.title = `${track.artist} - ${track.title}`;

    const title = document.createElement('b');
    title.textContent = track.title;
    this.trackDescription.replaceChildren(title, ` by ${track.artist}`);

    this.currentTime.textContent = formatTime(0);
    this.totalTime.textContent = formatTime(duration);
  }

  /**
   * Shows the playback position.
   *
   * @param {number} seconds The playback position, in seconds.
   */
  setCurrentTime(seconds) {
    this.currentTime.textContent = formatTime(seconds);
  }

  /**
   * Updates the Shuffle button.
   *
   * @param {boolean} enabled Whether shuffle mode is on.
   */
  setShuffle(enabled) {
    const button = this.buttons.shuffle;
    button.classList.toggle('active', enabled);
    button.title = enabled ? 'Shuffle On' : 'Shuffle Off';
  }

  /**
   * Updates the Repeat button: highlighted unless repeat is off, with a "1"
   * badge when it repeats the current track.
   *
   * @param {number} mode The `RepeatMode`.
   */
  setRepeat(mode) {
    const button = this.buttons.repeat;
    button.classList.toggle('active', mode !== RepeatMode.OFF);
    button.title = REPEAT_TITLES[mode];
    // The small "1" badge marks "repeat current track".
    button.querySelector('span').style.display = mode === RepeatMode.ONE ? 'inline' : '';
  }

  /** Shows the playlist, or hides it if it is open. */
  togglePlaylist() {
    if (this.expandBar.classList.contains('hidden')) {
      this.expandBar.classList.remove('hidden');
      this.trackDetails.title = 'Hide Playlist';
    } else {
      this.hidePlaylist();
    }
  }

  /** Hides the playlist. */
  hidePlaylist() {
    this.expandBar.classList.add('hidden');
    this.trackDetails.title = 'Show Playlist';
  }

  /**
   * Enables or disables the player bar. While disabled, the controls ignore
   * clicks, look greyed out and the waveform strip is hidden.
   *
   * @param {boolean} enabled Whether the player bar is enabled.
   */
  setEnabled(enabled) {
    this.container.classList.toggle('disabled', !enabled);
  }

  /**
   * Shows the empty player: no track, no times, the playlist closed and the
   * player bar disabled.
   */
  showEmpty() {
    this.hidePlaylist();
    this.trackDescription.textContent = EMPTY_MESSAGE;
    this.currentTime.textContent = '-';
    this.totalTime.textContent = '-';
    this.setEnabled(false);
  }
}

/**
 * Creates the playlist item of a track.
 *
 * @param {!Track} track The track.
 * @param {number} index The index of the track in the playlist.
 * @param {boolean} active Whether the item is highlighted as the current
 *     track.
 * @return {!HTMLLIElement} The list item.
 */
function createTrackItem(track, index, active) {
  const item = document.createElement('li');
  item.className = active ? 'track active' : 'track';
  item.dataset.index = String(index);

  const cover = document.createElement('div');
  const overlay = document.createElement('span');
  overlay.className = 'overlay';
  const playIcon = document.createElement('i');
  playIcon.className = 'fa fa-play';
  overlay.append(playIcon);
  const picture = document.createElement('img');
  picture.src = track.picture;
  picture.alt = '';
  cover.append(overlay, picture);

  const details = document.createElement('div');
  const title = document.createElement('p');
  title.className = 'title';
  title.textContent = track.title;
  const artist = document.createElement('p');
  artist.className = 'artist';
  artist.textContent = track.artist;
  const remove = document.createElement('span');
  remove.className = 'remove-track';
  remove.title = 'Remove Track From Player';
  remove.textContent = '×';
  details.append(title, artist, remove);

  item.append(cover, details);
  return item;
}
