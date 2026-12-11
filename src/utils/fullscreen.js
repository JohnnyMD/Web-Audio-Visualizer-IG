/**
 * @fileoverview A thin wrapper over the Fullscreen API, with the `webkit`
 * prefixed fallback that older Safari versions need.
 */

/**
 * Whether the browser can show an element fullscreen. iPhone Safari can't.
 *
 * @return {boolean} True if fullscreen can be requested.
 */
export function isFullscreenSupported() {
  return Boolean(document.fullscreenEnabled ?? document.webkitFullscreenEnabled);
}

/**
 * Whether an element is shown fullscreen right now.
 *
 * @return {boolean} True while in fullscreen.
 */
export function isFullscreen() {
  return Boolean(document.fullscreenElement ?? document.webkitFullscreenElement);
}

/**
 * Enters fullscreen with `element`, or leaves fullscreen if already in it.
 *
 * A refused request (for example without a user gesture) is ignored.
 *
 * @param {!Element=} element The element to show fullscreen. Defaults to the
 *     whole page, so that the control panel and the FPS meter, which live
 *     directly in `<body>`, stay visible.
 */
export function toggleFullscreen(element = document.documentElement) {
  let request;
  if (isFullscreen()) {
    request = document.exitFullscreen?.() ?? document.webkitExitFullscreen?.();
  } else {
    request = element.requestFullscreen?.() ?? element.webkitRequestFullscreen?.();
  }
  // Older Safari returns nothing instead of a promise.
  request?.catch?.(() => {});
}

/**
 * Calls `callback` whenever the page enters or leaves fullscreen, whether by
 * `toggleFullscreen()` or by the browser (such as `Esc`).
 *
 * @param {function(): void} callback The listener.
 */
export function onFullscreenChange(callback) {
  document.addEventListener('fullscreenchange', callback);
  document.addEventListener('webkitfullscreenchange', callback);
}
