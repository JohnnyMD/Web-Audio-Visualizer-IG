/**
 * @fileoverview All DOM access of the player UI.
 */

import { formatTime } from '../utils/format-time.js';
import { RepeatMode } from './playlist.js';

/** @typedef {import('./track-loader.js').Track} Track */

/**
 * Whether a key press should activate a focused element that isn't a native
 * button, the way `Enter` and `Space` activate a `<button>`.
 *
 * @param {!KeyboardEvent} event The key press.
 * @return {boolean} True for `Enter` and `Space`.
 */
const isActivationKey = (event) => event.key === 'Enter' || event.key === ' ';

/**
 * How long the drop zone stays up without a `dragover`, in milliseconds.
 * Browsers repeat `dragover` at least every ~550 ms while a drag hovers, so
 * a longer silence means the drag ended without a `dragleave`.
 */
const DRAG_IDLE_TIMEOUT = 1000;

/** How long a notice stays on screen, in milliseconds. */
const NOTICE_DURATION = 6000;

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
    this.notice = $('#notice');
    /** The button that brings back the default playlist. */
    this.resetPlaylist = $('#reset-playlist');
    /** The timer that hides the notice. */
    this.noticeTimer = 0;
    this.buttons = {
      previous: $('#previous-button'),
      play: $('#play-button'),
      pause: $('#pause-button'),
      stop: $('#stop-button'),
      next: $('#next-button'),
      shuffle: $('#shuffle-button'),
      repeat: $('#repeat-button'),
      fullscreen: $('#fullscreen-button'),
    };

    // Clicking the empty area around the visualization closes the playlist.
    this.container.addEventListener('click', (event) => {
      if (event.target === this.container) this.hidePlaylist();
    });
    this.trackDetails.addEventListener('click', () => this.togglePlaylist());
    this.trackDetails.addEventListener('keydown', (event) => {
      if (event.target !== this.trackDetails || !isActivationKey(event)) return;
      event.preventDefault();
      this.togglePlaylist();
    });

    // The page starts with the player disabled until a track arrives.
    this.setEnabled(!this.container.classList.contains('disabled'));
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
   * @param {function(): void} handlers.onReset Called by the Default
   *     playlist button.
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
    this.resetPlaylist.addEventListener('click', handlers.onReset);

    this.list.addEventListener('click', (event) => {
      const item = event.target.closest('.track');
      if (!item) return;
      const index = Number(item.dataset.index);
      if (event.target.classList.contains('remove-track')) {
        const hadFocus = item.contains(document.activeElement);
        handlers.onRemove(index);
        if (hadFocus) this.#focusTrackNear(index);
      } else {
        handlers.onSelect(index);
      }
    });
    // A focused track plays with `Enter` or `Space`, like a button.
    this.list.addEventListener('keydown', (event) => {
      if (!event.target.classList.contains('track') || !isActivationKey(event)) return;
      event.preventDefault();
      handlers.onSelect(Number(event.target.dataset.index));
    });
  }

  /**
   * Moves the keyboard focus to the track at `index`, or to the last track
   * if there are fewer. Focuses the track title when the playlist is empty.
   *
   * @param {number} index The index of the track to focus.
   */
  #focusTrackNear(index) {
    const items = this.list.querySelectorAll('.track');
    const target = items[Math.min(index, items.length - 1)] ?? this.trackDetails;
    target.focus();
  }

  /**
   * Shows the drop zone while files are dragged over the page, and reports
   * the dropped files.
   *
   * The whole document is the drop target; the drop zone is only a banner
   * that ignores the pointer. A drop on an element that just appeared under
   * the pointer is cancelled by the browser if that element hasn't had a
   * `dragover` yet, which made every other quick drop get lost.
   *
   * @param {function(!DataTransfer): void} onDrop Called with the data of
   *     each drop.
   */
  bindDropZone(onDrop) {
    const { dropZone } = this;
    // dragenter and dragleave fire for every element crossed on the way, so
    // count them to know when the drag has left the page.
    let depth = 0;
    let idleTimer = 0;
    const hide = () => {
      depth = 0;
      clearTimeout(idleTimer);
      dropZone.classList.add('hidden');
    };
    const show = () => {
      dropZone.classList.remove('hidden');
      clearTimeout(idleTimer);
      idleTimer = setTimeout(hide, DRAG_IDLE_TIMEOUT);
    };
    // Only drags that carry files, not text or links dragged inside the page.
    const hasFiles = (event) => Array.from(event.dataTransfer?.types ?? []).includes('Files');

    document.addEventListener('dragenter', (event) => {
      if (!hasFiles(event)) return;
      depth++;
      show();
    });
    document.addEventListener('dragleave', (event) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) hide();
    });
    document.addEventListener('dragover', (event) => {
      if (!hasFiles(event)) return;
      // Accept the drop anywhere on the page.
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      show();
    });
    document.addEventListener('drop', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      hide();
      onDrop(event.dataTransfer);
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
      if (i === index) {
        item.setAttribute('aria-current', 'true');
      } else {
        item.removeAttribute('aria-current');
      }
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
    button.setAttribute('aria-pressed', String(enabled));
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
    button.setAttribute('aria-label', REPEAT_TITLES[mode]);
    // The small "1" badge marks "repeat current track".
    button.querySelector('span').style.display = mode === RepeatMode.ONE ? 'inline' : '';
  }

  /**
   * Updates the Fullscreen button: an expand icon to enter fullscreen, a
   * compress icon to leave it.
   *
   * @param {boolean} active Whether the page is fullscreen.
   */
  setFullscreen(active) {
    const button = this.buttons.fullscreen;
    const icon = button.querySelector('i');
    icon.classList.toggle('fa-expand', !active);
    icon.classList.toggle('fa-compress', active);
    button.title = active ? 'Exit Fullscreen' : 'Fullscreen';
    button.setAttribute('aria-pressed', String(active));
  }

  /** Hides the Fullscreen button, for browsers that have no fullscreen. */
  hideFullscreenButton() {
    this.buttons.fullscreen.hidden = true;
  }

  /**
   * Shows the Default playlist button while the playlist holds the user's
   * music, and hides it with the default playlist.
   *
   * @param {boolean} visible Whether to show the button.
   */
  setResetVisible(visible) {
    this.resetPlaylist.hidden = !visible;
  }

  /**
   * Shows a short message over the scene for a few seconds. Screen readers
   * announce it.
   *
   * @param {string} message The text to show.
   */
  showNotice(message) {
    this.notice.textContent = message;
    this.notice.classList.remove('hidden');
    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice.classList.add('hidden'), NOTICE_DURATION);
  }

  /** Shows the playlist, or hides it if it is open. */
  togglePlaylist() {
    if (this.expandBar.classList.contains('hidden')) {
      this.expandBar.classList.remove('hidden');
      this.expandBar.inert = false;
      this.trackDetails.title = 'Hide Playlist';
      this.trackDetails.setAttribute('aria-expanded', 'true');
    } else {
      this.hidePlaylist();
    }
  }

  /**
   * Hides the playlist. The hidden tracks leave the tab order, and a focused
   * track hands the focus back to the track title.
   */
  hidePlaylist() {
    const hadFocus = this.expandBar.contains(document.activeElement);
    this.expandBar.classList.add('hidden');
    this.expandBar.inert = true;
    this.trackDetails.title = 'Show Playlist';
    this.trackDetails.setAttribute('aria-expanded', 'false');
    if (hadFocus) this.trackDetails.focus();
  }

  /**
   * Enables or disables the player bar. While disabled, the controls ignore
   * clicks, look greyed out and the waveform strip is hidden. The Fullscreen
   * button, which doesn't need a track, stays enabled.
   *
   * @param {boolean} enabled Whether the player bar is enabled.
   */
  setEnabled(enabled) {
    this.container.classList.toggle('disabled', !enabled);
    for (const button of Object.values(this.buttons)) {
      if (button !== this.buttons.fullscreen) button.disabled = !enabled;
    }
    this.trackDetails.tabIndex = enabled ? 0 : -1;
    this.trackDetails.setAttribute('aria-disabled', String(!enabled));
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
  item.tabIndex = 0;
  if (active) item.setAttribute('aria-current', 'true');

  const cover = document.createElement('div');
  const overlay = document.createElement('span');
  overlay.className = 'overlay';
  const playIcon = document.createElement('i');
  playIcon.className = 'fa fa-play';
  playIcon.setAttribute('aria-hidden', 'true');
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
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'remove-track';
  remove.title = 'Remove Track From Player';
  remove.setAttribute('aria-label', `Remove ${track.title}`);
  remove.textContent = '×';
  details.append(title, artist, remove);

  item.append(cover, details);
  return item;
}
