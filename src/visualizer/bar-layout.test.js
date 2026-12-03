import { SphereGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BARS, SPHERE } from '../config.js';
import { barPlacement, geometryFaces } from './bar-layout.js';

/**
 * Computes a bar placement exactly as the original 2019 inline script did.
 *
 * @param {!Array<!Vector3>} face The three vertices of the face.
 * @return {{centroid: !Vector3, baseScale: number}} The bar position and its
 *     scale at rest.
 */
function originalPlacement([a, b, c]) {
  const centroid = new Vector3(0, 0, 0);
  centroid.add(a);
  centroid.add(b);
  centroid.add(c);
  centroid.x = centroid.x < 0 ? centroid.x - 5 : centroid.x + 5;
  centroid.y = centroid.y < 0 ? centroid.y - 5 : centroid.y + 5;
  centroid.z = centroid.z < 0 ? centroid.z - 5 : centroid.z + 5;
  centroid.divideScalar(3);
  const scaleValue = Math.abs(centroid.y) / 100;
  return { centroid, baseScale: 1 - scaleValue * 0.7 };
}

const sphereFaces = () =>
  geometryFaces(new SphereGeometry(SPHERE.radius, SPHERE.widthSegments, SPHERE.heightSegments));

const placementOptions = {
  radius: SPHERE.radius,
  offset: BARS.centroidOffset,
  poleShrink: BARS.poleShrink,
};

describe('geometryFaces', () => {
  it('keeps the face order of three.js r107, so each bar keeps its FFT bin', () => {
    const faces = sphereFaces();
    expect(faces).toHaveLength(1008);

    // [bar index, x, y, z, base scale], recorded with three.js r107 and THREE.Geometry.
    const recorded = [
      [0, -4.458792, 101.586365, 2.823203, 0.288895],
      [1, -2.823203, 101.586365, 4.458792, 0.288895],
      [500, -48.778727, 4.937845, -82.07191, 0.965435],
      [1007, -4.458792, -101.586365, -2.823203, 0.288895],
    ];
    for (const [i, x, y, z, scale] of recorded) {
      const { position, baseScale } = barPlacement(...faces[i], placementOptions);
      expect(position.x).toBeCloseTo(x, 5);
      expect(position.y).toBeCloseTo(y, 5);
      expect(position.z).toBeCloseTo(z, 5);
      expect(baseScale).toBeCloseTo(scale, 5);
    }
  });
});

describe('barPlacement', () => {
  it('matches the original placement for every face of the main sphere', () => {
    for (const face of sphereFaces()) {
      const expected = originalPlacement(face);
      const actual = barPlacement(...face, placementOptions);
      expect(actual.position).toEqual({
        x: expected.centroid.x,
        y: expected.centroid.y,
        z: expected.centroid.z,
      });
      expect(actual.baseScale).toBe(expected.baseScale);
    }
  });

  it('pushes zero coordinates outwards in the positive direction', () => {
    const origin = { x: 0, y: 0, z: 0 };
    const { position } = barPlacement(origin, origin, origin, {
      radius: 100,
      offset: 6,
      poleShrink: 0.7,
    });
    expect(position).toEqual({ x: 2, y: 2, z: 2 });
  });
});
