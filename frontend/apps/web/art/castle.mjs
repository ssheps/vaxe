/**
 * How people build a tower of sand, counted before art/castle-motion.mjs writes
 * it down. They squat with the feet flat on the ground; the hands take sand from
 * a heap, press it to the wall and pat it. Every tour begins and ends with the
 * hands on the knees. Lengths are units of a drawn person, the third number is
 * how far to the front of the body.
 */
import {
  CRAB,
  GOES,
  JOIN,
  LEAVE,
  LOOP,
  TOUR,
  low,
  side,
} from "../features/city/nha-trang/golden-path.ts";
import { smooth } from "../features/city/scene/camera.ts";
import { bend, poses, reach } from "./limbs.mjs";

/** How low the hips of somebody who squats are. */
export const DOWN = 25;
const HIP = 4.2;
const BONES = [18, 20.4];
/** The foot stays where it is, the knee goes to the front and aside. */
export const leg = (s, sunk) =>
  bend([s * HIP, -41 + sunk, 0], [s * HIP, -2.6, 0], [s * 0.62, 0, 1], BONES);

export const HANGS = (s) => [s * 12.5, -44.5, 3];
export const hangs = (s) => reach(s, HANGS(s));
export const KNEES = (s) => [s * 13.5, -25, 12];
/** [second, near hand, far hand]; to the right is towards the work. */
const TOURS = {
  builds: [
    [0.9, [23, -21.5, 9], [7, -21, 14]],
    [1.7, [18.5, -20, 12], [11, -20.5, 14]],
    [2.8, [31, -33, 8], [12.5, -31, 13]],
    [3.4, [33.5, -34, 7], [13.5, -32, 13]],
    [3.9, [30, -37, 8], [13, -33, 13]],
    [4.4, [33.5, -38, 6], [13.5, -33, 13]],
    [4.9, [30, -41, 7], [13, -31, 13]],
    [5.4, [33, -43, 5], [10, -27, 13]],
    [6.2, [29, -37, 8], [-13.5, -25, 12]],
  ],
  /** Another one takes the sand twice. */
  heaps: [
    [0.8, [12, -20, 13], [-6, -20.5, 13]],
    [1.5, [16, -19.5, 13], [4, -20, 14]],
    [2.3, [27, -26, 9], [12, -25, 13]],
    [3, [24, -22, 10], [9, -22, 14]],
    [3.8, [12, -20, 13], [-6, -20.5, 13]],
    [4.5, [16, -19.5, 13], [4, -20, 14]],
    [5.3, [27, -27, 9], [12, -26, 13]],
    [5.9, [29.5, -29, 7], [12, -27, 13]],
    [6.5, [25, -26, 9], [2, -25, 13]],
  ],
};
const WORK = {
  first: "builds",
  hero: "builds",
  last: "heaps",
  mate: "heaps",
  aunt: "heaps",
};
/** When the near hand carries sand. */
export const CARRIES = {
  builds: [[1.7, 3.4]],
  heaps: [
    [1.5, 2.4],
    [4.5, 5.6],
  ],
};
export const carries = (who) => CARRIES[WORK[who]];
/** The body does not lean, so a hand goes only as far as the arm lets it. */
const within = (s, at) => {
  const from = [s * 9.6, -71 + DOWN, 0];
  const d = at.map((v, i) => v - from[i]);
  const k = Math.min(1, 27.6 / Math.hypot(...d));
  return from.map((v, i) => v + d[i] * k);
};
const tour = (who, s) => work(WORK[who], side[who], s);
/** One tour of the arm `s` when the work is on the side `to`. */
export const work = (kind, to, s) => {
  return [
    [0, ...KNEES(s)],
    ...TOURS[kind].map(([t, near, far]) => {
      const [x, y, z] = s === to ? near : far;
      return [t, ...within(s, [x * to, y, z])];
    }),
    [TOUR, ...KNEES(s)],
  ];
};
export const posed = (s, keys) =>
  poses(keys.map(([t, ...at]) => [t, reach(s, at, DOWN)]));
