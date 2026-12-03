/**
 * @fileoverview The background star field.
 */

import * as THREE from 'three';
import { NO_PARTICLE_SPACE, PARTICLES } from '../config.js';
import { pickOne, randomRange } from '../utils/random.js';

/**
 * Background star field: several point systems that share the same random
 * positions but differ in color, size and rotation.
 */
export class Particles {
  constructor() {
    const points = Array.from({ length: PARTICLES.count }, randomPositionOutsideCore);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);

    this.systems = PARTICLES.systems.map(({ color, size }) => {
      const material = new THREE.PointsMaterial({ size, sizeAttenuation: true });
      material.color.setHex(color);
      return new THREE.Points(geometry, material);
    });
  }

  /**
   * Adds every point system to the scene.
   *
   * @param {!THREE.Scene} scene The scene.
   */
  addTo(scene) {
    for (const system of this.systems) scene.add(system);
  }

  /**
   * Rotates each point system slowly.
   *
   * @param {number} time The current time, in seconds.
   */
  update(time) {
    this.systems.forEach((system, i) => {
      system.rotation.x = 0.57 * Math.cos(0.23 * time) + 0.11 * (i + 1);
      system.rotation.y = 0.55 * Math.cos(0.24 * time) + 0.12 * (i + 1);
      system.rotation.z = 0.53 * Math.sin(0.21 * time) + 0.13 * (i + 1);
    });
  }
}

/**
 * Picks a random point in the star field, outside the empty cube around the
 * origin.
 *
 * @return {!THREE.Vector3} A point within `PARTICLES.spaceRange` of the
 *     origin on every axis, with at least one coordinate outside
 *     `NO_PARTICLE_SPACE`.
 */
function randomPositionOutsideCore() {
  const coordinate = () =>
    randomRange(pickOne(0, NO_PARTICLE_SPACE), PARTICLES.spaceRange) * pickOne(-1, 1);
  const insideCore = (value) => Math.abs(value) < NO_PARTICLE_SPACE;

  let x, y, z;
  do {
    x = coordinate();
    y = coordinate();
    z = coordinate();
  } while (insideCore(x) && insideCore(y) && insideCore(z));

  return new THREE.Vector3(x, y, z);
}
