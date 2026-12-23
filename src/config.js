/**
 * @fileoverview The static configuration of the scene, the audio analysis
 * and the player. The parameters the user can tune at runtime live in
 * `settings.js` instead.
 */

import { LOCAL_TRACKS } from 'virtual:local-audio';

/** The main (invisible) sphere that carries the bars, the wave lines and the spiral spheres. */
export const SPHERE = {
  radius: 100,
  widthSegments: 8,
  heightSegments: 64,
};

/**
 * Half-size of the empty cube around the origin where no particle is placed.
 * It is also the initial camera distance and the default maximum zoom-out.
 */
export const NO_PARTICLE_SPACE = 0.7 * 540;

/** The perspective camera: vertical field of view in degrees, near and far planes. */
export const CAMERA = {
  fov: 65,
  near: 0.1,
  far: 10000,
};

/** The black exponential fog. Only the particles are affected by it. */
export const FOG = {
  color: 0x000000,
  density: 0.00075,
};

/** The `OrbitControls` options. */
export const CONTROLS = {
  zoomSpeed: 0.55,
  /**
   * The closest the camera gets to the target: practically the center, for
   * the view from inside. Not 0, where the camera would have no direction
   * to orbit along.
   */
  minDistance: 1,
  /**
   * How far behind the target each zoom step's scaling starts from (see
   * `zoomedDistance()`). One sphere radius keeps steps near the center
   * about as big as at the sphere's surface.
   */
  zoomOffset: SPHERE.radius,
};

/**
 * `MeshStandardMaterial` defaults of three.js r107, which the scene was tuned with
 * (current three.js defaults to roughness 1 and metalness 0).
 */
export const STANDARD_MATERIAL = {
  roughness: 0.5,
  metalness: 0.5,
};

/** The bars ("cubes") placed on every face of the main sphere. */
export const BARS = {
  size: 8,
  /** Box dimensions at construction time, as multiples of `size`. */
  dimensions: { x: 1.6, y: 0.5, z: 0.85 },
  opacity: 0.74,
  /** Each face centroid is pushed this far away from the origin on every axis (before / 3). */
  centroidOffset: 5,
  /** How much smaller the bars get near the poles of the sphere. */
  poleShrink: 0.7,
};

/** The two alpha-textured spheres at the poles of the main sphere, each holding a point light. */
export const SPIRAL_SPHERES = {
  radius: 16,
  widthSegments: 64,
  heightSegments: 64,
  /**
   * The scene was tuned with three.js r107 "legacy" lights: no distance falloff
   * and irradiance multiplied by PI. Current three.js reproduces that with
   * `decay = 0` and the intensity multiplied by this factor.
   */
  legacyIntensityScale: Math.PI,
};

/** Spline lines drawing the time-domain waveform between the two poles. */
export const WAVES = {
  count: SPHERE.widthSegments + 3,
  /** Use every `pickRate`-th time-domain sample as a spline control point. */
  pickRate: 32,
  /** Number of points sampled from the spline per time-domain sample. */
  sampleRate: 0.04,
};

/**
 * The background star field: points shared by several point systems, each
 * with its own color and size.
 */
export const PARTICLES = {
  /** The number of points. */
  count: 1600,
  /** The points lie within this distance of the origin on every axis. */
  spaceRange: 1000,
  systems: [
    { color: 0xa31621, size: 3.05 }, // red
    { color: 0x3cb371, size: 3.15 }, // green
    { color: 0x235686, size: 3.55 }, // blue
    { color: 0xfefefe, size: 2.7 }, // white
    { color: 0xa31621, size: 2.05 }, // red
    { color: 0x3cb371, size: 2.25 }, // green
    { color: 0x235686, size: 2.65 }, // blue
  ],
};

/** The audio analysis options, passed to `AudioAnalyser`. */
export const AUDIO = {
  /**
   * The FFT size per channel: one frequency bin for each bar on the sphere.
   * The analyser's `fftSize` is this value times the channel count.
   */
  fftSize: 2 * SPHERE.widthSegments * 2 * SPHERE.heightSegments,
  /**
   * The peak decay setting is a factor per step of this many steps per second:
   * the cadence of the 256-sample audio blocks of wavesurfer.js 1.0.16, which
   * the presets were tuned with (44,100 Hz / 256).
   */
  peakDecayStepsPerSecond: 44100 / 256,
  /** The longest gap between two analyser updates that the peaks decay over, in seconds. */
  maxPeakDecayInterval: 0.1,
};

/** The wavesurfer.js options of the waveform strip. */
export const WAVESURFER = {
  cursorColor: '#aaa',
  cursorWidth: 1,
  height: 30,
  waveColor: '#588efb',
  progressColor: '#f043a4',
  /** Redraw the waveform when the window is resized. */
  responsive: true,
};

/**
 * The audio files in the git-ignored `local-audio/` folder, in name order.
 * Only the dev server fills it (see `vite.config.js`); elsewhere it is empty.
 */
const useLocalAudio = LOCAL_TRACKS.length > 0;

/**
 * The URL of the default playlist folder: `public/audio/`, or `local-audio/`
 * on the dev server when it holds audio files.
 */
export const AUDIO_DIR = `${import.meta.env.BASE_URL}${useLocalAudio ? 'local-audio' : 'audio'}/`;

/**
 * The deployed playlist: MP3 files in `public/audio/`, loaded in this order.
 * Each one needs a row in `public/audio/CREDITS.md`.
 */
const PUBLIC_TRACKS = [
  'Broke For Free - Night Owl.mp3', // mellow electronic, steady beat: a gentle start
  'JMHBM - 11 MPH.mp3', // energy rises
  'Punk Rock Opera - The Road.mp3', // the loudest: peak early, while people are watching
  'Ketsa - Sovereignty.mp3', // a groove after the peak
  'HoliznaCC0 - House Of The Rising Sun.mp3', // the longest (5:06); by now it downloads in the background
  'Ketsa - Crackle and Pop.mp3', // Ketsa again, split up so it doesn't repeat back to back
  'Kevin MacLeod - Slow Burn.mp3', // blues: winding down
  'The Kyoto Connection - Hachiko (The Faithtful Dog).mp3', // soft indie
  'Jason Shaw - RUNNING WATERS.mp3', // acoustic: calm ending
];

/** The default playlist: the local tracks if there are any, else the deployed ones. */
export const DEFAULT_TRACKS = useLocalAudio ? LOCAL_TRACKS : PUBLIC_TRACKS;
