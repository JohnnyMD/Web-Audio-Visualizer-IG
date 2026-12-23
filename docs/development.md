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
src/player/                        playlist state, track loading (formats, tags, drag & drop), saved tracks (IndexedDB), DOM view, wavesurfer wiring
src/gui/                           dat.GUI control panel and presets
src/input/                         keyboard shortcuts
src/utils/                         random values, time formatting, a pausable clock, the Fullscreen API
src/vendor/legacy-globals.js       the only access point to the vendored ID3 reader
src/styles/, src/assets/           CSS and images
public/audio/                      default playlist (served as-is) and its CREDITS.md
local-audio/                       your own music, the dev server's default playlist (ignored by git, not deployed)
public/vendor/                     the ID3 reader (classic script)
docs/                              this guide, the user guide, technical details, the 2019 report
```

Tests sit next to the code they cover, as `*.test.js`.

## How the code fits together

`src/main.js` is the composition root. It creates the `Player`, wraps its AnalyserNode in an `AudioAnalyser`, starts the `Visualizer`, builds the control panel and binds the keyboard shortcuts. Modules get the shared objects they work with (settings, analyser, view) as constructor arguments instead of through globals.

The audio data flows like this:

```text
Track (Blob)
  → wavesurfer.js plays it through an AnalyserNode
  → on every 'audioprocess' event (once per animation frame while playing),
    AudioAnalyser.update() refreshes fft, tdd and peaks
  → on every animation frame, the Visualizer reads them to move the bars, wave lines and lights
```

The peak decay is scaled by the time since the previous update (`decayOver()` in `src/audio/peaks.js`), so the bars fall back at the same speed at any frame rate. The *PeaksDecreasingRate* values stay in their 2019 unit, a factor per 1/172 s step; see [technical details](technical-details.md#the-web-audio-api).

The render loop stops while the page is hidden (`visibilitychange`) and starts again when it is shown. The slow turning of the sphere and the particles reads a `PausableClock` (`src/utils/pausable-clock.js`), which stands still while the system asks for reduced motion (`prefers-reduced-motion`). Otherwise it returns the same `Date.now()`-based time as before, so the default look is unchanged.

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
- `track-loader.js` fetches the default playlist, reads dropped files and folders, and reads the titles and artists. It accepts MP3, WAV, FLAC, M4A/AAC, OGG and Opus that the browser reports it can play (`canPlayType()`): wavesurfer.js decodes with the browser's `decodeAudioData()`, so playback needs nothing else. Tags come from the ID3 reader for MP3 only; other formats, and MP3s without tags, get them from the file name (`tagsFromFileName()`).
- `PlayerView` does all the DOM work, including the ARIA state (`aria-pressed`, `aria-expanded`, `aria-current`) and the keyboard activation of the track title and the tracks. The player controls are `<button>`s styled to look like the original divs, and the closed playlist is `inert`, so its tracks leave the tab order.
- `track-store.js` saves the user's dropped tracks in IndexedDB (database `audio-visualizer`, store `tracks`): each record holds the `File` and its tags, keyed by an increasing number that keeps the playlist order. The picture isn't stored, because the bundled icon's URL changes between builds. `TrackStore.open()` returns null where IndexedDB is missing or refused (some private modes).
- `media-session.js` connects the player to the system's media controls (media keys, headphone buttons, lock screen) through the Media Session API: action handlers, track metadata, playback and position state. Browsers only route media keys to a page that plays a media element, and the music plays through Web Audio, so it also plays a silent 10-second WAV loop (built in memory, `silentWav()`) in step with the music. Chrome ignores media shorter than 5 seconds, hence the length.
- `Player` connects them to wavesurfer.js. The playlist holds either the default playlist or the user's music. On startup, `loadPlaylist()` restores the saved tracks if there are any, and otherwise downloads the default playlist with an `AbortSignal`. The first drop aborts those downloads, clears the playlist and switches to the user's music, which shows the *Default playlist* button; each dropped track is then saved, and removing a track deletes its record. `resetToDefaults()` (the button) clears the store and loads the default playlist again. A failed save shows one notice per session; playback doesn't depend on the store. wavesurfer.js 6 notices the end of a track in a `requestAnimationFrame()` loop, which stops in hidden pages, so `#finishInBackground()` repeats its end check from the one-second timer while the page is hidden; otherwise the playlist would stall in the background, where the media keys are used.

The Fullscreen button belongs to the player bar but not to the player: `src/main.js` wires it, and the `F` shortcut, to `src/utils/fullscreen.js`. It puts the whole page (`document.documentElement`) in fullscreen, so the control panel and the FPS meter, which live directly in `<body>`, stay visible, and the canvas follows through the window `resize` event. It stays enabled while the player is disabled, and is hidden where the browser has no fullscreen.

