/**
 * Before sunrise: three people do slow exercises with fans, a newcomer comes with
 * a fan of their own, gets a place, falls behind, catches up, and all four walk
 * away together. How the bodies and the fans move is counted in art/fans.mjs.
 */
import type { Spot } from "../scene/camera.ts";
import * as lamplight from "./lamplight.ts";

/** Seconds: one round of the exercise, its last part is a rest. */
export const ROUND = 16;
export const REST = 14.5;
/** Two rounds of the three, a pause to make room, three rounds of the four. */
export const FIRST = 32;
export const WELCOME = FIRST + 2 * ROUND;
export const JOIN = WELCOME + 4;
export const END = JOIN + 3 * ROUND;
/** The newcomer repeats after the others, later catches up. */
export const LAG = [1.2, 0.6, 0];

type Key = { t: number; x: number; z: number };
/** Goes on from the last moment through these places at this pace. */
const go = (keys: Key[], pace: number, ...places: [number, number][]) =>
  places.reduce((all, [x, z]) => {
    const last = all.at(-1);
    const way = last ? Math.hypot(x - last.x, z - last.z) : 0;
    return [...all, { t: (last?.t ?? 0) + way / pace, x, z }];
  }, keys);
const wait = (keys: Key[], t: number) => {
  const last = keys.at(-1);
  return last ? [...keys, { ...last, t }] : keys;
};

// From the right edge behind the bush and past the bench on its left.
const enters = (t: number, ...places: [number, number][]) =>
  go(
    [{ t, x: 175, z: 700 }],
    63,
    [80, 780],
    [-30, 865],
    [-115, 945],
    [-148, 1030],
    ...places,
  );
const PACE = 68;
const DARK = 3330;

const lead = go(
  wait(enters(12, [-165, 1500]), END + 7.4),
  PACE,
  [-120, 1700],
  [-120, DARK],
);
const far = go(
  wait(enters(14.4, [-140, 1370], [-60, 1460], [20, 1480]), END + 7.8),
  PACE,
  [-10, 1640],
  [-10, DARK],
);
const near = go(
  go(
    wait(
      go(wait(enters(17, [-100, 1290]), WELCOME + 1.2), 25, [-75, 1290]),
      END + 7,
    ),
    PACE,
    [-60, 1477],
  ),
  PACE,
  [-60, DARK],
);
const guest = go(
  go(
    wait(
      go(
        wait(enters(WELCOME - 10.4, [-180, 1060]), WELCOME + 2.2),
        42,
        [-198, 1120],
      ),
      END + 5.5,
    ),
    84,
    [-150, 1477],
  ),
  PACE,
  [-150, DARK],
);

export const walkers = { lead, far, near, guest };
export type Who = keyof typeof walkers;
export const names = Object.keys(walkers) as Who[];

const last = (keys: Key[]) => keys.at(-1) ?? { t: 0, x: 0, z: 1 };
export const GONE = Math.max(...names.map((who) => last(walkers[who]).t));
export const LOOP = Math.ceil(GONE + 1);
/** The guest of the site comes when the newcomer appears from behind the bush. */
export const START = WELCOME - 10;

/** Before the first and after the last place they wait where nobody sees them. */
export function place(who: Who, seconds: number): Spot {
  const keys = walkers[who];
  const i = keys.findIndex((key) => key.t > seconds);
  const b = keys[i < 0 ? keys.length - 1 : i] ?? last(keys);
  const a = keys[Math.max(0, i < 0 ? keys.length - 1 : i - 1)] ?? b;
  const k = b.t > a.t ? (seconds - a.t) / (b.t - a.t) : 0;
  return { x: a.x + k * (b.x - a.x), z: a.z + k * (b.z - a.z) };
}
export function stands(who: Who, seconds: number) {
  const [a, b] = [place(who, seconds - 0.05), place(who, seconds + 0.05)];
  return Math.hypot(a.x - b.x, a.z - b.z) < 0.5;
}

/** The sky already gives some light of its own, except under the bridge. */
export const light = (p: Spot) =>
  Math.min(1, 0.76 * lamplight.light(p) + 0.26 * lamplight.dusk(p.z));
export const shadow = (p: Spot, lamp: Spot) => {
  const cast = lamplight.shadow(p, lamp);
  return { ...cast, dark: 0.6 * cast.dark };
};

/** The cat on the bench wakes up in the last round, stretches and lies down. */
export const WAKES = JOIN + 2 * ROUND + 2;
export const STRETCH = 7.5;

export const actors = names.map((who) => ({
  selector: `.${who}`,
  loop: LOOP,
  light: (t: number) => light(place(who, t)),
  stands: (t: number) => stands(who, t),
}));
