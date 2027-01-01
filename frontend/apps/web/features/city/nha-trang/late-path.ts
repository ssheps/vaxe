/**
 * Two hours before sunset: beach volleyball, two against one, until a newcomer
 * joins him. They play a long rally, the ball falls right at the line, and a crab
 * comes out of the bush with a whistle and the score. Who stands where and when is
 * here; the flight and the bodies are counted in art/volley.mjs.
 */
import { PERSON, along, cast, smooth, type Spot } from "../scene/camera.ts";

export type Who = "girl" | "mate" | "lone" | "hero";
export const names: Who[] = ["mate", "girl", "lone", "hero"];
/** The side of the net: where its players look. */
export const SIDE: Record<Who, 1 | -1> = {
  girl: 1,
  mate: 1,
  lone: -1,
  hero: -1,
};

/** The net goes away from the viewer, so the flight is seen from the side. */
export const NET = { x: -90, near: 870, far: 1500, high: 150, low: 86 };
export const COURT = { west: -268, east: 95, near: 900, far: 1480 };

type How = "serve" | "bump" | "set" | "spike";
export type Touch = { t: number; who: Who; how: How; x: number; z: number };

// Two against one: he cannot be everywhere.
const first: Touch[] = [
  { t: 0.9, who: "girl", how: "serve", x: -205, z: 1085 },
  { t: 2.35, who: "lone", how: "bump", x: 12, z: 1370 },
  { t: 3.8, who: "mate", how: "bump", x: -172, z: 1350 },
];
export const MISS = { t: 5.14, x: -44, z: 1262 };
/** Where the ball stops and waits for him. */
export const RESTS: Spot = { x: -25, z: 1290 };

/** The newcomer: he is called, takes off the sandals, gives five and is in. */
export const CALLS = 6.04;
export const ENTERS = 5.6;
export const SANDALS: Spot = { x: 78, z: 1540 };
export const COMES = 7.5;
export const BARE = 8.5;
export const FIVE = 10.9;
export const TAKES = 12.8;
export const SERVE = 14.4;

// The long rally: every touch a little sooner than the one before.
const second: Touch[] = [
  { t: SERVE, who: "lone", how: "serve", x: 6, z: 1392 },
  { t: SERVE + 1.45, who: "mate", how: "bump", x: -208, z: 1380 },
  { t: SERVE + 2.85, who: "girl", how: "set", x: -124, z: 1120 },
  { t: SERVE + 4.35, who: "hero", how: "bump", x: 48, z: 1190 },
  { t: SERVE + 5.75, who: "lone", how: "bump", x: -22, z: 1362 },
  { t: SERVE + 7.2, who: "girl", how: "bump", x: -214, z: 1072 },
  { t: SERVE + 8.5, who: "mate", how: "set", x: -142, z: 1335 },
  { t: SERVE + 9.75, who: "hero", how: "bump", x: 44, z: 1172 },
  { t: SERVE + 11.1, who: "lone", how: "set", x: -12, z: 1325 },
  { t: SERVE + 12.5, who: "hero", how: "spike", x: -62, z: 1195 },
];
export const rallies = [first, second];
export const touches = [...first, ...second];
export const SPIKE = SERVE + 12.5;
/** On the sand, a palm from the line. */
export const LANDS = { t: SPIKE + 0.55, x: -260, z: 968 };
export const LIES: Spot = { x: -257, z: 962 };
/** She throws herself after it and lies there, looking at the ball. */
export const DIVES = LANDS.t - 0.3;
export const RISES = LANDS.t + 1.5;
export const UP = RISES + 1.7;

/** The judge. */
export const CRAB = {
  comes: LANDS.t + 1.9,
  there: LANDS.t + 3.5,
  whistles: LANDS.t + 3.9,
  flips: LANDS.t + 5.3,
  leaves: LANDS.t + 15.4,
  away: LANDS.t + 17.2,
};
/** They turn round one after another, and it takes them a moment to believe it. */
export const TURNS: Record<Who, number> = {
  lone: CRAB.whistles + 0.3,
  mate: CRAB.whistles + 0.45,
  hero: CRAB.whistles + 0.35,
  girl: CRAB.whistles + 0.7,
};
export const JOY = CRAB.flips + 1.7;
export const CALMS = JOY + 4.6;

