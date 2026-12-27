import { EYE, FAR, FOCUS } from "../scene/camera.ts";

/** The edge of the water in the picture: the bay goes round to the cape. */
const EDGE = [
  [420, 405],
  [441, 394],
  [545, 341],
  [627, 296],
  [668, 265],
  [686, 245],
  [687, 231],
  [673, 221],
  [645, 214],
  [612, 210],
  [588, 208.4],
].map(([x = 0, y = 0]) => ({ x, far: Math.log((EYE * FOCUS) / (y - FAR.y)) }));
const at = (k: number) =>
  EDGE[Math.min(EDGE.length - 1, Math.max(0, k))] ?? { x: 0, far: 0 };
const slope = (k: number) =>
  (at(k + 1).x - at(k - 1).x) / (at(k + 1).far - at(k - 1).far);

/** How far to the right of the far point the water ends at this distance. */
export function shore(z: number) {
  const far = Math.log(z);
  const next = EDGE.findIndex((e) => e.far > far);
  const i = Math.min(EDGE.length - 2, Math.max(0, next - 1));
  const [a, b] = [at(i), at(i + 1)];
  const long = b.far - a.far;
  const t = Math.min(1, Math.max(0, (far - a.far) / long));
  const x =
    a.x * (1 + 2 * t) * (1 - t) ** 2 +
    slope(i) * long * t * (1 - t) ** 2 +
    b.x * t * t * (3 - 2 * t) +
    slope(i + 1) * long * t * t * (t - 1);
  return ((x - FAR.x) * z) / FOCUS;
}
