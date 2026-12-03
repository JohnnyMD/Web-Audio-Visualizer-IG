# Technical details

How the audio player and the audio analysis drive the 3D scene. For how the modules are organized, see the [development guide](development.md).

## The audio player

The Audio Player of the project is based on and inspired by a *[Wavesurfer.JS](https://wavesurfer-js.org/)* demo example that I adapted for my project. I chose this library because it's built on top of the *[Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)* that I needed for the visualization part of the project.

The player lives in [`src/player/`](../src/player/):

- `playlist.js`  -  the playlist state and the navigation rules (next, previous, shuffle, repeat), independent of the DOM;
- `track-loader.js`  -  checks the audio format of a file, reads its ID3 tags (MP3) or guesses them from the file name, loads the default playlist and handles drag and drop of files and folders;
- `player-view.js`  -  everything that touches the player's HTML;
- `player.js`  -  connects the three above to the Wavesurfer playback engine.

The changes I made to the original demo consist of:

- Restyling some of the player components (see [`src/styles/player.css`](../src/styles/player.css));

- Added a new extra functionality to the player:

  - The default songs list is downloaded from the hosting server, in order, one track at a time, so the first song starts playing as soon as it arrives (`loadDefaultTracks()` in [`src/player/track-loader.js`](../src/player/track-loader.js)):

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

  - Note that the loading process of drag and drop of the files is much faster due to their local storing and processing;

- HTML content was modified in order to make space for the visualization canvas.

## The Web Audio API

We make use of the [Analyser Node](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode) of the Web Audio API context, taken from the *Wavesurfer* object of the Player and wrapped by `AudioAnalyser` ([`src/audio/analyser.js`](../src/audio/analyser.js)):

```javascript
// src/main.js
const analyser = new AudioAnalyser(player.analyserNode, AUDIO);
// 'audioprocess' fires once per animation frame while a track plays. The
// peaks decay by the time since the previous update, capped so that resuming
// after a pause doesn't drop them at once.
let lastUpdate = performance.now();
player.on('audioprocess', () => {
  const now = performance.now();
  const elapsed = Math.min((now - lastUpdate) / 1000, AUDIO.maxPeakDecayInterval);
  lastUpdate = now;
  analyser.update(settings.peakThreshold, settings.peakDecay, elapsed);
});
```

The FFT (Fast Fourier Transform) algorithm is used for the discrete Frequency Domain Data (`fft`). The Time Domain Data (`tdd`) comes directly from the *analyser*. So, on frame render time we can update the scene (see the sections below).

```javascript
// src/audio/analyser.js
constructor(node, { fftSize, peakDecayStepsPerSecond }) {
  this.node = node;
  this.peakDecayStepsPerSecond = peakDecayStepsPerSecond;
  // One FFT of `fftSize` per input channel (an AnalyserNode has 2 channels by default).
  node.fftSize = fftSize * node.channelCount;

  this.fft = new Uint8Array(node.frequencyBinCount);
  this.tdd = new Uint8Array(node.fftSize);
  this.peaks = new Float32Array(fftSize);
}

update(peakThreshold, peakDecay, elapsed) {
  this.node.getByteFrequencyData(this.fft);
  this.node.getByteTimeDomainData(this.tdd);
  const decay = decayOver(peakDecay, elapsed, this.peakDecayStepsPerSecond);
  updatePeaks(this.peaks, this.fft, peakThreshold, decay);
}
```

The `peaks` array is an envelope that follows the frequency variations in time, and drives the cubes together with `fft`. On every update, each bin either takes the new FFT value or decays ([`src/audio/peaks.js`](../src/audio/peaks.js)):

```javascript
if (peaks[i] < fft[i] + threshold) {
  peaks[i] = fft[i];
} else {
  peaks[i] *= decay;
}
```

`threshold` and `decay` are the *PeaksThresholdUpdate* and *PeaksDecreasingRate* controls. With a negative threshold the FFT value needs a clear jump above the peak to replace it, and a decay of 1 never lowers the peak.

*PeaksDecreasingRate* is a factor per step of 1/172 s: the presets were tuned in 2019 with wavesurfer.js 1.0.16, which reported audio every 256 samples (about 172 times a second at 44.1 kHz). The analyser now updates once per frame, so `decayOver()` raises the factor to the number of steps that fit in the elapsed time. The bars fall back at the same speed at 60 Hz, 144 Hz or any other frame rate.

The `smoothingTimeConstant` of the analyser (FFT time averaging, 0 meaning no averaging) is set from the *Control Panel GUI*.

## The main sphere and the cubes

*The Main Sphere* is a `THREE.SphereGeometry()` with 8 width and 64 height segments, drawn with an almost invisible `THREE.MeshNormalMaterial()` (opacity 0.001). It carries one cube (bar) on each of its 1,008 faces ([`src/visualizer/main-sphere.js`](../src/visualizer/main-sphere.js)):

- each cube sits at the centroid of its face, pushed slightly outwards, and faces the center of the sphere (`lookAt()`);
- the cubes near the poles are smaller, down to about 30% of the size at the equator (`barPlacement()` in [`src/visualizer/bar-layout.js`](../src/visualizer/bar-layout.js));
- all 1,008 cubes share one `BoxGeometry()` and one `THREE.MeshStandardMaterial()`, lit by the two point lights of the spiral spheres.

On every frame, cube `i` is scaled from FFT bin `i`. Its height follows the current FFT value relative to its peak, plus the *cubeScale* coefficients from the Control Panel GUI:

```javascript
bar.scale.z = base + barScaleZ + (peak ? 1 + 3 * (fft[bin] / peak) : 0);
bar.scale.y = base + barScaleY;
bar.scale.x = base + barScaleX;
```

## The wave lines

*The Wave Lines* (***time domain representation of the signal wave***) are generated (and updated at render time) starting from the *Time Domain Data* array updated continuously by the *Analyser Node* of the *Web Audio API*. From this array is created a buffer with `THREE.Vector2()` points (we need just x-offset on the line and y-offset for the height), that is used to create `new THREE.SplineCurve()` that give us a smooth and round curve. For efficiency reasons the `SplineCurve` is not rendered, but we can sample a smaller set of points from it in order to create a simple `THREE.LineBasicMaterial()` line. Much more efficient computationally. All the lines share the same shape, so the curve is computed once per frame and copied into each line ([`src/visualizer/wave-lines.js`](../src/visualizer/wave-lines.js)):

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

There are 11 lines. Each one is then rotated by an angle, uniformly over a (2*PI) period, around the axis of the *Main Sphere*.

## The spiral spheres

The two spheres are added to the poles of the *Main Sphere* and are connected to each other with the *Wave Lines* ([`src/visualizer/spiral-spheres.js`](../src/visualizer/spiral-spheres.js)). The spheres have an alpha texture applied from an alpha map image:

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

Note that the Material's `.side` property can be updated asynchronously by the Control Panel GUI (default is set to `DoubleSide`). The side is compiled into the shader, so changing it also sets `material.needsUpdate`.

The two spheres are added to the main sphere as follows:

```javascript
this.north = new THREE.Mesh(geometry, this.material);
// The clone shares geometry and material, so both spheres animate together.
this.south = this.north.clone();

parent.add(this.north);
parent.add(this.south);
```

Note how to create the second sphere, which is identical to the first, by using the `.clone()` function of the Three.JS meshes. Each sphere also holds a `THREE.PointLight()`.

## The renderer and the animations

The renderer, the camera, the controls and the animation loop live in [`src/visualizer/visualizer.js`](../src/visualizer/visualizer.js):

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

On each frame the visualizer updates the objects' properties and positions in the scene, taking the passed time into consideration, under certain conditions (audio data availability). The cubes' `scale` properties follow the `fft` array data content and its `peaks` envelope (see [The main sphere and the cubes](#the-main-sphere-and-the-cubes)).

Note that some of the properties are updated outside the render loop when some events occur. This is the case of the *Control Panel GUI* components, which edit the settings object ([`src/settings.js`](../src/settings.js)) that the rest of the app reads.

The renderer also updates the *Spiral Spheres'* texture offset and the position of their lights based on the average of the `tdd` array, scaled by the *Bounce Speed* setting (`0.23` by default). In this way we have a bouncing vibration animation of the *Spiral Spheres* and of the corresponding two point lights added to them.

The *Particle Systems* and the *Main Sphere* are animated also by updating their `rotation` properties using the *cos()* and *sin()* functions, combined with the `time` variable and using the loop index to make different *Particles Systems* behave differently.

To get the foggy effect of the particles in the background of the scene a `THREE.FogExp2()` [fog](https://threejs.org/docs/#api/en/scenes/FogExp2) was added to the scene. The fog is meant for the particles: the cubes opt out of it (`fog: false`), and the main sphere's `MeshNormalMaterial` doesn't use fog.

```javascript
this.scene.fog = new THREE.FogExp2(FOG.color, FOG.density); // (0x000000, 0.00075)
//            .   .   .
const material = new THREE.PointsMaterial({ size, sizeAttenuation: true });
```

Note that the fog `density` and `sizeAttenuation` properties are correlated.

Note also that the `alpha` property of the renderer is set to `false`. This gives a black background in the scene and limits some light effects.

Also, setting the `antialias` to `true` enables **antialiasing**, that is crucial for the final result quality of the visualizations.

The camera movement in the scene is managed by the famous Three.JS ***OrbitControls*** object.

The `smoothingTimeConstant` parameter of the `analyser` object can be updated asynchronously in the *Control Panel GUI* and it is responsible for how responsive the `fft` is (current `fft` overlapped in average with the latest ones)  -  smooth frequency variation in time.
