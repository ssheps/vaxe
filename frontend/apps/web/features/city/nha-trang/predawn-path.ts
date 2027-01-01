/**
 * Before dawn. Four friends come jogging and train on the sand: one shows, three
 * repeat. Crabs look at them out of the bush, then run out, stand in the first row
 * and repeat as well. The last exercise is called a crab walk, and now the crabs
 * show. Who stands where and when is here; the exercises are in art/warmup.mjs.
 */
import {
  EYE,
  FAR,
  PERSON,
  along,
  cast,
  near,
  smooth,
  type Spot,
} from "../scene/camera.ts";
import { ways, type Run } from "./ways.ts";

export type Who = "tea" | "she" | "five" | "hero";
/** From the back to the front: who comes later in the list hides the others. */
export const names: Who[] = ["she", "five", "hero", "tea"];
export const SPOTS: Record<Who, Spot> = {
  tea: { x: -226, z: 1290 },
  she: { x: -112, z: 1330 },
  five: { x: -34, z: 1330 },
  hero: { x: 44, z: 1330 },
};
/** The first row. There is a gap to the people: legs and claws do not mix. */
export const ROW = 972;
export const crabs = ["first", "second", "third", "little"] as const;
export type Crab = (typeof crabs)[number];
export const PLACES: Record<Crab, number> = {
  first: -186,
  second: -126,
  third: -66,
  little: -11,
};
/** One unit of a drawn crab on the ground. */
export const SIZES: Record<Crab, number> = {
  first: 1.28,
  second: 1.28,
  third: 1.28,
  little: 1,
};

// ————— What happens when, in seconds. She shows the first one alone.
export type Set = { from: number; beat: number; count: number };
export const SQUATS: Set = { from: 6.6, beat: 1.7, count: 4 };
export const STARS: Set = { from: 14.6, beat: 1.3, count: 6 };
export const PEEKS = { first: 11.6, little: 15.4, second: 17.2 };
export const COME = 22.8;
export const NOTICES = 24.1;
export const AGREES = 26.4;
/** Now all together. */
export const SINK: Set = { from: 28.6, beat: 1.8, count: 4 };
export const RAISE: Set = { from: 36.8, beat: 2, count: 4 };
export const JUMPS: Set = { from: 46, beat: 2, count: 2 };
/** The little one lands on its back, he puts it on its legs again. */
export const FALLS = JUMPS.from + JUMPS.beat + 0.95;
export const HELPS = 53.7;
export const TURNED = 54.3;
/** Hands and feet on the sand and aside: this is called a crab walk. */
export const SITS = 59.4;
export const WALKS = [61.5, 63.8] as const;
export const LAUGHS = 66.4;
export const RISES = 68.6;
export const FIVES = 73.8;
export const LEAVE = 74.8;
export const LOOP = 82.5;
export const START = 1.6;
export const SETS = [SQUATS, STARS, SINK, RAISE, JUMPS];
export const ends = ({ from, beat, count }: Set) => from + beat * count;

const at = ({ x, z }: Spot): [number, number] => [x, z];
/** To the sea and back: a small way, for it is not easy. */
const aside = ({ x, z }: Spot, way: number): Run[] => [
  [WALKS[0], WALKS[0] + 1.9, [x - way, z]],
  [WALKS[1], WALKS[1] + 1.9, [x, z]],
];
const runs: Record<Who, Run[]> = {
  tea: [
    [0.3, 3.5, at(SPOTS.tea)],
    ...aside(SPOTS.tea, 34),
    [70.2, 72.7, [-231, 990]],
    [77.1, 80.6, [-120, 1040], [196, 1130]],
  ],
  she: [
    [0.9, 3.5, at(SPOTS.she)],
    ...aside(SPOTS.she, 30),
    [76.6, 79.3, [196, 1390]],
  ],
  five: [
    [1.5, 3.8, at(SPOTS.five)],
    ...aside(SPOTS.five, 30),
    [70.3, 72.9, [-106, 1000]],
    [76.7, 79.3, [196, 1180]],
  ],
  hero: [
    [2.1, 4.1, at(SPOTS.hero)],
    [50.2, 52.8, [-56, 1012]],
    [55.6, 58.2, at(SPOTS.hero)],
    ...aside(SPOTS.hero, 30),
    [76, 77.6, [196, 1330]],
  ],
};
const AWAY: Record<Who, Spot> = {
  tea: { x: 186, z: 1290 },
  she: { x: 196, z: 1330 },
  five: { x: 196, z: 1330 },
  hero: { x: 196, z: 1330 },
};
export const { place, moves, walks, stands } = ways(AWAY, runs, LOOP - 1);

/** They sit down in their own way: see the stances. */
export const seated = (): [number, number][] => [];
/** 0 stands, 1 is down on the sand: the shadow gets shorter. */
export const low = (_who: Who, t: number) =>
  smooth(SITS, SITS + 1.6, t) - smooth(RISES, RISES + 1.6, t);

/** The grass is a step higher than the sand. */
export const climbs = (p: Spot) => 12 * smooth(138, 158, p.x);
/** The lamps of the park are on the right: shadows lie towards the sea. */
export function shadow(p: Spot, sits = 0) {
  const top = { x: p.x - 1.5 * PERSON, z: p.z - 0.4 * PERSON };
  const { turn, wide, long } = cast(p, along(p, top));
  const here = 1 - smooth(116, 146, p.x);
  return { turn, wide, long: long * (1 - 0.45 * sits), dark: 0.3 * here };
}
/** The pool under the lamps; the sky gives a little light everywhere. */
export function light(who: Who, t: number) {
  const p = place(who, t);
  const s = near(p.z);
  const [x, y] = [FAR.x + p.x * s, FAR.y + EYE * s];
  const pool = Math.exp(-(((x - 785) / 120) ** 2 + ((y - 278) / 50) ** 2));
  return Math.round((0.82 + 0.18 * pool) * 20) / 20;
}
export const actors = names.map((who) => ({
  selector: `.${who}`,
  loop: LOOP,
  light: (t: number) => light(who, t),
  stands: (t: number) => stands(who, t),
}));
/** People are quicker in a training than on a walk. */
export const plays = [
  ...SETS.map((set) => [set.from - 0.4, ends(set) + 0.8]),
  [WALKS[0] - 0.4, LAUGHS + 1.6],
];
