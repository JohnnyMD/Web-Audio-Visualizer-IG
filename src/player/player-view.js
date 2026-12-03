import { formatTime } from '../utils/format-time.js';
import { RepeatMode } from './playlist.js';

const EMPTY_MESSAGE = 'There are no tracks loaded in the player.';

const REPEAT_TITLES = {
  [RepeatMode.OFF]: 'Repeat Off',
  [RepeatMode.ALL]: 'Repeat All',
  [RepeatMode.ONE]: 'Repeat Current',
};

/** All DOM access of the player UI. */
export class PlayerView {
  constructor(root = document) {
    const $ = (selector) => root.querySelector(selector);

    this.container = $('#container');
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
   * @param {object} handlers
   * @param {() => void} handlers.onPrevious
   * @param {() => void} handlers.onPlay
   * @param {() => void} handlers.onPause
   * @param {() => void} handlers.onStop
   * @param {() => void} handlers.onNext
   * @param {() => void} handlers.onShuffle
   * @param {() => void} handlers.onRepeat
   * @param {(index: number) => void} handlers.onSelect a track in the list was clicked
   * @param {(index: number) => void} handlers.onRemove a track's remove button was clicked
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

  /** @param {(dataTransfer: DataTransfer) => void} onDrop */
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

  appendTrack(track, index, active = false) {
    this.list.append(createTrackItem(track, index, active));
  }

  renderTrackList(tracks, activeIndex) {
    this.list.replaceChildren(
      ...tracks.map((track, index) => createTrackItem(track, index, index === activeIndex)),
    );
  }

  setActiveTrack(index) {
    this.list.querySelectorAll('.track').forEach((item, i) => {
      item.classList.toggle('active', i === index);
    });
  }

  showTrack(track, duration) {
    document.title = `${track.artist} - ${track.title}`;

    const title = document.createElement('b');
    title.textContent = track.title;
    this.trackDescription.replaceChildren(title, ` by ${track.artist}`);

    this.currentTime.textContent = formatTime(0);
    this.totalTime.textContent = formatTime(duration);
  }

  setCurrentTime(seconds) {
    this.currentTime.textContent = formatTime(seconds);
  }

  setShuffle(enabled) {
    const button = this.buttons.shuffle;
    button.classList.toggle('active', enabled);
    button.title = enabled ? 'Shuffle On' : 'Shuffle Off';
  }

  setRepeat(mode) {
    const button = this.buttons.repeat;
    button.classList.toggle('active', mode !== RepeatMode.OFF);
    button.title = REPEAT_TITLES[mode];
    // The small "1" badge marks "repeat current track".
    button.querySelector('span').style.display = mode === RepeatMode.ONE ? 'inline' : '';
  }

  togglePlaylist() {
    if (this.expandBar.classList.contains('hidden')) {
      this.expandBar.classList.remove('hidden');
      this.trackDetails.title = 'Hide Playlist';
    } else {
      this.hidePlaylist();
    }
  }

  hidePlaylist() {
    this.expandBar.classList.add('hidden');
    this.trackDetails.title = 'Show Playlist';
  }

  setEnabled(enabled) {
    this.container.classList.toggle('disabled', !enabled);
  }

  /** The waveform strip is hidden while the player is disabled. */
  get isWaveVisible() {
    return this.wave.offsetParent !== null;
  }

  showEmpty() {
    this.hidePlaylist();
    this.trackDescription.textContent = EMPTY_MESSAGE;
    this.currentTime.textContent = '-';
    this.totalTime.textContent = '-';
    this.setEnabled(false);
  }
}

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
