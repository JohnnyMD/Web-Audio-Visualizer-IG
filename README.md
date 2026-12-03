# Interactive Graphics  -  Final Project  -  2019  -  [Web Demo](https://johnnymd.github.io/Web-Audio-Visualizer-IG)

>   La Sapienza - University of Rome



## Development

Requires [Node.js](https://nodejs.org/) 24 (pinned in `.nvmrc`).

```bash
nvm use          # switch to Node 24
npm install
npm run dev      # Vite dev server on http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint |
| `npm run format` / `npm run format:check` | Prettier |

Every push and pull request is linted, tested and built by [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml); pushes to `master` are deployed to GitHub Pages (repository *Settings → Pages → Source* must be set to *GitHub Actions*).

### Project structure

```text
index.html, help.html, alert.html  pages (markup only)
src/main.js                        bootstrap: wires the player, analyser, visualizer, GUI and keyboard
src/config.js                      static constants (geometry, camera, particles, default playlist)
src/settings.js                    user-tunable settings, bound to the control panel
src/audio/                         AnalyserNode wrapper and the peak envelope
src/visualizer/                    renderer and loop, main sphere and bars, wave lines, spiral spheres, particles
src/player/                        playlist state, track loading (ID3, drag & drop), DOM view, wavesurfer wiring
src/gui/                           dat.GUI control panel and presets
src/input/                         keyboard shortcuts
src/styles/, src/assets/           CSS and images
public/audio/                      default playlist (served as-is)
public/vendor/                     wavesurfer.js 1.0.16 and the ID3 reader (classic scripts)
```

Keyboard shortcuts: `[P]` toggles the playlist, `[Esc]` closes the playlist and the control panel, `[1]` picks a random wave color.



## Project requirements:

### - The Project Manager

>   <u>**REQUIREMENTS**</u>: **Can be done in groups of 1 to 4 persons.**

One person (just me).



### - The Story  -  The Project Theme

This project consists of building a *[Three.JS](http://threejs.org/)*  based   **Audio Visualizer**,  like those of modern media player applications, to be integrated in a music player built on top of the *[Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)*. 

The idea has its roots deep in my childhood, when I was exploring the digital world on my first desktop computer, when for the first time I was looking through the visualizations of my media player, wondering and curious about how it works and how they build that. 

And here we are... Now I have (hope almost) all the ingredients to build a good one, by myself. About the power, design and functionalities of the current audio standard for the web - *Web Audio API* - I had recently read in some interesting articles on *[Medium](https://medium.com/)*. I wanted to build something that I could use in the future, something practical, not just a 3D visualization. So, the intent was to create a web audio player running on the browser (nowadays almost all the computers have a browser) , a good one, where you can easily **drag and play** your music, enjoying the nice visualization born in your mind and created with passion. 

Ok... that was the dream. Now it's true ! 

[Enjoy the music](https://sapienzainteractivegraphicscourse.github.io/finalproject-johnnymd_ig_project_eq/ )  !



#### Supported Browsers

The project was designed to run with good performance on the **Chrome** browser, but also has good performance on other browsers.

During the development the project was tested and developed with the Chrome browser (sometimes tested also on Firefox browser) (`50-60 FPS`).

Final version tested successfully on both Chrome and Firefox browsers on local server.

Instead, online, on GitHub pages, there is a drop in FPS for the Firefox browser (`25-30 FPS`).

<u>SW Versions</u>: 

-   **Chrome** **77.0.3865.90 (64-bit)** (on Windows PC)  and  **Chrome 77.0.3865.92**  (64-bit)(on Android smartphone);

-   **Firefox 69.0.1 (64 bit)** (*Quantum*) (on Windows PC);

>   So, please, try it on Chrome browser for a better experience.



#### *Wiki How* of the player

![Help insights](src/assets/controls-help.png)

>   There are already some tracks, uploaded by default for my personal library. Hope you will appreciate the default playlist. Anyway, you can **drag and drop** your own music files (even folders in the Chrome browser) to be played immediately.



#### *Wiki How* Control Panel GUI

Clicking on *Open Controls*, the Control Panel GUI will be displayed. You can play with some audio or lights parameters, change the *wave lines* colors or tune new dimensions for the cubes/bars around the *Main Sphere* and see the immediate result of your changes (select the **DefaultPreset** or **BasicPreset** to restore the default configurations).

Also if you are curious to see the view from infinity, click/tap on `ZOOM-OUT` button (switch it back to stay with the camera in the *good* *zone*).

In the <u>top-left corner</u> of the controls you can save and select the current configurations/values of the GUI controller. If, playing around with the controls, you found an interesting setup for your visualization - save it - or make a screenshot. Also, I will be really happy to enjoy what you found. So, please share it with me. 

That's actually how I found, by chance,  ***The RocketPreset***  that you can select from the menu (when some music is playing).



### - Used libraries

>   <u>**REQUIREMENTS**</u>: **You can use «basic» WebGL or advanced libraries, such as [ThreeJS](http://threejs.org/) or [Babylon](http://babylonjs.com/) or others (in this case they must be approved).**

The project is based on  **[ThreeJS](http://threejs.org/)**  JavaScript 3D library (with a default WebGL renderer).

The project also makes use of other additional JavaScript libraries (installed from npm, except Wavesurfer.JS and the ID3 reader, which are kept in `public/vendor/`), like:

-   [Stats.JS](https://github.com/mrdoob/stats.js/)  -  Performance Monitor for JavaScript  ( *FPS* - # of rendered frames in the last second,  *MS* - time for one frame rendering, *MB* - allocated memory );
-   [dat.GUI](https://github.com/dataarts/dat.gui)  -  Lightweight controller library for JavaScript. Used for the application's GUI Control Panel design;
-   [Wavesurfer.JS](https://wavesurfer-js.org/)  -  a customizable audio waveform visualization, built on top of [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) and [HTML5 Canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API). Used for the <u>HTML5 audio player</u> core design and functionalities;
-   [id3.js](https://github.com/43081j/id3)  -  Javascript ID3 tag parser for audio files. Used by the <u>HTML5 audio player</u> to get the audio files metadata;



### - Models use Policy

>   **<u>REQUIREMENTS</u>**: **You can use models created with a modeler or found online. YOU CANNOT IMPORT ANIMATIONS**.

No models or animations were imported in this project.



### - Project Content

#### <u>--- **Hierarchical models** ---</u>

>   <u>**REQUIREMENTS**</u>: **Must include at least one <u>and</u> more complex of the model used in *<u>homework2</u>***.

Main objects included in the Project:


-   *The Main Sphere* hierarchical object (*one sphere + one cube per sphere face + set of lines (original design approach) + 2 smaller spheres with alpha textures*);

-   A set of particular *Particle Systems* with different properties that are composing the environment  where *The Main Sphere* is immersed (background); 



#### <u>--- **Lights, Textures and Materials** ---</u>

>   **<u>REQUIREMENTS</u>**: **At least one light, textures of different kinds (*color*, *normal*, *specular*, ... )**:

*The Main Sphere* is created with a  `THREE.MeshNormalMaterial()`  and the set of *Cubes* on it with a (shared) `THREE.MeshStandardMaterial()`  (using the `SphereGeometry()`  and  `BoxGeometry()`  *Three.JS*  geometries).

*The Particle Systems* are created as `THREE.Points()` objects with the `THREE.PointsMaterial()` . The single points are firstly created as `THREE.Vector3()` objects and added as vertices to a simple `THREE.Geometry()` (as many as the number of *The Particles Systems*).

*The Spiral Spheres* are two almost identical meshes created from two sphere geometries with an **alpha texture** (particular *alphaMap* settings ), animated by changing the texture offsets, are added to *The Main Sphere* hierarchical object with a **Point Light** inside each (*DoubleSide* *Rendering*  -  `THREE.MeshStandardMaterial()`) .



*The Wave Lines* (***time domain representation of the signal wave***) are generated  (and updated at render time) starting from the *Time Domain Data* array updated continuously by the *Analyser Node* of the *Web Audio API*. From this array is created a buffer with `THREE.Vector2()` points (we need just x-offset on the line and y-offset for the height), that is used to create `new THREE.SplineCurve()` that give us a smooth and round curve. For efficiency reasons the `SplineCurve` is not rendered, but we can sample a smaller set of points from it in order to create a simple `BasicMaterial` line with `THREE.Line()`. 



#### <u>--- **User Interaction** ---</u>

>   **<u>REQUIREMENTS</u>**: **Depends on your theme, as an example: *turn on/off lights*, *change viewpoint*, *configure colors*, *change difficulty*,** . . . 

-   The project has a Control Panel GUI, where some of the objects' properties can be modified, observing the immediate feedback ( around 15 different actions just on the Control Panel GUI);

- You can use your mouse and keyboard, the touchpad or touchscreen (depending on the device) to move the camera inside the scene;
- Obviously you can drag and drop in the project window new audio files to be played (even folders if on Chrome browser).



#### <u>--- **Animations** ---</u>

>   **<u>REQUIREMENTS</u>**: **Most objects should be animated, in particular the hierarchical models should perform animations that exploit their structure. ANIMATIONS CANNOT BE IMPORTED, should be implemented by you in javascript (WebGL, ThreeJS or other approved library)**.

-   NO imported animations;
-   The Particle Systems, each centered in the origin of *The Main Sphere*, perform simple smooth rotations;
-   Actions on different components of the hierarchical structure of *The Main Sphere* are performed in synchrony with the *audio dynamics* from the audio data obtained from the [Analyser Node](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode) of the Web Audio API audio context. The animations of these components are performed from different combinations of such actions (detailed explanation follows below).




## Technical Details

### The Audio Player

The Audio Player of the project is based on and inspired by a  *[Wavesurfer.JS](https://wavesurfer-js.org/)*  demo example that I adapted for my project. I chose this library because it's built on top of the  *[Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)*  that I needed for the visualization part of the project.

The player lives in `src/player/`:

-   `playlist.js`  -  the playlist state and the navigation rules (next, previous, shuffle, repeat), independent of the DOM;
-   `track-loader.js`  -  reads the ID3 tags of a file, loads the default playlist and handles drag and drop of files and folders;
-   `player-view.js`  -  everything that touches the player's HTML;
-   `player.js`  -  connects the three above to the Wavesurfer playback engine.

The changes I made to the original demo consist of:

-   Restyling some of the player components (see `src/styles/player.css`);

-   Added a new extra functionality to the player:

    -   The default songs list is downloaded from the hosting server, in order, one track at a time, so the first song starts playing as soon as it arrives (`loadDefaultTracks()` in `src/player/track-loader.js`):

        ```javascript
        export async function loadDefaultTracks(baseUrl, fileNames, onTrack) {
          for (const name of fileNames) {
            try {
              const response = await fetch(baseUrl + encodeURIComponent(name));
              if (!response.ok) throw new Error(`HTTP ${response.status}`);
              const file = new File([await response.blob()], name, { type: 'audio/mpeg' });
              onTrack(await readTrack(file));
            } catch (error) {
              console.warn(`Could not load "${name}":`, error);
            }
          }
        }
        ```

    -   Note that the loading process of drag and drop of the files is much faster due to their local storing and processing;

-   HTML content was modified in order to make space for the visualization canvas;



#### The Web Audio API use

We make use of the [Analyser Node](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode) of the Web Audio API context, taken from the *Wavesurfer* object of the Player and wrapped by `AudioAnalyser` (`src/audio/analyser.js`):

```javascript
// src/main.js
const analyser = new AudioAnalyser(player.analyserNode, { fftSize: AUDIO.fftSize });
// 'audioprocess' fires continuously as the audio plays.
player.on('audioprocess', () => analyser.update(settings.peakThreshold, settings.peakDecay));
```

The FFT (Fast Fourier Transform) algorithm is used for the discrete Frequency Domain Data (`fft`). The Time Domain Data (`tdd`) comes directly from the *analyser*, and the `peaks` array, which smoothly follows the frequency variations in time and drives the cubes, is updated from `fft` (`updatePeaks()` in `src/audio/peaks.js`). So, on frame render time we can update the scene (see the sections below).

```javascript
// src/audio/analyser.js
constructor(node, { fftSize }) {
  this.node = node;
  // One FFT of `fftSize` per input channel (an AnalyserNode has 2 channels by default).
  node.fftSize = fftSize * node.channelCount;

  this.fft = new Uint8Array(node.frequencyBinCount);
  this.tdd = new Uint8Array(node.fftSize);
  this.peaks = new Float32Array(fftSize);
}

update(peakThreshold, peakDecay) {
  this.node.getByteFrequencyData(this.fft);
  this.node.getByteTimeDomainData(this.tdd);
  updatePeaks(this.peaks, this.fft, peakThreshold, peakDecay);
}
```

The `smoothingTimeConstant` of the analyser (FFT time averaging, 0 meaning no averaging) is set from the *Control Panel GUI*.



### The Wave Lines

*The Wave Lines* (***time domain representation of the signal wave***) are generated  (and updated at render time) starting from the *Time Domain Data* array updated continuously by the *Analyser Node* of the *Web Audio API*. From this array is created a buffer with `THREE.Vector2()` points (we need just x-offset on the line and y-offset for the height), that is used to create `new THREE.SplineCurve()` that give us a smooth and round curve. For efficiency reasons the `SplineCurve` is not rendered, but we can sample a smaller set of points from it in order to create a simple `BasicMaterial` line. Much more efficient computationally. All the lines share the same shape, so the curve is computed once per frame and copied into each line (`src/visualizer/wave-lines.js`):

```javascript
#samplePoints(heightAt) {
  const { pickRate, sampleRate } = WAVES;
  const sampleCount = this.sampleCount;
  const deltaX = ((2 * SPHERE.radius - 1.5 * SPIRAL_SPHERES.radius) / sampleCount) * pickRate;

  const controlPoints = [];
  let x = -SPHERE.radius + (1.5 / 2) * SPIRAL_SPHERES.radius;
  for (let i = sampleCount - 1; i >= 0; i -= pickRate) {
    controlPoints.push(new THREE.Vector2(x, heightAt(i)));
    x += deltaX;
  }

  // Resampling keeps the line smooth while drawing far fewer points than the spline.
  return new THREE.SplineCurve(controlPoints).getPoints(sampleCount * sampleRate);
}
```

Each line is then rotated by an angle, uniformly over a (2*PI) period, around the axis of the *Main Sphere*.



### The Spiral Spheres

The two spheres are added to the poles of the *Main Sphere* and are connected to each other with the *Wave Lines* (`src/visualizer/spiral-spheres.js`). The spheres have an alpha texture applied from an alpha map image:

```javascript
const alphaMap = new THREE.TextureLoader().load(stripesTextureUrl);
alphaMap.magFilter = THREE.NearestFilter;
alphaMap.wrapT = THREE.RepeatWrapping;
alphaMap.repeat.y = 1;
```

The material is a `THREE.MeshStandardMaterial()` with double side rendering enabled and transparent properties set to true:

```javascript
this.material = new THREE.MeshStandardMaterial({
  side: settings.spiralSide,
  color: 0x000000,
  transparent: true,
  alphaTest: 0.5,
  alphaMap,
});
```

Note that the Material's  `.side`  property can be updated asynchronously by the Control Panel GUI (default is set to `DoubleSide`).

The two spheres are added to the main sphere as follows:

```javascript
this.north = new THREE.Mesh(geometry, this.material);
// The clone shares geometry and material, so both spheres animate together.
this.south = this.north.clone();

