import { createReadStream, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const root = import.meta.dirname;

const LOCAL_AUDIO_MODULE = 'virtual:local-audio';
const LOCAL_AUDIO_DIR = resolve(root, 'local-audio');
const AUDIO_TYPES = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
};

/** Lists the audio files in `local-audio/` by name, or none if it is missing. */
function localAudioFiles() {
  try {
    return readdirSync(LOCAL_AUDIO_DIR)
      .filter((name) => audioTypeOf(name))
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

function audioTypeOf(name) {
  return AUDIO_TYPES[name.split('.').pop().toLowerCase()];
}

/**
 * Provides `virtual:local-audio`: the audio files in the git-ignored
 * `local-audio/` folder, which the dev server then plays as the default
 * playlist. Builds and tests get an empty list, so they keep the CC playlist
 * in `public/audio/`. The dev server serves the listed files under
 * `/local-audio/` itself: its static serving doesn't decode `%26`, which
 * `encodeURIComponent()` makes of the `&` in a file name.
 *
 * @return {!import('vite').Plugin} The plugin.
 */
function localAudio() {
  let isDevServer = false;
  return {
    name: 'local-audio',
    configResolved(config) {
      isDevServer = config.command === 'serve' && !process.env.VITEST;
    },
    configureServer(server) {
      server.middlewares.use('/local-audio/', (req, res, next) => {
        let name;
        try {
          name = decodeURIComponent(req.url.split('?')[0].slice(1));
        } catch {
          return next();
        }
        // Only the listed files: no paths outside the folder.
        if (!localAudioFiles().includes(name)) return next();
        res.setHeader('Content-Type', audioTypeOf(name));
        createReadStream(resolve(LOCAL_AUDIO_DIR, name)).pipe(res);
      });
    },
    resolveId(id) {
      return id === LOCAL_AUDIO_MODULE ? `\0${id}` : null;
    },
    load(id) {
      if (id !== `\0${LOCAL_AUDIO_MODULE}`) return null;
      const names = isDevServer ? localAudioFiles() : [];
      return `export const LOCAL_TRACKS = ${JSON.stringify(names)};`;
    },
  };
}

export default defineConfig({
  // Relative base so the build works both at the GitHub Pages sub-path and locally.
  base: './',
  plugins: [localAudio()],
  build: {
    // three.js alone is ~600 kB minified; it is a single, cacheable vendor chunk.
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
