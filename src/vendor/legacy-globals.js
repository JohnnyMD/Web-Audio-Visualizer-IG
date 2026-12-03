/**
 * @fileoverview The ID3 tag reader, which is only available as a classic
 * (non-module) script. `index.html` loads it from `public/vendor/` before the
 * app module runs. Import it from here, so that swapping it for an npm
 * package later touches one file.
 */
export const { ID3, FileAPIReader } = globalThis;
