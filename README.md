# Web Audio Visualizer

A 3D audio visualizer built with [three.js](https://threejs.org/) into a [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) music player. A sphere covered in 1,008 bars reacts to the music, wave lines draw the live waveform between two striped, lit spheres at its poles, and particle clouds turn slowly in the background.

**[Open the live demo](https://johnnymd.github.io/Web-Audio-Visualizer-IG)** (works best in Chrome)

It started as the 2019 final project of the Interactive Graphics course at La Sapienza - University of Rome, and was restructured in 2026 as ES modules built with Vite.

![The visualizer sphere reacting to music: red bars of varying length radiate from a sphere, with wave lines through its center](docs/images/screenshot.png)

## Features

- A default playlist that starts playing right away; drag and drop your own music files (MP3, FLAC, WAV, M4A, OGG) or folders to add them.
- Playlist with shuffle, repeat (all or one track) and a clickable waveform to seek.
- Control panel to tune how the bars react, the colors, the lights and the bar shapes, with presets.
- Free camera: drag to orbit, scroll or pinch to zoom.
- Fullscreen mode for the visualization and the player.
- Keyboard shortcuts: `Space` plays or pauses, `←`/`→` seek, `P` shows or hides the playlist, `Esc` closes the panels, `1` picks a random wave color, `F` enters or leaves fullscreen. The player also works with the keyboard alone and with screen readers.

![The player and the visualizer, with every control annotated: the performance meter, the control panel, the help icon, the waveform, the player buttons including Fullscreen, the track title and the keyboard shortcuts](src/assets/controls-help.png)

## Quick start

Requires [Node.js](https://nodejs.org/) 24 (pinned in `.nvmrc`).

```bash
nvm use
npm install
npm run dev      # http://localhost:5173
```

Tests, linting, the production build and deployment are covered in the [development guide](docs/development.md).

## Documentation

- [User guide](docs/user-guide.md): the player, the control panel and its presets, the shortcuts, with an annotated screenshot.
- [Development guide](docs/development.md): commands, project structure, how the code fits together, CI and deployment.
- [Technical details](docs/technical-details.md): how the audio analysis drives the 3D scene.
- [Project report (2019)](docs/project-report.md): the original course report, with the project's theme and how it meets the course requirements.

## License

The code is released under the [MIT License](LICENSE). The music in `public/audio/` isn't covered by it: the tracks come from the [Free Music Archive](https://freemusicarchive.org) under Creative Commons licences (CC BY, CC BY-SA and CC0). Artists, licences and sources are listed in [`public/audio/CREDITS.md`](public/audio/CREDITS.md).
