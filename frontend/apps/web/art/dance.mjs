/**
 * The dance before sunset, counted before art/motion.mjs writes it down. A step
 * aside and back takes four beats, the hands go through a phrase of sixteen and
 * everybody has their own. At the end of a phrase all stand as they stand at rest,
 * so there somebody can begin or stop. Beats are counted from the phrase, lengths
 * are units of a drawn person, angles are those of CSS.
 */
import { BEAT, LOOP, PHRASE } from "../features/city/da-nang/golden-path.ts";
import { smooth } from "../features/city/da-nang/camera.ts";
import { bend, between, poses, reach } from "./limbs.mjs";

// ————— The feet.
export const STEPS = 4 * BEAT;
/** 20 cm aside. */
const WIDE = 12;
const HIP = 4.2;
const BONES = [18, 20.4];
const wrap = (t, loop) => ((t % loop) + loop) % loop;
/** Where the hips are over the ground and how low. */
export function hips(t) {
  const b = wrap(t, STEPS) / BEAT;
  const x = WIDE * (smooth(0, 2, b) - smooth(2, 4, b));
  const wave = (k) => Math.sin(Math.PI * b * k) ** 2;
  return { x, sunk: 2.7 * wave(1) + 1.6 * wave(0.5) };
}
/** One foot steps aside, the other one follows; back in the same way. */
export function foot(side, t) {
  const b = wrap(t, STEPS) / BEAT;
  const [out, back] = side > 0 ? [0, 3] : [1, 2];
  const k = [out, back].map((from) => smooth(from + 0.05, from + 0.9, b));
  const up = k.reduce((s, v) => s + 4 * v * (1 - v), 0);
  return { x: side * HIP + WIDE * (k[0] - k[1]), up: 3.6 * up };
}
/** The knees go to the front and a little apart. */
export function leg(side, t) {
  const { x, sunk } = hips(t);
  const at = foot(side, t);
  const joint = [x + side * HIP, -41 + sunk, 0];
  return bend(joint, [at.x, -2.6 - at.up, 0], [side * 0.5, 0, 1], BONES);
}

// ————— The hands: [beat, x, y, to the front], one row for every side.
const REST = (s) => [s * 12.5, -44.5, 3];
const LOW = (s) => [s * 15, -50, 8];
/** Both hands go with the hips, one is higher. */
const side = (to) => (s) => (s === to ? [s * 26, -80, 6] : [-s * 1, -61, 12]);
const up = (to) => (s) => (s === to ? [s * 21, -94, 3] : [s * 4, -97, 4]);
const clap = (s) => [s * 1.6, -67, 14];
const [R, L] = [1, -1];

const DANCES = {
  lead: [
    [0, REST],
    [2, side(R)],
    [4, side(L)],
    [6, side(R)],
    [8, side(L)],
    [10, up(R)],
    [12, up(L)],
    [14, up(R)],
    [16, REST],
  ],
  /** The first time it goes wrong and late, the second time it comes out. */
  copies: [
    [0, REST],
    [1.2, REST],
    [2.9, (s) => (s < 0 ? [-25, -66, 8] : LOW(s))],
    [5, (s) => (s > 0 ? [24, -72, 8] : LOW(s))],
    [7, side(L)],
    [8.6, side(L)],
    [10.8, (s) => (s > 0 ? [22, -88, 6] : [-17, -60, 10])],
    [12.9, (s) => (s < 0 ? [-20, -92, 5] : [16, -60, 10])],
    [14.6, clap],
    [16, REST],
    [18, side(R)],
    [20, side(L)],
    [22, side(R)],
    [24, side(L)],
    [26, up(R)],
    [28, up(L)],
    [30, up(R)],
    [32, REST],
  ],
  /** Hers is the way of the fan: one hand on the hip, the fan goes in an arc. */
  granny: [
    [0, REST],
    [2, (s) => (s < 0 ? [-27, -80, 6] : [14.5, -47, 3])],
    [3, (s) => (s < 0 ? [-21, -60, 11] : [14.5, -47, 3])],
    [4, (s) => (s < 0 ? [-7, -57, 13] : [14.5, -47, 3])],
    [5, (s) => (s < 0 ? [-21, -60, 11] : [14.5, -47, 3])],
    [6, (s) => (s < 0 ? [-27, -80, 6] : [14.5, -47, 3])],
    [7, (s) => (s < 0 ? [-21, -60, 11] : [14.5, -47, 3])],
    [8, (s) => (s < 0 ? [-7, -57, 13] : [14.5, -47, 3])],
    [10, (s) => (s < 0 ? [-20, -95, 4] : [26, -72, 6])],
    [12, (s) => (s < 0 ? [-5, -97, 5] : [26, -66, 6])],
    [14, (s) => (s < 0 ? [-20, -95, 4] : [26, -72, 6])],
    [16, REST],
  ],
  /** He keeps the beat with his hands and joins in at the end. */
  mate: [
    [0, REST],
    [1.4, (s) => [s * 11, -62, 13]],
    [2, clap],
    [3, (s) => [s * 11, -62, 13]],
    [4, clap],
    [5, (s) => [s * 11, -62, 13]],
    [6, clap],
    [7, (s) => [s * 11, -62, 13]],
    [8, clap],
    [10, up(R)],
    [12, up(L)],
    [14, up(R)],
    [16, REST],
  ],
  back: [
    [0, REST],
    [2, (s) => (s > 0 ? [23, -92, 4] : LOW(s))],
    [4, (s) => (s < 0 ? [-23, -92, 4] : LOW(s))],
    [6, (s) => (s > 0 ? [23, -92, 4] : LOW(s))],
    [8, (s) => (s < 0 ? [-23, -92, 4] : LOW(s))],
    [10, up(R)],
    [12, up(L)],
    [14, up(R)],
    [16, REST],
  ],
};
/** Seconds after which the hands of somebody repeat. */
export const round = (who) => DANCES[who].at(-1)[0] * BEAT;
const made = new Map();
export function armPoses(who, s) {
  const key = who + s;
  if (!made.has(key))
    made.set(
      key,
      poses(DANCES[who].map(([b, at]) => [b * BEAT, reach(s, at(s))])),
    );
  return made.get(key);
}
export const arm = (who, s, t) =>
  between(armPoses(who, s), [s * 9.6, -71, 0], [12, 16.5], wrap(t, round(who)));

/** The arms that hang while somebody walks or watches, and the goodbye. */
export const hangs = (s) => reach(s, REST(s));
export const wave = (from, to) => {
  const beats = Math.round((to - from - 2) / 0.44);
  return poses(
    [
      [from, ...REST(1)],
      ...Array.from({ length: beats + 1 }, (_, i) => [
        from + 1 + ((to - from - 2) * i) / beats,
        i % 2 ? 12 : 21,
        i % 2 ? -91 : -87,
        5,
      ]),
      [to, ...REST(1)],
    ].map(([t, ...at]) => [t, reach(1, at)]),
  );
};

/** Where the fan points in the picture: 90 is to the left, 180 is up. */
const POINTS = [30, 140, 96, 62, 96, 140, 96, 62, 162, 196, 162, 30];
export const fanning = POINTS.map((aim, i) => {
  const [t, { angles }] = armPoses("granny", -1)[i];
  const turn = aim - angles[0] - angles[2];
  return [t, turn - 360 * Math.round(turn / 360)];
});
/** In the hand that hangs. */
export const folded = 30 - hangs(-1).angles[0] - hangs(-1).angles[2];

export { BEAT, LOOP, PHRASE };
