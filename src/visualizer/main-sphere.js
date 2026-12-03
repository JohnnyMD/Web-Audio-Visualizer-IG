import * as THREE from 'three';
import { BARS, SPHERE } from '../config.js';
import { barPlacement } from './bar-layout.js';

/**
 * The (nearly invisible) main sphere with one bar on each of its faces.
 * Every other scene element that moves with the sphere is added as its child.
 */
export class MainSphere {
  constructor() {
    this.object = new THREE.Mesh(
      new THREE.SphereGeometry(SPHERE.radius, SPHERE.widthSegments, SPHERE.heightSegments),
      new THREE.MeshNormalMaterial({
        transparent: true,
        flatShading: true,
        opacity: 0.001,
        fog: false,
      }),
    );

    this.bars = this.#createBars();
  }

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
      flatShading: true,
      transparent: true,
      opacity: BARS.opacity,
      fog: false,
    });

    const { vertices, faces } = this.object.geometry;
    const origin = this.object.position;

    return faces.map((face) => {
      const { position, baseScale } = barPlacement(
        vertices[face.a],
        vertices[face.b],
        vertices[face.c],
        { radius: SPHERE.radius, offset: BARS.centroidOffset, poleShrink: BARS.poleShrink },
      );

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
   * @param {Float32Array} peaks smoothed envelope
   * @param {Uint8Array} fft current frequency data
   * @param {{barScaleX:number, barScaleY:number, barScaleZ:number}} scale per-axis offsets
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

  /** Slow wobble of the whole hierarchy. */
  update(time) {
    const { rotation } = this.object;
    rotation.x = 0.7 * Math.sin(0.45 * time) + 1.72;
    rotation.y = 0.6 * Math.sin(0.35 * time) + 2.31;
    rotation.z = 0.5 * Math.cos(0.15 * time) + 1.57;
  }
}
