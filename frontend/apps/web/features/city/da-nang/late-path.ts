/**
 * Two hours before sunset: three kick a feather shuttlecock, it flies off to a
 * girl who passes by, she plays with them and goes on. Who stands where and when
 * is here, the flight and the kicks are counted in art/shuttle.mjs.
 */
import {
  PERSON,
  along,
  cast,
  journey,
  smooth,
  type Spot,
} from "../scene/camera.ts";

const TURN: [number, number] = [8, 3900];
const BEHIND: [number, number] = [216, 5700];
const BUSH: [number, number] = [175, 700];
/** Where the shuttlecock finds her, beside the bench, and her place in the game. */
export const HERE = { x: -124, z: 1000 };
export const PLACE = { x: -106, z: 1245 };
const PACE = 76;

// Seconds.
const ENTER = 7;
const comes = journey(
  [BUSH, [80, 750], [-40, 840], [-122, 925], [HERE.x, HERE.z]],
  PACE,
);
export const STOP = ENTER + (comes.times.at(-1) ?? 0);
/** She kicks it, it falls on the bench beside the cat. */
export const STRAY = STOP + 0.5;
export const FALLS = STRAY + 1.05;
/** She takes it from the bench and goes to the three. */
export const TAKES = FALLS + 3.7;
export const JOINS = TAKES + 1.8;
const joins = journey(
  [
    [HERE.x, HERE.z],
    [-122, 1100],
    [PLACE.x, PLACE.z],
  ],
  PACE,
);
export const SERVES = JOINS + (joins.times.at(-1) ?? 0) + 0.9;
/** They play together, then she has to go. */
export const CATCH = SERVES + 13.94;
export const LEAVE = CATCH + 2.9;
const goes = journey(
  [[PLACE.x, PLACE.z], [-152, 1480], [-152, 1900], [-60, 2700], TURN, BEHIND],
  80,
);
export const GONE = LEAVE + (goes.times.at(-1) ?? 0);
export const LOOP = Math.ceil(GONE + 1);
/** The guest opens the page while the three play and she is behind the bush. */
export const START = STOP - 8;

/** They step back to let her in, and later close the ring again. */
const ring = {
  west: [
    { x: -236, z: 1440 },
    { x: -224, z: 1418 },
  ],
  east: [
    { x: 26, z: 1455 },
    { x: 64, z: 1440 },
  ],
  far: [
    { x: -84, z: 1630 },
    { x: -42, z: 1612 },
  ],
} as const;
export type Who = "west" | "east" | "far" | "guest";
const WIDER = JOINS + 0.7;
const CLOSER = LEAVE + 2.6;
const STEP = 1.1;

export function guest(t: number): Spot {
  if (t < JOINS)
    return comes.place(Math.min(Math.max(0, t - ENTER), STOP - ENTER - 0.001));
  if (t < LEAVE)
    return joins.place(Math.min(t - JOINS, (joins.times.at(-1) ?? 0) - 0.001));
  return goes.place(Math.min(t, GONE - 0.001) - LEAVE);
}
export function place(who: Who, t: number): Spot {
  if (who === "guest") return guest(t);
  const [near, wide] = ring[who];
  const k = smooth(WIDER, WIDER + STEP, t) - smooth(CLOSER, CLOSER + STEP, t);
  return {
    x: near.x + k * (wide.x - near.x),
    z: near.z + k * (wide.z - near.z),
  };
}
export function stands(who: Who, t: number) {
  if (who !== "guest")
    return ![WIDER, CLOSER].some((from) => t > from && t < from + STEP);
  const [a, b] = [guest(t - 0.05), guest(t + 0.05)];
  return Math.hypot(a.x - b.x, a.z - b.z) < 0.5;
}

/** The low sun is on the left, behind the viewer; the bridge gives some shade. */
const shade = (z: number) =>
  smooth(3560, 3760, z) * (1 - smooth(6200, 6600, z));
export const light = (p: Spot) => 1 - 0.3 * shade(p.z);
/** The same sun as in art/da-nang.mjs: 18° high, shadows go right and forward. */
export const SUN = { x: 2.62, z: 1.58 };
export function shadow(p: Spot) {
  const top = { x: p.x + SUN.x * PERSON, z: p.z + SUN.z * PERSON };
  return { ...cast(p, along(p, top)), dark: 0.34 * (1 - shade(p.z)) };
}

export const names: Who[] = ["far", "west", "east", "guest"];
export const actors = names.map((who) => ({
  selector: `.${who}`,
  loop: LOOP,
  light: (t: number) => light(place(who, t)),
  stands: (t: number) => stands(who, t),
}));
