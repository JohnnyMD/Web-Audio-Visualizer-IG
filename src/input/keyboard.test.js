import { describe, expect, it } from 'vitest';
import { Shortcut, shortcutFor } from './keyboard.js';

/**
 * Builds a stand-in for a DOM element, enough for `shortcutFor()`.
 *
 * @param {string} tagName The element's tag name, in upper case.
 * @param {{activatable: (boolean|undefined), editable: (boolean|undefined)}=}
 *     options Whether it is (or is inside) a button-like element, and whether
 *     it is `contenteditable`.
 * @return {!Object} The fake element.
 */
function element(tagName, { activatable = false, editable = false } = {}) {
  return {
    tagName,
    isContentEditable: editable,
    closest: () => (activatable ? {} : null),
  };
}

const body = element('BODY');

/**
 * Builds a key press on the page body unless another target is given.
 *
 * @param {string} key The `KeyboardEvent.key` value.
 * @param {!Object=} init Other event properties.
 * @return {!Object} The fake event.
 */
const press = (key, init = {}) => ({ key, target: body, ...init });

describe('shortcutFor', () => {
  it.each([
    ['Escape', Shortcut.CLOSE_PANELS],
    ['p', Shortcut.TOGGLE_PLAYLIST],
    ['P', Shortcut.TOGGLE_PLAYLIST],
    ['1', Shortcut.RANDOM_WAVE_COLOR],
    [' ', Shortcut.PLAY_PAUSE],
    ['ArrowLeft', Shortcut.SEEK_BACK],
    ['ArrowRight', Shortcut.SEEK_FORWARD],
    ['f', Shortcut.TOGGLE_FULLSCREEN],
    ['F', Shortcut.TOGGLE_FULLSCREEN],
  ])('maps %j to %s', (key, shortcut) => {
    expect(shortcutFor(press(key))).toBe(shortcut);
  });

  it('ignores other keys', () => {
    expect(shortcutFor(press('a'))).toBeNull();
    expect(shortcutFor(press('ArrowUp'))).toBeNull();
  });

  it('ignores combinations with Ctrl, Alt or Cmd', () => {
    expect(shortcutFor(press('1', { metaKey: true }))).toBeNull();
    expect(shortcutFor(press('p', { ctrlKey: true }))).toBeNull();
    expect(shortcutFor(press('ArrowLeft', { altKey: true }))).toBeNull();
  });

  it('allows Shift, which types a capital P', () => {
    expect(shortcutFor(press('P', { shiftKey: true }))).toBe(Shortcut.TOGGLE_PLAYLIST);
  });

  it.each(['INPUT', 'TEXTAREA', 'SELECT'])('ignores every key typed into a %s', (tagName) => {
    const target = element(tagName);
    expect(shortcutFor(press('1', { target }))).toBeNull();
    expect(shortcutFor(press(' ', { target }))).toBeNull();
    expect(shortcutFor(press('Escape', { target }))).toBeNull();
  });

  it('ignores keys typed into editable content', () => {
    const target = element('DIV', { editable: true });
    expect(shortcutFor(press('p', { target }))).toBeNull();
  });

  it('leaves Space to a focused button or track', () => {
    const target = element('BUTTON', { activatable: true });
    expect(shortcutFor(press(' ', { target }))).toBeNull();
    // Other shortcuts still work there.
    expect(shortcutFor(press('ArrowRight', { target }))).toBe(Shortcut.SEEK_FORWARD);
  });

  it('does not repeat play/pause while Space is held down', () => {
    expect(shortcutFor(press(' ', { repeat: true }))).toBeNull();
    expect(shortcutFor(press('ArrowRight', { repeat: true }))).toBe(Shortcut.SEEK_FORWARD);
  });
});
