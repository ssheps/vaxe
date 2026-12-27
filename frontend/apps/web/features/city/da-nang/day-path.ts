/** Day: two drink coffee in the shade, a third comes, sits down and later goes. */
import {
  PERSON,
  above,
  along,
  cast,
  journey,
  near,
  smooth,
  type Spot,
} from "../scene/camera.ts";

/** The support of the bridge on this bank, in the units of the drawing. */
export const PIER = { x: 820, width: 18, foot: 241 };

/** Seconds to turn the back to the bench, step by step. */
export const TURNS = 1.9;
const SEAT = { x: 8, z: 985 };
// Far behind the bridge the way turns to the lawn, and the support hides it.
const TURN: [number, number] = [SEAT.x, 3900];
const BEHIND: [number, number] = [216, 5700];
const walk = journey(
  [
    BEHIND,
    TURN,
    [SEAT.x, 1012],
    TURNS + 0.5,
    [SEAT.x, SEAT.z],
    47,
    [SEAT.x, 1012],
    TURN,
    BEHIND,
  ],
  80,
);
const [, , come = 0, , seated = 0, rise = 0] = walk.times;

// Seconds.
export const COME = come;
export const SIT = seated;
export const RISE = rise;
export const GONE = walk.times.at(-1) ?? 0;
export const LOOP = Math.ceil(GONE + 14);
/** The guest opens the page ten seconds before the third friend is there. */
export const START = come - 10.5;
export const place = (seconds: number) =>
  walk.place(seconds < GONE ? seconds : 0);

const shade = (z: number) =>
  smooth(3560, 3760, z) * (1 - smooth(6200, 6600, z));

/** 1 in the sun, a little less under the palm and under the bridge. */
export function light(p: Spot) {
  const palm = 1 - smooth(1060, 1190, p.z);
  return (1 - 0.14 * palm) * (1 - 0.3 * shade(p.z));
}

/** The same sun as in art/da-nang.mjs: shadows lie forward, a little to the left. */
export function shadow(p: Spot) {
  const top = { x: p.x - 0.225 * PERSON, z: p.z + 0.84 * PERSON };
  const open = smooth(1060, 1190, p.z) * (1 - shade(p.z));
  return { ...cast(p, along(p, top)), dark: 0.36 * open };
}

/** Gulls come from behind the viewer and fly along the river to the sea. */
export const FLOCK = { LOOP: 92, GONE: 80, START: 2.2, SPAN: 82 };
const GULLS = [
  { x: 0, up: 0, z: 0 },
  { x: 150, up: 70, z: 420 },
  { x: -120, up: -110, z: 760 },
];
export const gulls = GULLS.map((_, i) => i);

/** They only look slower the farther they are: the speed is always the same. */
export function gull(i: number, seconds: number) {
  const from = GULLS[i] ?? { x: 0, up: 0, z: 0 };
  const way = 620 * seconds;
  const soar = Math.sin(seconds * 0.9 + i * 2.1);
  const p = {
    x: -460 + from.x - 0.315 * way + 26 * soar,
    z: 2300 + from.z + way,
  };
  const height = 860 + from.up + 0.07 * way + 22 * Math.cos(seconds * 0.7 + i);
  return { ...above(p, height), size: near(p.z) };
}

export const actors = [
  {
    selector: ".guest",
    loop: LOOP,
    light: (t: number) => light(place(t)),
    stands: (t: number) => !walk.moves(t) || (t > COME && t < RISE),
  },
];