parent.add(this.north);
parent.add(this.south);
```

Note how to create the second sphere, which is identical to the first, by using the  `.clone()`  function of the Three.JS meshes.



### The Renderer and The Animations

The renderer, the camera, the controls and the animation loop live in `src/visualizer/visualizer.js`:

```javascript
this.camera.position.z = NO_PARTICLE_SPACE; // move backward

this.renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  depth: true,
  powerPreference: 'high-performance',
});
this.renderer.setPixelRatio(window.devicePixelRatio);
this.renderer.setSize(window.innerWidth, window.innerHeight);
```

On each frame the visualizer updates the objects' properties and positions in the scene, taking the passed time into consideration, under certain conditions (audio data availability). The cubes'  `scale`  properties follow the `fft`  array data content (Frequency Domain Data after the Fast Fourier Transform algorithm was applied), its `peaks` envelope and the coefficients updated by the user in the *Control Panel GUI*.

Note that some of the properties are updated outside the render loop when some events occur. This is the case of the  *Control Panel GUI*  components, which edit the settings object (`src/settings.js`) that the rest of the app reads.

The renderer also updates the *Spiral Spheres'* texture offset and the position of their lights based on the average of the `tdd` array, scaled by the *Bounce Speed* setting (`0.23` by default). In this way we have a bouncing vibration animation of the *Spiral Spheres* and of the corresponding two point lights added to them.

The *Particle Systems* and the *Main Sphere* are animated also by updating their  `rotation`  properties using the *cos()* and *sin()*  functions, combined with the  `time` variable  and  using the loop index to make different *Particles Systems* behave differently.

To get the foggy effect of the particles in the background of the scene a `THREE.FogExp2()` [fog](https://threejs.org/docs/#api/en/scenes/FogExp2) was added to the scene. Note that just particles are affected by the fog.

```javascript
this.scene.fog = new THREE.FogExp2(FOG.color, FOG.density); // (0x000000, 0.00075)
//            .   .   .
const material = new THREE.PointsMaterial({ size, sizeAttenuation: true });
```

Note that the fog  `density`  and  `sizeAttenuation`  properties are correlated.

Note also that the  `alpha`  property of the renderer is set to  `false`. This gives a black background in the scene and limits some light effects.

Also, setting the  `antialias`  to  `true`  enables **antialiasing**, that is crucial for the final result quality of the visualizations.

The camera movement in the scene is managed by the famous Three.JS  ***OrbitControls***   object;

The  `smoothingTimeConstant`  parameter of the  `analyser`  object  can be updated asynchronously in the *Control Panel GUI*  and  it is responsible for how responsive the  `fft`  is  (current `fft` overlapped in average with the latest ones)  -  smooth frequency variation in time.




---

## Demo


>   [Web Demo ](https://sapienzainteractivegraphicscourse.github.io/finalproject-johnnymd_ig_project_eq/)

The source code is well commented. So for further details about the implementation consult the source code.

Also a good view about the development process could be seen in the commit trace.

For any questions, please, contact me.
