/**
 * @fileoverview The global keyboard shortcuts.
 */

/**
 * Binds the global keyboard shortcuts.
 *
 * - `Escape` closes the control panel and the playlist.
 * - `P` shows or hides the playlist.
 * - `1` gives the wave lines a random color.
 *
 * Keys typed into a text field are ignored.
 *
 * @param {!Object} handlers The shortcut actions.
 * @param {function(): void} handlers.onEscape Called for `Escape`.
 * @param {function(): void} handlers.onTogglePlaylist Called for `P`.
 * @param {function(): void} handlers.onRandomWaveColor Called for `1`.
 */
export function bindKeyboardShortcuts({ onEscape, onTogglePlaylist, onRandomWaveColor }) {
  document.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }

    switch (event.key) {
      case 'Escape':
        onEscape();
        break;
      case 'p':
      case 'P':
        onTogglePlaylist();
        break;
      case '1':
        onRandomWaveColor();
        break;
    }
  });
}
