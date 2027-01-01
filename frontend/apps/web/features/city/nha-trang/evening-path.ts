/**
 * The evening. Four sit on a plaid with a lantern when the fifth comes running: he
 * is late for the sunset, and there is no room for him. One stands up, and they
 * play charades, until far away lights go on and all five run there. Then four
 * crabs sit down in the same place. Who stands where and when is here; the bodies
 * are counted in art/charades.mjs.
 */
import {
  EYE,
  FAR,
  FOCUS,
  PERSON,
  SITS,
  along,
  cast,
  near,
  smooth,
  type Spot,
} from "../scene/camera.ts";
import { ways, type Run } from "./ways.ts";

export type Who = "hero" | "tea" | "she" | "he" | "five";
/** From the back to the front: who comes later in the list hides the others. */
export const names: Who[] = ["he", "she", "tea", "hero", "five"];

export const PLAID = { left: -212, right: -46, near: 1080, far: 1176 };
export const SEATS: Record<Exclude<Who, "five">, Spot> = {
  tea: { x: -186, z: 1126 },
  hero: { x: -148, z: 1126 },
  she: { x: -110, z: 1126 },
  he: { x: -72, z: 1126 },
};
/** Where they move to, shoulder to shoulder: still no room for the fifth. */
export const CLOSE: typeof SEATS = {
  tea: { x: -193, z: 1126 },
  hero: { x: -159, z: 1126 },
  she: { x: -125, z: 1126 },
  he: { x: -91, z: 1126 },
};
export const LANTERN: Spot = { x: -22, z: 1072 };
/** Where the one who shows something stands. */
export const STAGE: Spot = { x: -238, z: 1022 };

// ————— What happens when, in seconds.
export const COMES = 2.1;
/** The phone is up: a sunset. She points to the stars. */
export const ASKS = 8.5;
export const STARS = 9.7;
export const LAUGHS = 10.1;
export const HIDES = 12.5;
/** They move closer one after another, and he sees that it is not enough. */
export const MOVES = { tea: 13, hero: 13.3, she: 13.6, he: 13.9 };
export const TRIES = 15.5;
export const SHRUGS = 19.2;
/** The one who shows gives his place away. */
export const OFFERS = 20.6;
/** He shows a crab, the real one looks at him out of the bush. */
export const MIMES = 24.3;
export const PEEKS = 26.4;
export const GUESSED = 29.6;
/** The late one shows the sunset he has missed: the sun goes down. */
export const SUN = 36;
export const SINKS = 37.2;
export const DOWN = 41;
/** The bulbs go on one after another, and everybody sees it. */
export const LIGHTS = 40.7;
export const NOTICED = 41.7;
export const TURNS = 42.9;
/** He takes the lantern, she gathers the plaid. */
export const LIFTS = 49.2;
export const GATHERS = 50;
export const FOLDED = 50.9;
/** From here they are too far to see the steps; then they come to the lights. */
export const LEAVES = { five: 56, hero: 56, she: 56, he: 58.5, tea: 59.5 };
export const ARRIVE = { five: 65, hero: 65.4, she: 65.8, he: 67.4, tea: 68.4 };
/** Where the door is: how far, and the place of each one in the picture. */
const DOOR = 7600;
const ENTERS = { five: 757, hero: 765, she: 773, he: 782, tea: 749 };
/** Four crabs come, sit down and talk. */
export const CRABS = { come: 58.6, sit: 62.6, scatter: 74.2, away: 76.2 };
export const DARK = 72.4;
/** The next evening: the plaid is thrown open, the lantern stands. */
export const THROWS = 80;
export const SPREAD = 80.9;
export const PUTS = 80.4;
export const LOOP = 88;
/** The guest sees four friends, and in a second the fifth comes. */
export const START = 1;

/** When everybody sits; the first and the last one are the same evening. */
export const SEATED: Record<Who, [down: number, up: number][]> = {
  tea: [
    [-4, 46.5],
    [82.4, 200],
  ],
  hero: [
    [-4, 17.4],
    [36.2, 45.5],
    [82.6, 200],
  ],
  she: [
    [-4, 45.7],
    [82.8, 200],
  ],
  he: [
    [-4, 45.3],
    [83, 200],
  ],
  five: [[24.9, 31.7]],
};
export const seated = (who: Who) => SEATED[who];

/** Where the crabs sit: a half circle, the one in the middle shrugs. */
export const crabs = ["first", "second", "third", "fourth"] as const;

