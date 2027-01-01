/**
 * Bodies of those who play a scene on the beach: from what everybody does to the
 * angles of the legs and the arms. Lengths are units of a drawn person, the feet
 * are at 0, 0, the third number is how far towards the viewer. k is the side: -1
 * on the left of the picture.
 */
import { SITS, UNIT } from "../features/city/scene/camera.ts";
import { bend, between, keyed, poses, reach } from "./limbs.mjs";

// ————— The body: how low, how far it leans, where the feet and the knees are.
export const FLOOR = -2.6;
export const apart = (w) => [-w, FLOOR, 0, w, FLOOR, 0];
export const CALM = [0, 0, ...apart(4.2)];
/** Down to the sand on the side `s`. */
export const bent = (s, deep = 25, lean = 64) => [deep, lean * s, ...apart(9)];
/** Where the knees go: to the side `s`. */
export const aside = (s) => [
  s * 0.9 - 0.15,
  -0.3,
  0.5,
  s * 0.9 + 0.15,
  -0.3,
  0.5,
];
/** Somebody who sits is this much lower. */
export const LOW = 36;
export const SHINS = [18, 20.4];

// ————— Hands.
export const REST = (k) => [k * 12.5, -44.5, 3];
/** [second, where: a point of the body or of the sand, tilt of the thing] */
export const at = (t, v, tilt = 0) => [t, v, tilt];
export const READ = [8, -60, 11];
export const UP = [15.5, -97, 5];
export const POCKET = [11.6, -44.5, 4];
/** A phone: out of the pocket, read, shown and back. */
export const phone = (out, shown) => [
  at(out, POCKET),
  at(out + 0.8, READ, -14),
  at(shown - 0.75, READ, -14),
  at(shown + 0.1, UP, 5),
];
/** The same again and again: `pose` gets the number of the time. */
export const beats = (from, to, step, pose) => {
  const count = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: count + 1 }, (_, i) =>
    at(from + ((to - from) * i) / count, pose(i)),
  );
};
/** Running away the arms work from the elbows. */
export const pumps = (k, [from, to]) => [
  at(from, REST(k)),
  ...beats(from + 0.5, to - 0.4, 0.5, (i) =>
    (i + (k > 0)) % 2 ? [k * 12.6, -60, 9] : [k * 13.6, -49, -3],
  ),
  at(to + 0.2, REST(k)),
];
/** A free hand swings with the steps. */
const STEP = 0.56;
const rad = Math.PI / 180;

/**
 * `stance(who)`: [second, sink, lean, two feet, two knees]; `doing[who](k)`: what
 * the hand does; the path of the scene says who goes where and when he sits.
 */
export function troupe({ path, stance, doing }) {
  const { LOOP, place, walks, seated } = path;
  /** Down and up in one go: a squat on the way is not a stop. */
  function body(who, t) {
    const now = keyed(stance(who), t);
    const passes = (from, falls) => {
      const k = (t - from) / SITS;
      if (k <= 0 || k >= 1) return;
      const s = k * k * (3 - 2 * k);
      now[0] = LOW * (falls ? s : 1 - s);
    };
    for (const [down, up] of seated(who)) {
      passes(down, true);
      passes(up, false);
    }
    return now;
  }
  function leg(who, k, t) {
    const now = body(who, t);
    const n = k < 0 ? 0 : 3;
    const foot = now.slice(2 + n, 5 + n);
    const knee = now.slice(8 + n, 11 + n);
    const hip = [k * 4.2, -41 + now[0], 0];
    return { ...bend(hip, foot, knee, SHINS), sink: now[0] };
  }
  /** From a point of the sand to a point of the upper body, as it leans now. */
  function onBody(who, t, { x, h, z }) {
    const spot = place(who, t);
    const [sink, lean] = body(who, t);
    const [dx, dy] = [(x - spot.x) / UNIT, -h / UNIT - sink + 41];
    const [c, s] = [Math.cos(-lean * rad), Math.sin(-lean * rad)];
    return [dx * c - dy * s, dx * s + dy * c - 41, (spot.z - z) / UNIT];
  }
  /** And back: where a point of the body is over the sand. */
  function onSand(who, t, [x, y, f]) {
    const spot = place(who, t);
    const [sink, lean] = body(who, t);
    const [c, s] = [Math.cos(lean * rad), Math.sin(lean * rad)];
    const dy = y + 41;
    return {
      x: spot.x + (x * c - dy * s) * UNIT,
      h: -(x * s + dy * c - 41 + sink) * UNIT,
      z: spot.z - f * UNIT,
    };
  }
  function swings(who, k, keys) {
    const calm = (v) =>
      v === undefined || (v[0] === REST(k)[0] && v[1] === -44.5);
    return walks(who).flatMap(({ from, to, side }) => {
      if (to - from < 1.2) return [];
      const before = keys.filter(([t]) => t <= from + 0.01).at(-1)?.[1];
      const after = keys.find(([t]) => t >= to - 0.01)?.[1];
      const busy = keys.some(([t]) => t > from + 0.01 && t < to - 0.01);
      if (busy || !calm(before) || !calm(after)) return [];
      const count = Math.max(2, Math.round((to - from) / STEP));
      return Array.from({ length: count + 1 }, (_, i) => {
        const edge = i === 0 || i === count;
        const way = edge ? 0 : (i % 2 ? 1 : -1) * side * 5.5 * (k * side);
        return at(from + ((to - from) * i) / count, [
          k * 11.6 + way,
          -44.9 - Math.abs(way) * 0.12,
          3,
        ]);
      });
    });
  }
  const made = new Map();
  /** [second, arm, tilt of what is in the hand] */
  function hands(who, k) {
    const key = who + k;
    if (made.has(key)) return made.get(key);
    const mine = doing[who](k).sort((a, b) => a[0] - b[0]);
    const keys = [];
    for (const one of [...mine, ...swings(who, k, mine)].sort(
      (a, b) => a[0] - b[0],
    )) {
      const [t, v, tilt] = one;
      const to = Array.isArray(v) ? v : onBody(who, t, v);
      if (keys.length && t - keys.at(-1)[0] < 0.03) keys.pop();
      keys.push([t, to, tilt]);
    }
    if (keys[0][0] > 0) keys.unshift([0, ...keys.at(-1).slice(1)]);
    if (keys.at(-1)[0] < LOOP) keys.push([LOOP, ...keys[0].slice(1)]);
    const all = poses(keys.map(([t, to]) => [t, reach(k, to)])).map(
      ([t, pose], i) => [t, pose, keys[i][2]],
    );
    made.set(key, all);
    return all;
  }
  const arm = (who, k, t) =>
    between(hands(who, k), [k * 9.6, -71, 0], [12, 16.5], t);
  return {
    body,
    leg,
    onBody,
    onSand,
    hands,
    arm,
    /** Where a palm is over the sand. */
    palm: (who, k, t) => onSand(who, t, arm(who, k, t).end),
  };
}
