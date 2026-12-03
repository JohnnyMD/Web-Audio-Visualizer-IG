/**
 * @fileoverview The main sphere and its bars.
 */

import * as THREE from 'three';
import { BARS, SPHERE, STANDARD_MATERIAL } from '../config.js';
import { barPlacement, geometryFaces } from './bar-layout.js';

/** @typedef {import('../settings.js').Settings} Settings */

/**
 * The (nearly invisible) main sphere with one bar on each of its faces.
 * Every other scene element that moves with the sphere is added as its child.
 */
export class MainSphere {
  constructor() {
    /**
     * The sphere, the root of the hierarchy.
     * @const {!THREE.Mesh}
     */
    this.object = new THREE.Mesh(
      new THREE.SphereGeometry(SPHERE.radius, SPHERE.widthSegments, SPHERE.heightSegments),
      new THREE.MeshNormalMaterial({
        transparent: true,
        flatShading: true,
        opacity: 0.001,
      }),
    );

    /**
     * The bars, one per face, in face order.
     * @const {!Array<!THREE.Mesh>}
     */
    this.bars = this.#createBars();
  }

  /**
   * Creates one bar on each face of the sphere, all sharing one geometry and
   * one material.
   *
   * @return {!Array<!THREE.Mesh>} The bars, in face order.
   */
  #createBars() {
    const { size, dimensions } = BARS;

    // All bars share one geometry and one material.
    const geometry = new THREE.BoxGeometry(
      dimensions.x * size,
      dimensions.y * size,
      dimensions.z * size,
    );
    // Move the base of the box to its origin so that scaling grows it outwards.
    geometry.translate(0, 0, -size / 2);

    const material = new THREE.MeshStandardMaterial({
      ...STANDARD_MATERIAL,
      flatShading: true,
      transparent: true,
      opacity: BARS.opacity,
      fog: false,
    });

    const origin = this.object.position;

    return geometryFaces(this.object.geometry).map(([a, b, c]) => {
      const { position, baseScale } = barPlacement(a, b, c, {
        radius: SPHERE.radius,
        offset: BARS.centroidOffset,
        poleShrink: BARS.poleShrink,
      });

      const bar = new THREE.Mesh(geometry, material);
      bar.position.set(position.x, position.y, position.z);
      bar.scale.setScalar(baseScale);
      bar.userData.baseScale = baseScale;
      // Orient before parenting: lookAt() accounts for the parent's rotation.
      bar.lookAt(origin);

      this.object.add(bar);
      return bar;
    });
  }

  /**
   * Scales each bar from the frequency data. Bar `i` follows FFT bin `i`.
   *
   * @param {!Float32Array} peaks The peak envelope.
   * @param {!Uint8Array} fft The current frequency data, 0 to 255 per bin.
   * @param {!Settings} settings The settings, for the `barScaleX`,
   *     `barScaleY` and `barScaleZ` offsets.
   */
  updateBars(peaks, fft, { barScaleX, barScaleY, barScaleZ }) {
    for (let i = 0; i < this.bars.length; i++) {
      const bar = this.bars[i];
      const bin = i % peaks.length;
      const base = bar.userData.baseScale;
      const peak = peaks[bin];

      bar.scale.z = base + barScaleZ + (peak ? 1 + 3 * (fft[bin] / peak) : 0);
      bar.scale.y = base + barScaleY;
      bar.scale.x = base + barScaleX;
    }
  }

  /**
   * Wobbles the whole hierarchy slowly.
   *
   * @param {number} time The current time, in seconds.
   */
  update(time) {
    const { rotation } = this.object;
    rotation.x = 0.7 * Math.sin(0.45 * time) + 1.72;
    rotation.y = 0.6 * Math.sin(0.35 * time) + 2.31;
    rotation.z = 0.5 * Math.cos(0.15 * time) + 1.57;
  }
}
