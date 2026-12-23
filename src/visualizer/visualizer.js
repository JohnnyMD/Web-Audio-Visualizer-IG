/**
 * @fileoverview The Three.js renderer, camera, controls and render loop.
 */

import Stats from 'stats.js';
import * as THREE from 'three';
import { CAMERA, CONTROLS, FOG, NO_PARTICLE_SPACE } from '../config.js';
import { PausableClock } from '../utils/pausable-clock.js';
import { CenterZoomControls } from './center-zoom-controls.js';
import { MainSphere } from './main-sphere.js';
import { Particles } from './particles.js';
import { SpiralSpheres } from './spiral-spheres.js';
import { WaveLines } from './wave-lines.js';

/** @typedef {import('../audio/analyser.js').AudioAnalyser} AudioAnalyser */
/** @typedef {import('../settings.js').Settings} Settings */

// The colors were picked on three.js r107, which had no color management.
THREE.ColorManagement.enabled = false;

/**
 * Owns the Three.js renderer, camera, controls and scene, and drives every
 * scene element from the audio analyser once per animation frame.
 */
export class Visualizer {
  /**
   * @param {!HTMLElement} container The element that receives the canvas.
   * @param {!Object} deps The visualizer's dependencies.
   * @param {!AudioAnalyser} deps.analyser The audio data to visualize.
   * @param {!Settings} deps.settings The settings, read every frame.
   */
  constructor(container, { analyser, settings }) {
    this.analyser = analyser;
    this.settings = settings;

    /**
     * Drives the slow turning of the sphere and the particles, which doesn't
     * follow the music. It stops while the system asks for reduced motion.
     * @const {!PausableClock}
     */
    this.clock = new PausableClock();
    /** @const {!MediaQueryList} */
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.camera = new THREE.PerspectiveCamera(
      CAMERA.fov,
      window.innerWidth / window.innerHeight,
      CAMERA.near,
      CAMERA.far,
    );
    this.camera.position.z = NO_PARTICLE_SPACE;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      depth: true,
      powerPreference: 'high-performance',
    });
    // The colors were picked without color management (three.js r107):
    // keep them as plain sRGB values, written to the canvas unconverted.
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(FOG.color, FOG.density);

    this.controls = new CenterZoomControls(
      this.camera,
      this.renderer.domElement,
      CONTROLS.zoomOffset,
    );
    this.controls.target.set(0, 0, 0);
    this.controls.enableZoom = true;
    this.controls.minDistance = CONTROLS.minDistance;
    this.controls.maxDistance = NO_PARTICLE_SPACE;
    this.controls.zoomSpeed = CONTROLS.zoomSpeed;
    this.controls.autoRotate = false;
    this.controls.update();

    this.stats = new Stats();
    this.stats.showPanel(0); // 0: fps, 1: ms, 2: mb
    this.stats.dom.style.top = '3px';
    this.stats.dom.style.left = '1px';
    document.body.appendChild(this.stats.dom);

    // Creation order matters for the render order of transparent objects.
    this.mainSphere = new MainSphere();
    this.scene.add(this.mainSphere.object);

    this.particles = new Particles();
    this.particles.addTo(this.scene);

    this.spiralSpheres = new SpiralSpheres(this.mainSphere.object, settings);

    this.waveLines = new WaveLines(analyser.tdd.length, settings.waveColor);
    for (const line of this.waveLines.lines) this.mainSphere.object.add(line);

    window.addEventListener('resize', () => this.#resize());
  }

  /**
   * Starts the render loop. It stops while the page is hidden, such as in a
   * background tab, and starts again when the page is shown.
   */
  start() {
    const loop = () => this.#frame();
    this.renderer.setAnimationLoop(loop);
    document.addEventListener('visibilitychange', () => {
      this.renderer.setAnimationLoop(document.hidden ? null : loop);
    });
  }

  /**
   * Pushes the settings that aren't read every frame into the scene.
   *
   * @param {!Settings} settings The current settings.
   */
  applySettings(settings) {
    this.spiralSpheres.applySettings(settings);
    this.waveLines.setColor(settings.waveColor);
  }

  /**
   * Switches between the default zoom-out limit and no limit. Restoring the
   * limit moves the camera back in if it is farther away.
   */
  toggleZoomOut() {
    const { controls, camera } = this;
    controls.maxDistance = controls.maxDistance === Infinity ? NO_PARTICLE_SPACE : Infinity;
    if (
      controls.maxDistance === NO_PARTICLE_SPACE &&
      Math.abs(camera.position.z) > NO_PARTICLE_SPACE
    ) {
      camera.position.z = NO_PARTICLE_SPACE;
    }
  }

  /** Moves the camera back to its start distance and restores the zoom-out limit. */
  resetCamera() {
    this.controls.maxDistance = NO_PARTICLE_SPACE;
    this.camera.position.z = NO_PARTICLE_SPACE;
    this.controls.update();
  }

  /** Renders one frame, updating every scene element from the audio data. */
  #frame() {
    const { analyser, settings } = this;
    const time = this.clock.read(Date.now() * 0.001, this.reducedMotion.matches);
    let tddAverage = 1.0;

    this.mainSphere.updateBars(analyser.peaks, analyser.fft, settings);

    if (analyser.hasData) {
      tddAverage = analyser.timeDomainAverage();
      this.waveLines.update(analyser.tdd);
    }

    this.spiralSpheres.update(settings.bounceSpeed * tddAverage);
    this.mainSphere.update(time);
    this.particles.update(time);

    this.renderer.render(this.scene, this.camera);
    this.stats.update();
  }

  /** Fits the camera and the renderer to the window. */
  #resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
}
