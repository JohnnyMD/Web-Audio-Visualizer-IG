/**
 * @fileoverview Pure math for how far one zoom step moves the camera.
 */

/**
 * Computes the camera distance after one zoom step.
 *
 * `OrbitControls` multiplies the distance by the step's factor, so near the
 * target the camera barely moves and never arrives. Here the factor applies
 * to the distance plus `offset`: far away a step feels the same, while near
 * the target a step still moves about `offset × (1 - factor)` units, so the
 * camera can reach the center and come back out in a few steps.
 *
 * @param {number} distance The camera distance before the step.
 * @param {number} factor The `OrbitControls` dolly factor: below 1 moves in,
 *     above 1 moves out.
 * @param {number} offset How far behind the target the step's scaling
 *     starts from.
 * @return {number} The camera distance after the step. It can go below zero;
 *     the caller clamps it.
 */
export function zoomedDistance(distance, factor, offset) {
  return (distance + offset) * factor - offset;
}
