/**
 * The ID3 tag reader is only available as a classic (non-module) script.
 * index.html loads it from public/vendor/ before the app module runs.
 * Import it from here so swapping it for an npm package later touches one file.
 */
export const { ID3, FileAPIReader } = globalThis;
