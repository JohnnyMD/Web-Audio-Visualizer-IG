import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const root = import.meta.dirname;

export default defineConfig({
  // Relative base so the build works both at the GitHub Pages sub-path and locally.
  base: './',
  build: {
    // three.js r107 alone is ~600 kB minified; it is a single, cacheable vendor chunk.
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      input: {
        main: resolve(root, 'index.html'),
        help: resolve(root, 'help.html'),
        alert: resolve(root, 'alert.html'),
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
});