/** The arms of who is here all the time. */
export const tours = (who, s) => posed(s, tour(who, s));
/** The arms of who comes: down with the body, five tours and up again. */
export function visit(who, s) {
  const moments = Array.from({ length: 9 }, (_, i) => (i / 8) * 1.6);
  const sinks = (from, up) =>
    moments.map((d) => {
      const k = smooth(0, 1.6, up ? 1.6 - d : d);
      const at = HANGS(s).map((v, i) => v + (KNEES(s)[i] - v) * k);
      return [from + d, reach(s, at, DOWN * k)];
    });
  const first = JOIN + 1.6;
  const last = LEAVE - 1.6;
  const count = Math.floor((last - first) / TOUR);
  const gap = (last - first - count * TOUR) / 2;
  const work = Array.from({ length: count }, (_, i) =>
    tour(who, s).map(([t, ...at]) => [
      first + gap + i * TOUR + t,
      reach(s, at, DOWN),
    ]),
  ).flatMap((one, i) => (i ? one.slice(1) : one));
  const down = sinks(JOIN, false);
  const up = sinks(last, true);
  return poses([
    [0, reach(s, HANGS(s))],
    ...down,
    ...work,
    ...up,
    [LOOP, reach(s, HANGS(s))],
  ]);
}
/** Moments of the loop when the tours of the one who came begin. */
export const begins = () => {
  const [first, last] = [JOIN + 1.6, LEAVE - 1.6];
  const count = Math.floor((last - first) / TOUR);
  const gap = (last - first - count * TOUR) / 2;
  return Array.from({ length: count }, (_, i) => first + gap + i * TOUR);
};
/** A little tower beside the one who came: every tour adds to it, then it slumps. */
export const heap = () => [
  [0, 0],
  ...begins().flatMap((t, i, all) => [
    [t + 1.6, i / all.length],
    [t + 5.6, (i + 1) / all.length],
  ]),
  [GOES + 6, 1],
  [LOOP - 0.5, 0],
  [LOOP, 0],
];
export const sunk = (t) => DOWN * low(t);

// ————— The crab. x in units of a person from the middle of the tower, `up` is a
// share of its height, turn is the slope under the feet.
const DOWNHILL = CRAB.leaves + 5;
export const HOME = CRAB.climbs - 5;
const crabKeys = [
  [0, 37, 0, 0],
  [HOME, 37, 0, 0],
  [HOME + 1.6, 34, 0, 0],
  [CRAB.climbs - 1.4, 34, 0, 0],
  [CRAB.climbs, 28, 0.02, -50],
  [CRAB.climbs + 1.8, 20, 0.36, -66],
  [CRAB.climbs + 2.6, 20, 0.36, -66],
  [CRAB.top - 0.7, 4.6, 0.9, -66],
  [CRAB.top, 0, 0.94, 0],
  [CRAB.leaves, 0, 0.94, 0],
  [CRAB.leaves + 0.7, -4.6, 0.9, 66],
  [CRAB.leaves + 3.2, -20, 0.36, 66],
  [DOWNHILL, -31, 0, 0],
  [DOWNHILL + 1.4, -31, 0, 0],
  // Round the front of the tower and home.
  [DOWNHILL + 7.6, 37, 0, 0],
  [LOOP, 37, 0, 0],
];
export function crab(t) {
  const i = crabKeys.findIndex((key) => key[0] > t);
  const [a, b] =
    i < 0 ? [crabKeys.at(-1), crabKeys.at(-1)] : [crabKeys[i - 1], crabKeys[i]];
  const k = b[0] > a[0] ? smooth(a[0], b[0], t) : 0;
  const [x, up, turn] = [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k);
  // On the way home it goes a little nearer to us than the tower stands.
  const front = 7 * smooth(DOWNHILL, DOWNHILL + 1.4, t);
  const always =
    t < HOME ? 7 : 7 * (1 - smooth(CRAB.climbs - 1.4, CRAB.climbs, t));
  return { x, up, turn, down: Math.max(front, t < CRAB.top ? always : 0) };
}
export const WAVES = [CRAB.top + 1.2, CRAB.leaves - 0.8];
export { CRAB };
