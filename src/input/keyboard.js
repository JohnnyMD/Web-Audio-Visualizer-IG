/**
 * @fileoverview The global keyboard shortcuts.
 */

/** How far the arrow keys move the playback position, in seconds. */
export const SEEK_SECONDS = 5;

/**
 * The actions the keyboard shortcuts trigger.
 * @enum {string}
 */
export const Shortcut = Object.freeze({
  CLOSE_PANELS: 'close-panels',
  TOGGLE_PLAYLIST: 'toggle-playlist',
  RANDOM_WAVE_COLOR: 'random-wave-color',
  PLAY_PAUSE: 'play-pause',
  SEEK_BACK: 'seek-back',
  SEEK_FORWARD: 'seek-forward',
  TOGGLE_FULLSCREEN: 'toggle-fullscreen',
});

/** The shortcut of each key, as `KeyboardEvent.key` names it. */
const KEYS = {
  Escape: Shortcut.CLOSE_PANELS,
  p: Shortcut.TOGGLE_PLAYLIST,
  P: Shortcut.TOGGLE_PLAYLIST,
  1: Shortcut.RANDOM_WAVE_COLOR,
  ' ': Shortcut.PLAY_PAUSE,
  ArrowLeft: Shortcut.SEEK_BACK,
  ArrowRight: Shortcut.SEEK_FORWARD,
  f: Shortcut.TOGGLE_FULLSCREEN,
  F: Shortcut.TOGGLE_FULLSCREEN,
};

/** The fields that take typed text, where every key belongs to the field. */
const TEXT_FIELDS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** The elements that `Space` activates, such as the player buttons. */
const ACTIVATABLE = 'button, a[href], [role="button"], [tabindex]';

/**
 * Finds the shortcut a key press triggers.
 *
 * Keys typed into a text field and key combinations with `Ctrl`, `Alt` or
 * `Cmd` (browser shortcuts such as `Cmd+1`) trigger nothing. `Space` is left
 * to a focused button or track, which it activates, and doesn't repeat while
 * held down.
 *
 * @param {!KeyboardEvent} event The key press.
 * @return {?Shortcut} The shortcut, or null if the key has none here.
 */
export function shortcutFor(event) {
  if (event.ctrlKey || event.altKey || event.metaKey) return null;

  const { target } = event;
  if (target && (TEXT_FIELDS.has(target.tagName) || target.isContentEditable)) return null;

  const shortcut = KEYS[event.key] ?? null;
  if (shortcut === Shortcut.PLAY_PAUSE && (event.repeat || target?.closest?.(ACTIVATABLE))) {
    return null;
  }
  return shortcut;
}

/**
 * Binds the global keyboard shortcuts.
 *
 * - `Escape` closes the control panel and the playlist.
 * - `P` shows or hides the playlist.
 * - `1` gives the wave lines a random color.
 * - `Space` plays or pauses.
 * - `←` and `→` move the playback position by `SEEK_SECONDS`.
 * - `F` enters or leaves fullscreen. (`Escape` also leaves it, but the
 *   browser handles that itself.)
 *
 * See `shortcutFor()` for when keys are ignored.
 *
 * @param {!Object} handlers The shortcut actions.
 * @param {function(): void} handlers.onEscape Called for `Escape`.
 * @param {function(): void} handlers.onTogglePlaylist Called for `P`.
 * @param {function(): void} handlers.onRandomWaveColor Called for `1`.
 * @param {function(): void} handlers.onPlayPause Called for `Space`.
 * @param {function(number): void} handlers.onSeek Called for the arrow keys
 *     with the seconds to move: negative to go back.
 * @param {function(): void} handlers.onToggleFullscreen Called for `F`.
 */
export function bindKeyboardShortcuts({
  onEscape,
  onTogglePlaylist,
  onRandomWaveColor,
  onPlayPause,
  onSeek,
  onToggleFullscreen,
}) {
  document.addEventListener('keydown', (event) => {
    switch (shortcutFor(event)) {
      case Shortcut.CLOSE_PANELS:
        onEscape();
        break;
      case Shortcut.TOGGLE_PLAYLIST:
        onTogglePlaylist();
        break;
      case Shortcut.RANDOM_WAVE_COLOR:
        onRandomWaveColor();
        break;
      case Shortcut.PLAY_PAUSE:
        // Keep Space from scrolling the playlist.
        event.preventDefault();
        onPlayPause();
        break;
      case Shortcut.SEEK_BACK:
        event.preventDefault();
        onSeek(-SEEK_SECONDS);
        break;
      case Shortcut.SEEK_FORWARD:
        event.preventDefault();
        onSeek(SEEK_SECONDS);
        break;
      case Shortcut.TOGGLE_FULLSCREEN:
        onToggleFullscreen();
        break;
    }
  });
}
