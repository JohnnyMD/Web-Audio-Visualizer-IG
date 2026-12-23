/**
 * @fileoverview `OrbitControls` whose zoom can reach the target.
 */

import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { zoomedDistance } from './zoom-curve.js';

/**
 * `OrbitControls` with the zoom curve of `zoomedDistance()`, so the camera
 * can zoom all the way to the target and back out without slowing to a
 * crawl.
 *
 * Every zoom input (wheel, pinch, middle-drag, `dollyIn()`/`dollyOut()`)
 * goes through `_dollyIn()`/`_dollyOut()`, which multiply the pending
 * `_scale` that `update()` applies to the distance. These overrides turn
 * each step into the `_scale` that gives the offset curve's distance.
 * `_scale` and the two methods are internals of three r187: check them when
 * upgrading three.
 */
export class CenterZoomControls extends OrbitControls {
  /**
   * @param {!THREE.Camera} camera The camera to control.
   * @param {!HTMLElement} domElement The element that receives the input.
   * @param {number} zoomOffset How far behind the target each zoom step's
   *     scaling starts from (see `zoomedDistance()`).
   */
  constructor(camera, domElement, zoomOffset) {
    super(camera, domElement);
    this.zoomOffset = zoomOffset;
  }

  /** @override */
  _dollyIn(dollyScale) {
    this.#zoom(dollyScale);
  }

  /** @override */
  _dollyOut(dollyScale) {
    this.#zoom(1 / dollyScale);
  }

  /**
   * Adds one zoom step to the pending `_scale`.
   *
   * @param {number} factor Below 1 moves in, above 1 moves out.
   */
  #zoom(factor) {
    const distance = this.object.position.distanceTo(this.target);
    if (distance === 0) return;
    const pending = distance * this._scale;
    const next = zoomedDistance(pending, factor, this.zoomOffset);
    this._scale = Math.max(next, this.minDistance) / distance;
  }
}
