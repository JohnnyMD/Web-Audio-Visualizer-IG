/**
 * @fileoverview The wave lines that draw the time-domain waveform.
 */

import * as THREE from 'three';
import { SPHERE, SPIRAL_SPHERES, WAVES } from '../config.js';

/**
 * Lines running from pole to pole around the main sphere that draw the
 * time-domain waveform. A spline through every `pickRate`-th sample is
 * resampled into a smooth polyline; all lines share the same shape and are
 * spread uniformly around the sphere's axis.
 */
export class WaveLines {
  /**
   * @param {number} sampleCount The length of the time-domain array.
   * @param {!THREE.Color|string|number} color The line color.
   */
  constructor(sampleCount, color) {
    this.sampleCount = sampleCount;
    this.material = new THREE.LineBasicMaterial({ color, blending: THREE.NoBlending });
    this.lines = [];

    const deltaPhi = (2 * Math.PI) / WAVES.count;
    let angle = deltaPhi / 2;

    for (let j = 0; j < WAVES.count; j++) {
      // Start from a small random wiggle until real audio arrives.
      const points = this.#samplePoints(() => 4 * Math.random() - 2);
      const geometry = new THREE.BufferGeometry().setFromPoints(points);

      const line = new THREE.Line(geometry, this.material);
      line.rotateZ(Math.PI / 2);
      line.rotateX(angle);
      line.geometry.computeBoundingSphere();

      this.lines.push(line);
      angle += deltaPhi;
    }

    this.positions = new Float32Array(this.lines[0].geometry.attributes.position.array.length);
  }

  /**
   * Builds the points of one waveform line.
   *
   * @param {function(number): number} heightAt Returns the height of the
   *     time-domain sample at the given index.
   * @return {!Array<!THREE.Vector2>} The points sampled from the spline.
   */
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

  /**
   * Reshapes every line from the time-domain data.
   *
   * @param {!Uint8Array} tdd The time-domain data, 0 to 255 per sample (128
   *     is silence).
   */
  update(tdd) {
    const points = this.#samplePoints((i) => 4 * ((tdd[i] - 255 / 2) / 10));

    const positions = this.positions;
    for (let k = 0; k < points.length; k++) {
      positions[3 * k] = points[k].x;
      positions[3 * k + 1] = points[k].y;
      positions[3 * k + 2] = 0;
    }

    for (const line of this.lines) {
      const attribute = line.geometry.attributes.position;
      attribute.array.set(positions);
      attribute.needsUpdate = true;
    }
  }

  /**
   * Sets the color of every line.
   *
   * @param {!THREE.Color|string|number} color The new color.
   */
  setColor(color) {
    this.material.color.set(color);
  }
}
