/**
 * @fileoverview The alpha-textured spheres and lights at the poles of the
 * main sphere.
 */

import * as THREE from 'three';
import stripesTextureUrl from '../assets/stripes-alpha.png';
import { SPHERE, SPIRAL_SPHERES, STANDARD_MATERIAL } from '../config.js';

/** @typedef {import('../settings.js').Settings} Settings */

/**
 * Two alpha-textured spheres at the poles of the main sphere, each with a
 * point light inside. The texture offset and the lights bounce with the
 * audio level.
 */
export class SpiralSpheres {
  /**
   * @param {!THREE.Object3D} parent The main sphere.
   * @param {!Settings} settings The settings, for the light colors and
   *     intensities and the side rendering.
   */
  constructor(parent, settings) {
    const { radius, widthSegments, heightSegments } = SPIRAL_SPHERES;

    const alphaMap = new THREE.TextureLoader().load(stripesTextureUrl);
    alphaMap.magFilter = THREE.NearestFilter;
    alphaMap.wrapT = THREE.RepeatWrapping;
    alphaMap.repeat.y = 1;

    this.material = new THREE.MeshStandardMaterial({
      ...STANDARD_MATERIAL,
      side: settings.spiralSide,
      color: 0x000000,
      transparent: true,
      alphaTest: 0.5,
      alphaMap,
      // Keep one draw per sphere: current three.js would otherwise draw the back
      // and front faces of double-sided transparent meshes in two passes.
      forceSinglePass: true,
    });

    const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
    this.north = new THREE.Mesh(geometry, this.material);
    // The clone shares geometry and material, so both spheres animate together.
    this.south = this.north.clone();

    parent.add(this.north);
    parent.add(this.south);

    this.south.position.y += SPHERE.radius;
    this.north.position.y -= SPHERE.radius;
    this.north.rotation.x = Math.PI;

    // No distance falloff, as with the r107 legacy lights (see SPIRAL_SPHERES).
    this.northLight = new THREE.PointLight(settings.northLightColor, 0, 0, 0);
    this.southLight = new THREE.PointLight(settings.southLightColor, 0, 0, 0);
    this.applySettings(settings);

    // The lights live in their sphere's local frame (see update()).
    this.north.add(this.northLight);
    this.south.add(this.southLight);
  }

  /**
   * Moves the texture stripes and the lights for this frame.
   *
   * @param {number} offset The texture offset, also used as the lights'
   *     displacement along the axis.
   */
  update(offset) {
    this.material.alphaMap.offset.y = offset;
    this.northLight.position.y = this.north.position.y + offset;
    this.southLight.position.y = this.south.position.y - offset;
  }

  /**
   * Applies the light colors and intensities and the side rendering.
   *
   * @param {!Settings} settings The current settings.
   */
  applySettings(settings) {
    this.northLight.color.set(settings.northLightColor);
    this.southLight.color.set(settings.southLightColor);
    this.northLight.intensity = settings.northLightIntensity * SPIRAL_SPHERES.legacyIntensityScale;
    this.southLight.intensity = settings.southLightIntensity * SPIRAL_SPHERES.legacyIntensityScale;
    if (this.material.side !== settings.spiralSide) {
      this.material.side = settings.spiralSide;
      // The side is compiled into the shader (normal flipping for back faces).
      this.material.needsUpdate = true;
    }
  }
}
