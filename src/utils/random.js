/** Random number in [min, max). */
export function randomRange(min, max, random = Math.random) {
  return random() * (max - min) + min;
}

/** Returns one of the two arguments with equal probability. */
export function pickOne(first, second, random = Math.random) {
  return random() < 0.5 ? first : second;
}

/** Random CSS hex color such as `#09a3ff`. */
export function randomHexColor(random = Math.random) {
  const value = Math.floor(random() * 0x1000000);
  return `#${value.toString(16).padStart(6, '0')}`;
}
