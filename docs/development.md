# Development guide

How to build, run and change the project. For what the scene does with the audio data, see the [technical details](technical-details.md).

## Setup

Requires [Node.js](https://nodejs.org/) 24, pinned in `.nvmrc`.

```bash
nvm use          # switch to Node 24
npm install
npm run dev      # Vite dev server on http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build on <http://localhost:4173> |
| `npm test` | Unit tests (Vitest), once |
| `npm run test:watch` | Unit tests, re-run on every change |
| `npm run lint` | ESLint |
| `npm run format` / `npm run format:check` | Format with Prettier / check the formatting |

To run a single test file: `npx vitest run src/player/playlist.test.js`.

## Project structure

```text
index.html, help.html, alert.html  pages (markup only); alert.html is shown when the browser has no Web Audio API
src/main.js                        bootstrap: wires the player, analyser, visualizer, GUI and keyboard
src/config.js                      static constants (geometry, camera, particles, FFT size, default playlist)
src/settings.js                    user-tunable settings, bound to the control panel
src/audio/                         AnalyserNode wrapper and the peak envelope
src/visualizer/                    renderer and loop, main sphere and bars, wave lines, spiral spheres, particles
src/player/                        playlist state, track loading (ID3, drag & drop), DOM view, wavesurfer wiring
src/gui/                           dat.GUI control panel and presets
src/input/                         keyboard shortcuts
src/utils/                         random values, time formatting
src/vendor/legacy-globals.js       the only access point to the vendored scripts
src/styles/, src/assets/           CSS and images
public/audio/                      default playlist (served as-is)
public/vendor/                     wavesurfer.js 1.0.16 and the ID3 reader (classic scripts)
docs/                              this guide, the user guide, technical details, the 2019 report
```

Tests sit next to the code they cover, as `*.test.js`.

## How the code fits together

`src/main.js` is the composition root. It creates the `Player`, wraps its AnalyserNode in an `AudioAnalyser`, starts the `Visualizer`, builds the control panel and binds the keyboard shortcuts. Modules get the shared objects they work with (settings, analyser, view) as constructor arguments instead of through globals.

The audio data flows like this:

```text
Track (Blob)
  → wavesurfer.js plays it through an AnalyserNode
  → on every 'audioprocess' event, AudioAnalyser.update() refreshes fft, tdd and peaks
  → on every animation frame, the Visualizer reads them to move the bars, wave lines and lights
```

The peaks decay on every `audioprocess` event, not on every frame. Keep the update there: moving it into the render loop would change how fast the bars fall back.

### Settings

[`src/settings.js`](../src/settings.js) creates the one mutable settings object. The dat.GUI control panel edits it in place, and the presets in [`src/gui/presets.js`](../src/gui/presets.js) use its property names as keys.

- Values used on every frame (bar scales, bounce speed, peak threshold and decay) are read straight from `settings`.
- The others (smoothing, volume, light colors and intensities, side rendering, wave color) are pushed to the analyser, the player and the scene by `applySettings()` in `src/main.js`. The panel calls it after every change.
- To change settings from code, call `updateSettings(values)` in `src/main.js`. It applies the values and refreshes the panel.

Static values that never change at runtime (geometry sizes, camera, particle counts, FFT size, the default playlist) belong in [`src/config.js`](../src/config.js).

To add a control:

1. Add the setting and its default value to `createSettings()`.
2. Add a controller for it in [`src/gui/control-panel.js`](../src/gui/control-panel.js). Add `.onChange(onChange)` if the value has to be pushed through `applySettings()`.
3. Read it in the frame loop, or apply it in `applySettings()` / `Visualizer.applySettings()`.
4. Add it to the presets that should set it. A preset without the key leaves the value unchanged.

### The player

[`src/player/`](../src/player/) is split by responsibility:

- `Playlist` holds the tracks and the navigation rules (next, previous, shuffle, repeat). It knows nothing about the DOM or audio, so it is unit-tested.
- `track-loader.js` fetches the default playlist, reads dropped files and folders, and reads ID3 tags.
- `PlayerView` does all the DOM work.
- `Player` connects them to wavesurfer.js.

To change the default playlist, put the MP3 files in `public/audio/` and list their names in `DEFAULT_TRACKS` in `src/config.js`. They load in that order.

### Vendored scripts

wavesurfer.js 1.0.16 and the ID3 reader are classic scripts in `public/vendor/`. `index.html` loads them before the app module, with the `vite-ignore` attribute so Vite doesn't try to bundle them. The app reaches them only through [`src/vendor/legacy-globals.js`](../src/vendor/legacy-globals.js), so replacing them later touches one file.

Don't edit the vendored files. The npm package of wavesurfer.js 1.0.16 has a broken build, which is why it stays vendored.

## Constraints

- **Library versions are pinned on purpose** (three r107, dat.gui 0.7.9, wavesurfer.js 1.0.16, stats.js 0.17, Font Awesome 4.3). The scene uses APIs that later three.js versions removed (`THREE.Geometry`, `.faces`, `.vertices`) and relies on r107's legacy lighting: don't set `renderer.physicallyCorrectLights`. `npm audit` reports a ReDoS advisory for three.js before r125 (color parsing); here all colors come from the control panel. Upgrading the libraries is planned.
- **Refactors must keep the scene visually identical.** The order in which scene objects are created affects how transparent objects are drawn.
- **dat.GUI dropdowns return their values as strings.** Convert them before passing them to three.js (see the side rendering control).

## Testing

`npm test` runs Vitest in Node on `src/**/*.test.js`. The tests cover the pure logic:

- the peak envelope (`src/audio/peaks.js`),
- the playlist rules (`src/player/playlist.js`),
- the bar placement, compared with the original 2019 algorithm on all 1,008 faces of the sphere (`src/visualizer/bar-layout.js`),
- which dropped files are accepted (`src/player/track-loader.js`),
- the random and time-formatting helpers (`src/utils/`).

Rendering, audio playback and the DOM have no automated tests. After changing them, check in the browser with `npm run dev`: play, skip and remove tracks, drop a file and a folder, try each control panel preset and the keyboard shortcuts, and watch the console for errors.

## CI and deployment

[`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) runs `npm ci`, lint, the format check, the tests and the build on pull requests, on pushes to `master` and on manual runs. Pushes to `master` then publish `dist/` to GitHub Pages.

One-time setup: in the repository's *Settings → Pages → Build and deployment*, set *Source* to *GitHub Actions*.

Vite builds with `base: './'`, so the site works from any sub-path, such as GitHub Pages' `/Web-Audio-Visualizer-IG/`. Prettier skips Markdown files and `public/` (see `.prettierignore`).
