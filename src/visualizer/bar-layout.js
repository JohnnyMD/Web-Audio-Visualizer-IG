/**
 * @fileoverview Pure placement math for the bars on the main sphere.
 */

/** @typedef {{x: number, y: number, z: number}} Vec3 */

/**
 * Computes where a bar sits on a sphere face and how big it is at rest.
 *
 * The position is the face centroid, pushed `offset` units away from the
 * origin on every axis before dividing by 3. Bars near the poles are shrunk
 * by up to `poleShrink`.
 *
 * @param {!Vec3} a The first vertex of the face.
 * @param {!Vec3} b The second vertex of the face.
 * @param {!Vec3} c The third vertex of the face.
 * @param {!Object} options The sphere and bar dimensions.
 * @param {number} options.radius The radius of the sphere.
 * @param {number} options.offset How far the centroid is pushed away from
 *     the origin on every axis, before dividing by 3.
 * @param {number} options.poleShrink The fraction of its size a bar loses at
 *     the poles.
 * @return {{position: !Vec3, baseScale: number}} The position of the bar and
 *     its scale at rest.
 */
export function barPlacement(a, b, c, { radius, offset, poleShrink }) {
  const away = (value) => (value < 0 ? value - offset : value + offset);
  const third = 1 / 3;

  const position = {
    x: away(a.x + b.x + c.x) * third,
    y: away(a.y + b.y + c.y) * third,
    z: away(a.z + b.z + c.z) * third,
  };
  const baseScale = 1 - (Math.abs(position.y) / radius) * poleShrink;

  return { position, baseScale };
}

/**
 * Lists the triangles of an indexed geometry as vertex triples, in index
 * order.
 *
 * For a sphere this is the face order of the old `THREE.Geometry` (three.js
 * r107), which keeps bar `i` on FFT bin `i`.
 *
 * @param {!import('three').BufferGeometry} geometry An indexed geometry.
 * @return {!Array<!Array<!Vec3>>} One `[a, b, c]` vertex triple per
 *     triangle.
 */
export function geometryFaces(geometry) {
  const { position } = geometry.attributes;
  const index = geometry.index.array;
  const vertex = (i) => ({
    x: position.getX(index[i]),
    y: position.getY(index[i]),
    z: position.getZ(index[i]),
  });

  const faces = [];
  for (let i = 0; i < index.length; i += 3) {
    faces.push([vertex(i), vertex(i + 1), vertex(i + 2)]);
  }
  return faces;
}