const at = ({ x, z }: Spot): [number, number] => [x, z];
/** They are inside; from there they get behind the edge of the picture. */
const unseen = (x: number, z: number): Run => [70, 70.03, [x, z]];
const runs: Record<Who, Run[]> = {
  five: [
    [COMES, 5, [8, 1130]],
    [14.9, 15.5, [-32, 1128]],
    [22.4, 24.8, [-62, 1062], at({ x: -159, z: 1062 }), at(CLOSE.hero)],
    [33.6, 35.4, [-176, 1062], at(STAGE)],
    [47.4, ARRIVE.five, [-228, 1190], [-150, 1500], [-85, 3930]],
    unseen(192, 1560),
  ],
  hero: [
    [MOVES.hero, MOVES.hero + 0.7, at(CLOSE.hero)],
    [21.5, 23.6, [-172, 1062], at(STAGE)],
    [25.4, 26.1, [-201, 1022]],
    [26.8, 27.5, [-239, 1022]],
    [28.2, 28.9, [-202, 1022]],
    [32.1, 33.9, [-190, 1000], [-140, 1000]],
    [34.4, 35.6, at(CLOSE.hero)],
    [47.3, ARRIVE.hero, [-122, 1500], [-60, 4020]],
    unseen(222, 1330),
    [74.9, 79.2, [-148, 1250]],
    [80.9, 82.5, at(SEATS.hero)],
  ],
  she: [
    [MOVES.she, MOVES.she + 0.7, at(CLOSE.she)],
    [47.5, ARRIVE.she, [-78, 1500], [-30, 4120]],
    unseen(204, 1290),
    [76, 79.8, [-106, 1252]],
    [81.1, 82.35, at(SEATS.she)],
  ],
  he: [
    [MOVES.he, MOVES.he + 0.7, at(CLOSE.he)],
    [47, 48.3, [-30, 1126], [0, 1076]],
    [50.8, ARRIVE.he, [-20, 1500], [6, 3800]],
    unseen(178, 1150),
    [76.9, 79.3, [0, 1076]],
    [81.4, 82.8, [-36, 1126], at(SEATS.he)],
  ],
  tea: [
    [MOVES.tea, MOVES.tea + 0.7, at(CLOSE.tea)],
    [48.5, 49.1, [-228, 1128]],
    [51.8, ARRIVE.tea, [-176, 1500], [-150, 3900]],
    unseen(180, 1240),
    [74.5, 79.2, [-160, 1246], [-228, 1128]],
    [81.6, 82.3, at(SEATS.tea)],
  ],
};
const sand = ways({ ...SEATS, five: { x: 192, z: 1560 } }, runs, LOOP);

export const { moves, walks, stands } = sand;
/**
 * Near us people run as people do. Far away they come to the lights evenly in the
 * picture: the real way there is too long for one evening.
 */
export function place(who: Who, t: number): Spot {
  const [from, to] = [LEAVES[who], ARRIVE[who]];
  if (t <= from || t >= 70) return sand.place(who, t);
  const start = sand.place(who, from);
  const k = Math.min(1, (t - from) / (to - from));
  const s = near(start.z) + (near(DOOR) - near(start.z)) * k;
  const x = start.x * near(start.z) * (1 - k) + (ENTERS[who] - FAR.x) * k;
  return { x: x / s, z: FOCUS / s };
}

/** 0 stands, 1 sits on the plaid. */
export const low = (who: Who, t: number) =>
  seated(who).reduce(
    (sum, [down, up]) =>
      sum + smooth(down, down + SITS, t) - smooth(up, up + SITS, t),
    0,
  );

/** At the door, no bigger than a lamp, everybody goes in. */
export const seen = (who: Who, t: number) =>
  t < 70 ? 1 - smooth(ARRIVE[who] - 0.5, ARRIVE[who], t) : 1;

/** How much of the plaid lies, from its left end. */
export const spread = (t: number) =>
  t < FOLDED
    ? 1 - 0.9 * smooth(GATHERS, FOLDED, t)
    : 0.1 + 0.9 * (1 - (1 - smooth(THROWS - 0.1, SPREAD, t)) ** 2);

/** The grass is a step higher than the sand. */
export const climbs = (p: Spot) =>
  p.z > 1700 ? 0 : 12 * smooth(138, 158, p.x);
/** The lamps of the park are on the right: shadows lie towards the sea. */
export function shadow(p: Spot, sits = 0) {
  const top = { x: p.x - 1.5 * PERSON, z: p.z - 0.4 * PERSON };
  const { turn, wide, long } = cast(p, along(p, top));
  const here = 1 - smooth(116, 146, p.x);
  return {
    turn,
    wide,
    long: long * (1 - 0.45 * sits),
    dark: (0.34 - 0.12 * sits) * here,
  };
}

/** Where the light of the lantern is. */
const lit = (t: number): Spot =>
  t > LIFTS && t < PUTS ? place("he", t) : LANTERN;
/** The pool under the lamps, the lantern, and a little of the city everywhere. */
export function light(who: Who, t: number) {
  const p = place(who, t);
  const s = near(p.z);
  const [x, y] = [FAR.x + p.x * s, FAR.y + EYE * s];
  const pool = Math.exp(-(((x - 785) / 120) ** 2 + ((y - 278) / 50) ** 2));
  const { x: lx, z: lz } = lit(t);
  const lantern = Math.exp(
    -(((p.x - lx) / 210) ** 2 + ((p.z - lz) / 260) ** 2),
  );
  // By small steps: every change of the light repaints the whole person.
  const all = 0.72 + 0.16 * pool + 0.22 * lantern;
  return Math.round(Math.min(1, all) * 20) / 20;
}

export const actors = names.map((who) => ({
  selector: `.${who}`,
  loop: LOOP,
  light: (t: number) => light(who, t),
  stands: (t: number) => stands(who, t),
}));
