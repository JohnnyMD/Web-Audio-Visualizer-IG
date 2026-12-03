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
