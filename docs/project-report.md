# Project report (2019)

> Interactive Graphics  -  Final Project  -  La Sapienza - University of Rome

This is the report submitted for the course in 2019, kept for reference. Links and file references point to the current code, and statements that are no longer accurate were corrected. How to use the app is described in the [user guide](user-guide.md), and how it works in the [technical details](technical-details.md).

## Project requirements

### - The Project Manager

> <u>**REQUIREMENTS**</u>: **Can be done in groups of 1 to 4 persons.**

One person (just me).

### - The Story  -  The Project Theme

This project consists of building a *[Three.JS](http://threejs.org/)* based **Audio Visualizer**, like those of modern media player applications, to be integrated in a music player built on top of the *[Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)*.

The idea has its roots deep in my childhood, when I was exploring the digital world on my first desktop computer, when for the first time I was looking through the visualizations of my media player, wondering and curious about how it works and how they build that.

And here we are... Now I have (hope almost) all the ingredients to build a good one, by myself. About the power, design and functionalities of the current audio standard for the web - *Web Audio API* - I had recently read in some interesting articles on *[Medium](https://medium.com/)*. I wanted to build something that I could use in the future, something practical, not just a 3D visualization. So, the intent was to create a web audio player running on the browser (nowadays almost all the computers have a browser), a good one, where you can easily **drag and play** your music, enjoying the nice visualization born in your mind and created with passion.

Ok... that was the dream. Now it's true!

[Enjoy the music](https://johnnymd.github.io/Web-Audio-Visualizer-IG)!

#### Supported Browsers

The project was designed to run with good performance on the **Chrome** browser, but also has good performance on other browsers.

During the development the project was tested and developed with the Chrome browser (sometimes tested also on Firefox browser) (`50-60 FPS`).

Final version tested successfully on both Chrome and Firefox browsers on local server.

Instead, online, on GitHub pages, there is a drop in FPS for the Firefox browser (`25-30 FPS`).

<u>SW Versions</u> (2019):

- **Chrome** **77.0.3865.90 (64-bit)** (on Windows PC) and **Chrome 77.0.3865.92** (64-bit) (on Android smartphone);

- **Firefox 69.0.1 (64 bit)** (*Quantum*) (on Windows PC);

> So, please, try it on Chrome browser for a better experience.

The 2026 restructure was checked in a current version of Chrome.

### - Used libraries

> <u>**REQUIREMENTS**</u>: **You can use «basic» WebGL or advanced libraries, such as [ThreeJS](http://threejs.org/) or [Babylon](http://babylonjs.com/) or others (in this case they must be approved).**

The project is based on **[ThreeJS](http://threejs.org/)** JavaScript 3D library (r107 in 2019, r187 since 2026, with a default WebGL renderer).

The project also makes use of other additional JavaScript libraries (installed from npm, except the ID3 reader, which is kept in `public/vendor/`), like:

- [Stats.JS](https://github.com/mrdoob/stats.js/)  -  Performance Monitor for JavaScript (*FPS* - # of rendered frames in the last second, *MS* - time for one frame rendering, *MB* - allocated memory);
- [dat.GUI](https://github.com/dataarts/dat.gui)  -  Lightweight controller library for JavaScript. Used for the application's GUI Control Panel design;
- [Wavesurfer.JS](https://wavesurfer-js.org/) (1.0.16 in 2019, 6.6 since 2026)  -  a customizable audio waveform visualization, built on top of [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) and [HTML5 Canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API). Used for the <u>HTML5 audio player</u> core design and functionalities;
- [id3.js](https://github.com/43081j/id3)  -  JavaScript ID3 tag parser for audio files. Used by the <u>HTML5 audio player</u> to get the audio files metadata.

### - Models use Policy

> **<u>REQUIREMENTS</u>**: **You can use models created with a modeler or found online. YOU CANNOT IMPORT ANIMATIONS**.

No models or animations were imported in this project.

### - Project Content

#### <u>--- **Hierarchical models** ---</u>

> <u>**REQUIREMENTS**</u>: **Must include at least one <u>and</u> more complex of the model used in *<u>homework2</u>***.

Main objects included in the Project:

- *The Main Sphere* hierarchical object (*one sphere + one cube per sphere face (1,008) + set of lines (original design approach) + 2 smaller spheres with alpha textures*);

- A set of particular *Particle Systems* with different properties that are composing the environment where *The Main Sphere* is immersed (background).

#### <u>--- **Lights, Textures and Materials** ---</u>

> **<u>REQUIREMENTS</u>**: **At least one light, textures of different kinds (*color*, *normal*, *specular*, ...)**:

*The Main Sphere* is created with a `THREE.MeshNormalMaterial()` and the set of *Cubes* on it with a (shared) `THREE.MeshStandardMaterial()` (using the `SphereGeometry()` and `BoxGeometry()` *Three.JS* geometries).

*The Particle Systems* are created as `THREE.Points()` objects with the `THREE.PointsMaterial()`. The single points are firstly created as `THREE.Vector3()` objects and added as vertices to a simple `THREE.BufferGeometry()`, shared by all the *Particle Systems*, which differ by their color and size.

*The Spiral Spheres* are two almost identical meshes created from two sphere geometries with an **alpha texture** (particular *alphaMap* settings), animated by changing the texture offsets, are added to *The Main Sphere* hierarchical object with a **Point Light** inside each (*DoubleSide* *Rendering*  -  `THREE.MeshStandardMaterial()`).

*The Wave Lines* (***time domain representation of the signal wave***) are generated (and updated at render time) starting from the *Time Domain Data* array updated continuously by the *Analyser Node* of the *Web Audio API*. From this array is created a buffer with `THREE.Vector2()` points (we need just x-offset on the line and y-offset for the height), that is used to create `new THREE.SplineCurve()` that give us a smooth and round curve. For efficiency reasons the `SplineCurve` is not rendered, but we can sample a smaller set of points from it in order to create a simple `THREE.LineBasicMaterial()` line with `THREE.Line()`.

#### <u>--- **User Interaction** ---</u>

> **<u>REQUIREMENTS</u>**: **Depends on your theme, as an example: *turn on/off lights*, *change viewpoint*, *configure colors*, *change difficulty*,** . . .

- The project has a Control Panel GUI, where some of the objects' properties can be modified, observing the immediate feedback (17 controls plus saved presets, just on the Control Panel GUI);
- You can use your mouse and keyboard, the touchpad or touchscreen (depending on the device) to move the camera inside the scene;
- Obviously you can drag and drop in the project window new audio files to be played (even whole folders);
- Keyboard shortcuts toggle the playlist (`P`), close the panels (`Esc`) and pick a random wave color (`1`).

#### <u>--- **Animations** ---</u>

> **<u>REQUIREMENTS</u>**: **Most objects should be animated, in particular the hierarchical models should perform animations that exploit their structure. ANIMATIONS CANNOT BE IMPORTED, should be implemented by you in javascript (WebGL, ThreeJS or other approved library)**.

- NO imported animations;
- The Particle Systems, each centered in the origin of *The Main Sphere*, perform simple smooth rotations;
- Actions on different components of the hierarchical structure of *The Main Sphere* are performed in synchrony with the *audio dynamics* from the audio data obtained from the [Analyser Node](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode) of the Web Audio API audio context. The animations of these components are performed from different combinations of such actions (detailed explanation in the [technical details](technical-details.md)).

---

The source code is well commented. So for further details about the implementation consult the source code.

Also a good view about the development process could be seen in the commit trace.

For any questions, please, contact me.