export const GOES = CALMS + 0.5;
export const BACK = GOES + 3.9;
export const SHOD = BACK + 1.1;
export const LEAVES = SHOD + 1.5;
export const GONE = LEAVES + 1.9;
/** Meanwhile she brings the ball back. */
export const FETCH = CALMS + 0.4;
export const PICKS = FETCH + 3;
export const LOOP = Math.ceil(GONE + 1.2);
/** The guest opens the page just before he misses the ball. */
export const START = 3.4;

const HOME: Record<Who, Spot> = {
  girl: { x: -205, z: 1085 },
  mate: { x: -198, z: 1385 },
  lone: { x: 4, z: 1400 },
  hero: { x: 190, z: 1640 },
};
type Run = [from: number, to: number, x: number, z: number];
const touch = (i: number) => {
  const one = touches[i];
  if (!one) throw new Error(`No touch ${i}`);
  return one;
};
/** To the ball: there a little before it comes. */
const meets = (i: number, before: number): Run => {
  const { t, x, z } = touch(i);
  return [t - before, t - 0.28, x, z];
};
const runs: Record<Who, Run[]> = {
  girl: [
    meets(5, 1.15),
    meets(8, 1.35),
    [SPIKE - 0.95, SPIKE - 0.1, -146, 1042],
    [DIVES - 0.12, LANDS.t + 0.16, -169, 992],
    [FETCH, FETCH + 1.15, -231, 970],
    [PICKS + 1, PICKS + 2.4, HOME.girl.x, HOME.girl.z],
  ],
  mate: [
    meets(2, 1.1),
    meets(4, 1),
    meets(9, 1.15),
    [SPIKE - 1.15, SPIKE - 0.42, -116, 1312],
    [LANDS.t + 0.5, LANDS.t + 1.5, -184, 1372],
    [CALMS + 1, CALMS + 2.2, HOME.mate.x, HOME.mate.z],
  ],
  lone: [
    meets(1, 0.95),
    [3.95, 5.15, 0, 1335],
    [TAKES - 1.45, TAKES - 0.95, 1, 1298],
    meets(3, 1.25),
    meets(7, 1.25),
    meets(11, 1.2),
    [CALMS + 2.4, CALMS + 3.6, HOME.lone.x, HOME.lone.z],
  ],
  hero: [
    [ENTERS, COMES, SANDALS.x, SANDALS.z],
    [BARE, FIVE - 0.35, 52, 1340],
    [FIVE + 0.5, FIVE + 2.2, 54, 1205],
    meets(6, 1.1),
    meets(10, 1.1),
    [SPIKE - 1.35, SPIKE - 0.5, -62, 1195],
    [LANDS.t + 0.3, LANDS.t + 1.5, 56, 1190],
    [GOES, BACK, SANDALS.x, SANDALS.z],
    [LEAVES, GONE, HOME.hero.x, HOME.hero.z],
  ],
};
export function place(who: Who, t: number): Spot {
  let p = HOME[who];
  for (const [from, to, x, z] of runs[who]) {
    if (t <= from) break;
    const k = smooth(from, to, t);
    p = { x: p.x + (x - p.x) * k, z: p.z + (z - p.z) * k };
  }
  return p;
}
export const moves = (who: Who) =>
  runs[who].map(([from, to]) => [from, to] as const);
export const stands = (who: Who, t: number) => {
  const [a, b] = [place(who, t - 0.05), place(who, t + 0.05)];
  return Math.hypot(a.x - b.x, a.z - b.z) < 0.5;
};
/** While they play, they are quicker than in a calm scene. */
export const plays = [
  [0, MISS.t + 0.5],
  [SERVE - 1.4, UP],
] as const;

/** The grass is a step higher than the sand. */
export const climbs = (p: Spot) => 12 * smooth(138, 158, p.x);
/** The sun is over the city and still high: shadows lie towards the sea. */
export function shadow(p: Spot) {
  const top = { x: p.x - 1.75 * PERSON, z: p.z - 0.45 * PERSON };
  return { ...cast(p, along(p, top)), dark: 0.24 };
}

const light = () => 1;
export const actors = names.map((who) => ({
  selector: `.${who}`,
  loop: LOOP,
  light,
  stands: (t: number) => stands(who, t),
}));
