/**
 * Global keyboard shortcuts:
 * - Escape: close the control panel and the playlist
 * - P: toggle the playlist
 * - 1: random wave color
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
