import { SphereGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BARS, SPHERE } from '../config.js';
import { barPlacement } from './bar-layout.js';

/** The placement exactly as the original inline script computed it. */
function originalPlacement(vertices, face) {
  const centroid = new Vector3(0, 0, 0);
  centroid.add(vertices[face.a]);
  centroid.add(vertices[face.b]);
  centroid.add(vertices[face.c]);
  centroid.x = centroid.x < 0 ? centroid.x - 5 : centroid.x + 5;
  centroid.y = centroid.y < 0 ? centroid.y - 5 : centroid.y + 5;
  centroid.z = centroid.z < 0 ? centroid.z - 5 : centroid.z + 5;
  centroid.divideScalar(3);
  const scaleValue = Math.abs(centroid.y) / 100;
  return { centroid, baseScale: 1 - scaleValue * 0.7 };
}

describe('barPlacement', () => {
  it('matches the original placement for every face of the main sphere', () => {
    const { vertices, faces } = new SphereGeometry(
      SPHERE.radius,
      SPHERE.widthSegments,
      SPHERE.heightSegments,
    );
    expect(faces).toHaveLength(1008);

    for (const face of faces) {
      const expected = originalPlacement(vertices, face);
      const actual = barPlacement(vertices[face.a], vertices[face.b], vertices[face.c], {
        radius: SPHERE.radius,
        offset: BARS.centroidOffset,
        poleShrink: BARS.poleShrink,
      });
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
