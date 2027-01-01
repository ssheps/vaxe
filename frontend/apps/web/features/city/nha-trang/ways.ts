/**
 * How people go over the sand: who starts when, through which points and where he
 * stands at any moment. A scene gives the places, this file counts the way.
 */
import type { Spot } from "../scene/camera.ts";

export type Run = [
  from: number,
  to: number,
  ...points: [x: number, z: number][],
];

/** Quickly gains its pace, keeps it and quickly stops. */
export const paced = (from: number, to: number, t: number) => {
  const all = to - from;
  const ramp = Math.min(0.4, all / 3);
  const s = Math.min(all, Math.max(0, t - from));
  const top = 1 / (all - ramp);
  if (s < ramp) return (top * s * s) / (2 * ramp);
  if (s > all - ramp) return 1 - (top * (all - s) ** 2) / (2 * ramp);
  return top * (s - ramp / 2);
};
const between = (a: Spot, b: Spot, k: number): Spot => ({
  x: a.x + (b.x - a.x) * k,
  z: a.z + (b.z - a.z) * k,
});
/** Along a broken line: `k` is the share of its whole length. */
function onWay(from: Spot, points: Spot[], k: number): Spot {
  const long = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, b.z - a.z);
  const before = (i: number) => points[i - 1] ?? from;
  let left = k * points.reduce((sum, p, i) => sum + long(before(i), p), 0);
  for (const [i, to] of points.entries()) {
    const part = long(before(i), to);
    if (left <= part) return between(before(i), to, part ? left / part : 1);
    left -= part;
  }
  return points.at(-1) ?? from;
}

/** `ends`: from this second on everybody is where he was at the beginning. */
export function ways<Who extends string>(
  home: Record<Who, Spot>,
  runs: Record<Who, Run[]>,
  ends: number,
) {
  function place(who: Who, t: number): Spot {
    let p = home[who];
    for (const [from, to, ...points] of runs[who]) {
      if (t <= from) break;
      const way = points.map(([x, z]) => ({ x, z }));
      p = onWay(p, way, paced(from, to, t));
    }
    return t > ends ? home[who] : p;
  }
  const moves = (who: Who) =>
    runs[who].map(([from, to]) => [from, to] as const);
  return {
    place,
    moves,
    /** Every walk: when, and to which side of the picture it goes. */
    walks: (who: Who) =>
      moves(who).map(([from, to]) => ({
        from,
        to,
        side: Math.sign(place(who, to).x - place(who, from).x) as 1 | -1,
      })),
    stands(who: Who, t: number) {
      const [a, b] = [place(who, t - 0.05), place(who, t + 0.05)];
      return Math.hypot(a.x - b.x, a.z - b.z) < 0.5;
    },
  };
}
