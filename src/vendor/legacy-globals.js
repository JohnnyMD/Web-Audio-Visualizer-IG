/**
 * Libraries that are only available as classic (non-module) scripts.
 * They are loaded from public/vendor/ by index.html before the app module runs.
 * Import them from here so swapping them for npm packages later touches one file.
 */
export const { WaveSurfer, ID3, FileAPIReader } = globalThis;