To change the default playlist, put the audio files directly in `public/audio/` (the loader doesn't read subfolders), list their names in `DEFAULT_TRACKS` in `src/config.js`, and add a row for each to `public/audio/CREDITS.md` with the artist, licence and source. They load in that order. Everything in `public/` is deployed, so only add music you may redistribute: CC0, CC BY or CC BY-SA. Music you only want to test with locally goes in `local-audio/`, which git ignores. When it holds audio files (MP3, WAV, FLAC, M4A, AAC, OGG, Opus), `npm run dev` plays them as the default playlist instead, in name order: the `local-audio` plugin in `vite.config.js` lists them as `virtual:local-audio`, and `src/config.js` picks that list. The build, `npm run preview`, the deployed site and the tests always use `public/audio/`; to hear that playlist in the dev server, empty or rename `local-audio/`. Saved dropped tracks take precedence over either playlist, on the dev server too: press *Default playlist* to see the default one again.

### Vendored script

The ID3 tag reader is a classic script in `public/vendor/`, not an npm package. `index.html` loads it before the app module, with the `vite-ignore` attribute so Vite doesn't try to bundle it. The app reaches it only through [`src/vendor/legacy-globals.js`](../src/vendor/legacy-globals.js), so replacing it later touches one file. Don't edit the vendored file.

## Constraints

- **The scene reproduces three.js r107 rendering on current three.js.** It was tuned in 2019 on r107, so a few settings keep that look. Keep them when you add scene objects:
  - color management is off and the output color space is `LinearSRGBColorSpace` (`src/visualizer/visualizer.js`);
  - `MeshStandardMaterial`s use r107's defaults, roughness 0.5 and metalness 0.5 (`STANDARD_MATERIAL` in `src/config.js`);
  - point lights have no falloff (`decay = 0`) and their intensity is multiplied by π (`SPIRAL_SPHERES.legacyIntensityScale`);
  - the double-sided transparent pole spheres draw in a single pass (`forceSinglePass`).
- **wavesurfer.js stays on 6.x.** Version 7 dropped the WebAudio backend and its `AnalyserNode`, which the visualizer reads. Moving to it means routing the media element through our own `AudioContext` and analyser.
- **dat.gui 0.7.9 and Font Awesome 4.7 are the last releases.** Font Awesome 5+ renamed the icon classes, and lil-gui (dat.gui's successor) has no saved presets.
- **Refactors must keep the scene visually identical.** The order in which scene objects are created affects how transparent objects are drawn.
- **dat.GUI dropdowns return their values as strings.** Convert them before passing them to three.js (see the side rendering control).

## Testing

`npm test` runs Vitest in Node on `src/**/*.test.js`. The tests cover the pure logic:

- the peak envelope and its frame-rate-independent decay (`src/audio/peaks.js`),
- the playlist rules (`src/player/playlist.js`),
- the bar placement, compared with the original 2019 algorithm on all 1,008 faces of the sphere, and the face order, compared with values recorded on three.js r107 (`src/visualizer/bar-layout.js`),
- the zoom curve that lets the camera reach the center of the sphere (`src/visualizer/zoom-curve.js`),
- which dropped files are accepted, and that the default playlist loads in order and stops when aborted (`src/player/track-loader.js`),
- the saved track records (`src/player/track-store.js`; IndexedDB itself isn't available in Node),
- the silent WAV loop and the position state for the media controls (`src/player/media-session.js`),
- which keys trigger which shortcut, and when they are ignored (`src/input/keyboard.js`),
- the random, time-formatting and clock helpers (`src/utils/`).

Rendering, audio playback and the DOM have no automated tests. After changing them, check in the browser with `npm run dev`: play, skip and remove tracks, drop a file and a folder, reload to see the dropped tracks restored, press *Default playlist*, use the media keys from another app and let a track end with the tab in the background, try each control panel preset and the keyboard shortcuts, enter and leave fullscreen with the button, `F` and `Esc`, go through the player with `Tab`, `Enter` and `Space` only, and watch the console for errors. For layout changes, also check a phone-sized window with touch emulation in the browser's developer tools.

## CI and deployment

[`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) runs `npm ci`, lint, the format check, the tests and the build on pull requests, on pushes to `master` and on manual runs. Pushes to `master` then publish `dist/` to GitHub Pages.

[`.github/workflows/release.yml`](../.github/workflows/release.yml) versions every pull request merged into `master`: it bumps `version` in `package.json` and `package-lock.json`, commits that as `chore(release): vX.Y.Z (#PR)` and pushes a matching annotated `vX.Y.Z` tag. The bump comes from the PR title, read as a Conventional Commit (a leading `[#12]` or `#12` is fine): `type!:` or `BREAKING CHANGE` → major, `feat` → minor, anything else → patch. A `major`, `minor` or `patch` label overrides that, and a `skip-release` label skips versioning. Pushes made with `GITHUB_TOKEN` don't start other workflows, so the release commit doesn't rerun CI or redeploy. The workflow pushes straight to `master`: if branch protection or a ruleset is added later, let GitHub Actions bypass it.

One-time setup: in the repository's *Settings → Pages → Build and deployment*, set *Source* to *GitHub Actions*.

Vite builds with `base: './'`, so the site works from any sub-path, such as GitHub Pages' `/Web-Audio-Visualizer-IG/`. Prettier skips Markdown files and `public/` (see `.prettierignore`).

### Dependency updates

[`.github/dependabot.yml`](../.github/dependabot.yml) opens weekly pull requests for npm packages and GitHub Actions; minor and patch updates of the dev tools come grouped in one PR. CI checks each one, but a three.js update also needs a look at the scene, since the r107 look depends on the settings listed under [Constraints](#constraints), and `CenterZoomControls` (`src/visualizer/center-zoom-controls.js`) overrides two internal `OrbitControls` methods. wavesurfer.js major updates are ignored: v7 has no WebAudio backend.
