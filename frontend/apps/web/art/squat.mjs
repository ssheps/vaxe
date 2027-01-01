/**
 * Writes how somebody squats down at `JOIN` and gets up before `LEAVE`: the feet
 * stay, the hips carry the body. The hands take sand from a heap, press it to the
 * work and pat it; every tour begins and ends with the hands on the knees. Lengths
 * are units of a drawn person, the third number is how far to the front.
 */
import { SITS, smooth } from "../features/city/scene/camera.ts";
import {
  follow,
  fore,
  frames,
  moved,
  round,
  unwound,
  upper,
} from "./keyframes.mjs";
import { bend, poses, reach } from "./limbs.mjs";

/** How low the hips of somebody who squats are. */
export const DOWN = 25;
const HIP = 4.2;
const BONES = [18, 20.4];
/** The foot stays where it is, the knee goes to the front and aside. */
export const leg = (s, sunk) =>
  bend([s * HIP, -41 + sunk, 0], [s * HIP, -2.6, 0], [s * 0.62, 0, 1], BONES);

export const HANGS = (s) => [s * 12.5, -44.5, 3];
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
/** Seconds of one tour. */
const TOUR = 8;
/** The body does not lean, so a hand goes only as far as the arm lets it. */
const within = (s, at) => {
  const from = [s * 9.6, -71 + DOWN, 0];
  const d = at.map((v, i) => v - from[i]);
  const k = Math.min(1, 27.6 / Math.hypot(...d));
  return from.map((v, i) => v + d[i] * k);
};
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

const legs = [
  ["a", -1],
  ["b", 1],
];
const bones = ({ angles: [u, a, f, b] }) => [upper(u, a), fore(a, f, b)];
const lowered = (y, text) =>
  text.replace("transform:", `transform: translate(0px, ${round(y, 1)}px)`);

export function squats(SCENE, play, LOOP, JOIN, LEAVE) {
  const spans = [
    [0, JOIN],
    [JOIN, JOIN + 1.6],
    [JOIN + 1.6, LEAVE - 1.6],
    [LEAVE - 1.6, LEAVE],
    [LEAVE, LOOP],
  ];
  const sunk = (t) =>
    DOWN * (smooth(JOIN, JOIN + SITS, t) - smooth(LEAVE - SITS, LEAVE, t));
  play(".comes .sinks", "sinks", LOOP);
  return [
    `${SCENE} .sinks { ${moved(`translateY(${DOWN}px)`)} }`,
    frames(
      "sinks",
      LOOP,
      follow(spans, (t) => [sunk(t)], [0.15], 0.05),
      (y) => moved(`translateY(${round(y, 1)}px)`),
    ),
    ...legs.flatMap(([side, s]) => {
      const [u, f] = bones(leg(s, DOWN));
      play(`.comes .thigh.${side}`, `thigh-${side}`, LOOP);
      play(`.comes .thigh.${side} .shin`, `shin-${side}`, LOOP);
      const rows = unwound(
        follow(
          spans,
          (t) => [...leg(s, sunk(t)).angles, sunk(t)],
          [1.2, 0.012, 1.8, 0.012, 0.15],
          0.05,
        ),
      );
      return [
        `${SCENE} .thigh.${side} { ${lowered(DOWN, u)} }`,
        `${SCENE} .thigh.${side} .shin { ${f} }`,
        frames(`thigh-${side}`, LOOP, rows, (u, a, _f, _b, y) =>
          lowered(y, upper(u, a)),
        ),
        frames(`shin-${side}`, LOOP, rows, (_, a, f, b) => fore(a, f, b)),
      ];
    }),
  ];
}
