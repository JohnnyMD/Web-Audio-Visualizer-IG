/**
 * @fileoverview Random helpers. Each one takes an optional random source so
 * tests can make it deterministic.
 */

/**
 * Returns a random number in a range.
 *
 * @param {number} min The inclusive lower bound.
 * @param {number} max The exclusive upper bound.
 * @param {(function(): number)=} random The random source, returning values
 *     in `[0, 1)`. Defaults to `Math.random`.
 * @return {number} A number in `[min, max)`.
 */
export function randomRange(min, max, random = Math.random) {
  return random() * (max - min) + min;
}

/**
 * Returns one of two values with equal probability.
 *
 * @template T
 * @param {T} first The first value.
 * @param {T} second The second value.
 * @param {(function(): number)=} random The random source, returning values
 *     in `[0, 1)`. Defaults to `Math.random`.
 * @return {T} `first` or `second`.
 */
export function pickOne(first, second, random = Math.random) {
  return random() < 0.5 ? first : second;
}

/**
 * Returns a random color as a CSS hex string.
 *
 * @param {(function(): number)=} random The random source, returning values
 *     in `[0, 1)`. Defaults to `Math.random`.
 * @return {string} A six-digit color such as `#09a3ff`.
 */
export function randomHexColor(random = Math.random) {
  const value = Math.floor(random() * 0x1000000);
  return `#${value.toString(16).padStart(6, '0')}`;
}
