/**
 * Where a bar sits on a sphere face and how big it is at rest.
 *
 * The position is the face centroid, pushed `offset` units away from the
 * origin on every axis before dividing by 3. Bars near the poles are shrunk
 * by up to `poleShrink`.
 *
 * @param {{x:number,y:number,z:number}} a face vertex
 * @param {{x:number,y:number,z:number}} b face vertex
 * @param {{x:number,y:number,z:number}} c face vertex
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
 * The triangles of an indexed geometry as vertex triples, in index order.
 * For a sphere this is the face order of the old `THREE.Geometry` (three.js
 * r107), which keeps bar `i` on FFT bin `i`.
 *
 * @param {{ index: { array: ArrayLike<number> }, attributes: { position: { getX(i: number): number, getY(i: number): number, getZ(i: number): number } } }} geometry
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
