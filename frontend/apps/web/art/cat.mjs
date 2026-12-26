/**
 * How the cat of features/city/da-nang/cat.tsx steps. Lengths are units of the
 * drawn cat, it looks to the right, the ground is at 0. A foot that stands does
 * not slide: its place is counted from the way the cat has gone.
 */
import { smooth } from "../features/city/da-nang/camera.ts";

/** Where the legs are fixed: h is hind, f is fore, the second n is near. */
export const HIPS = { hf: -11, ff: 12, hn: -14, fn: 14.5 };
export const HIGH = 17.5;
const BONE = 9.3;
const SOLE = 2.5; // half of the thickness of a leg
const deg = 180 / Math.PI;

/** Two bones to the foot. The hock bends back, the wrist bends forward. */
export function leg(name, foot, drop = 0) {
  const x = foot.x;
  const y = HIGH - drop - SOLE - foot.up;
  const r = Math.min(2 * BONE - 0.05, Math.max(3, Math.hypot(x, y)));
  const aim = Math.atan2(-x, y) * deg;
  const open = Math.acos(r / (2 * BONE)) * deg;
  const side = name[0] === "h" ? 1 : -1;
  return [aim + side * open, -2 * side * open];
}
/** Where the foot gets with these angles: the check of the drawing. */
export function footOf(name, [upper, lower], drop = 0) {
  const [a, b] = [upper / deg, (upper + lower) / deg];
  return {
    x: HIPS[name] - BONE * (Math.sin(a) + Math.sin(b)),
    y: drop - HIGH + BONE * (Math.cos(a) + Math.cos(b)) + SOLE,
  };
}

/** A gait: the way of a full cycle, the part of it on the ground, the order. */
export const TROT = {
  stride: 47.5,
  stands: 0.42,
  up: 4.4,
  order: { fn: 0, hf: 0, ff: 0.5, hn: 0.5 },
};
export const WALK = {
  stride: 44 / 3,
  stands: 0.66,
  up: 2.2,
  order: { hn: 0, fn: 0.25, hf: 0.5, ff: 0.75 },
};

/**
 * The foot under its hip after such a way. With an end, the first step starts
 * from standing and the last one brings the foot under the hip again.
 */
export function foot(gait, name, way, end = Infinity) {
  const { stride, stands, up, order } = gait;
  const lasts = stride * (1 - stands);
  const starts = (n) => (n + order[name]) * stride;
  const lands = (n) => {
    if (n < 0 && end < Infinity) return 0;
    if (starts(n + 1) >= end) return end;
    return starts(n) + lasts + (stride * stands) / 2;
  };
  const n = Math.floor(way / stride - order[name]);
  const from = starts(n);
  const to = Math.min(end, from + lasts);
  if (from >= end || (n < 0 && end < Infinity))
    return { x: lands(from >= end ? n - 1 : n) - way, up: 0 };
  if (way >= to) return { x: lands(n) - way, up: 0 };
  const k = (way - from) / (to - from);
  const place = lands(n - 1) + (lands(n) - lands(n - 1)) * smooth(0, 1, k);
  return { x: place - way, up: up * Math.sin(Math.PI * k) ** 0.8 };
}

/** In a trot the body is the lowest when two feet carry it, twice in a cycle. */
export const bounce = (way) =>
  0.4 -
  1.4 *
    Math.cos(
      (4 * Math.PI * (way - TROT.stride * (1 - TROT.stands / 2))) /
        TROT.stride +
        Math.PI,
    );

/** Lying: how deep the body goes, the fore paws are stretched, the hind tucked. */
export const LIES = 13;
const LYING = { hf: 0, hn: 0, ff: 16.5, fn: 17.5 };
/** From standing (0) to lying (1): the paws go forward one after another. */
export function lying(name, k) {
  const late = name[1] === "f" ? 0.12 : 0;
  const own = smooth(0.05 + late, 0.75 + late, k);
  return { x: LYING[name] * own, up: 1.4 * Math.sin(Math.PI * own) };
}

/** A cat comes to a place, lies there and gets up again. */
export function stay({ comes, lies, rises, way, takes }) {
  return (t) => {
    const k = smooth(lies, lies + 1.1, t) - smooth(rises, rises + 0.9, t);
    const step = way * smooth(comes, comes + takes, t);
    const drop = LIES * k;
    const at = (name) => (k > 0 ? lying(name, k) : foot(WALK, name, step, way));
    return {
      step,
      drop,
      tail: -86 * k,
      legs: Object.fromEntries(
        Object.keys(HIPS).map((name) => [name, leg(name, at(name), drop)]),
      ),
    };
  };
}
