/**
 * Arms and legs in space. Lengths are units of a drawn person, the third number
 * is how far towards the front. Angles are those of CSS: 0 hangs down.
 */
import { smooth } from "../features/city/da-nang/camera.ts";

/** Goes through [second, ...values] and rests at every one of them. */
export function keyed(keys, t) {
  const i = keys.findIndex((key) => key[0] > t);
  if (i === 0) return keys[0].slice(1);
  if (i < 0) return keys.at(-1).slice(1);
  const [a, b] = [keys[i - 1], keys[i]];
  const k = smooth(a[0], b[0], t);
  return a.slice(1).map((v, n) => v + (b[n + 1] - v) * k);
}

const norm = (v) => {
  const l = Math.hypot(...v);
  return v.map((x) => x / l);
};
const deg = 180 / Math.PI;
const flat = ([x, y], long) => [
  Math.atan2(-x, y) * deg,
  Math.max(0.3, Math.hypot(x, y) / long),
];

/**
 * Two bones from a joint to a point, the middle joint goes to the pole. In the
 * picture a bone that points to the viewer is shorter: angle, length, angle,
 * length.
 */
export function bend(joint, target, pole, [one, two], least = 8.6) {
  const d = target.map((v, i) => v - joint[i]);
  const r = Math.min(one + two - 0.1, Math.max(least, Math.hypot(...d)));
  const aim = norm(d);
  const to = typeof pole === "function" ? pole(aim) : pole;
  const along = to.reduce((s, v, i) => s + v * aim[i], 0);
  const out = norm(to.map((v, i) => v - along * aim[i]));
  const near = (one ** 2 + r ** 2 - two ** 2) / (2 * r);
  const high = Math.sqrt(Math.max(0, one ** 2 - near ** 2));
  const middle = aim.map((v, i) => v * near + out[i] * high);
  const end = aim.map((v) => v * r);
  const second = end.map((v, i) => v - middle[i]);
  const [upper, a] = flat(middle, one);
  const [whole, b] = flat(second, two);
  return {
    angles: [upper, a, whole - upper, b],
    /** The same bones in space. */
    bones: [middle, second],
    end: end.map((v, i) => joint[i] + v),
    missed: Math.hypot(end[0] - d[0], end[1] - d[1]),
  };
}

const [UPPER, LOWER] = [12, 16.5];
/** An arm: the elbow goes down, aside and a little back. */
export function reach(side, target, sunk = 0) {
  const { end, ...arm } = bend(
    [side * 9.6, -71 + sunk, 0],
    target,
    // A hand near the face does not take the elbow back.
    (aim) => [side * 0.65, 1, -0.4 + 0.5 * Math.max(0, -aim[1])],
    [UPPER, LOWER],
  );
  return { ...arm, palm: { x: end[0], y: end[1] }, end };
}

const turned = (x, y, angle) => [
  x * Math.cos(angle / deg) - y * Math.sin(angle / deg),
  x * Math.sin(angle / deg) + y * Math.cos(angle / deg),
];
/**
 * From one drawn pose to the next one the way CSS does it: every angle and every
 * length on its own, slowly at both ends. A key is [second, pose].
 */
export function between(keys, joint, [one, two], t) {
  const i = keys.findIndex((key) => key[0] > t);
  const [from, a] = keys[i < 0 ? keys.length - 1 : Math.max(0, i - 1)];
  const [to, b] = keys[i < 0 ? keys.length - 1 : i];
  const k = to > from ? smooth(from, to, t) : 0;
  const angles = a.angles.map((v, n) => v + (b.angles[n] - v) * k);
  const front = a.end[2] + (b.end[2] - a.end[2]) * k;
  const [upper, near, fore, far] = angles;
  const [mx, my] = turned(0, one * near, upper);
  const [ex, ey] = turned(0, two * far, upper + fore);
  return { angles, end: [joint[0] + mx + ex, joint[1] + my + ey, front] };
}
/** Angles go the short way from key to key, the same poses are kept once. */
export function poses(keys) {
  keys.forEach(([, { angles }], i) => {
    if (!i) return;
    const last = keys[i - 1][1].angles;
    for (const j of [0, 2])
      angles[j] += 360 * Math.round((last[j] - angles[j]) / 360);
  });
  return keys;
}
