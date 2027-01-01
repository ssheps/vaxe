/**
 * The last half an hour before sunset. Four have agreed to meet it together and do
 * not know each other: one brings a mat, one a flask of tea, two friends a board
 * game. They look round, compare their phones, and then sit on one mat. Who stands
 * where and when is here; the bodies are counted in art/meeting.mjs.
 */
import {
  PERSON,
  SITS,
  along,
  cast,
  smooth,
  type Spot,
} from "../scene/camera.ts";

export type Who = "hero" | "tea" | "she" | "he";
/** From the back to the front: who comes later in the list hides the others. */
export const names: Who[] = ["he", "she", "tea", "hero"];

/** The mat on the sand; it unrolls from the right end to the left one. */
export const MAT = { left: -196, right: -54, near: 1082, far: 1168 };
export const MIDDLE = (MAT.near + MAT.far) / 2;
/** Where everybody sits, the backs to the viewer, the faces along the shore. */
export const SEATS: Record<Who, Spot> = {
  tea: { x: -177, z: 1126 },
  hero: { x: -142, z: 1126 },
  she: { x: -107, z: 1126 },
  he: { x: -72, z: 1126 },
};
export const FLASK: Spot = { x: -209, z: 1116 };
export const BOX: Spot = { x: -24, z: 1116 };

// ————— What happens when, in seconds.
/** They look round and do not know each other. */
export const LOST = 9.4;
/** Two meet each other's eyes and turn to the sea at once. */
export const MEETS = 13.2;
/** He lifts the phone with the screen out, like a sign in an airport. */
export const SIGN = 17.2;
/** The others find the same picture on theirs. */
export const SAME: Record<Exclude<Who, "hero">, number> = {
  tea: 21.3,
  she: 22.1,
  he: 22.9,
};
export const LAUGHS = 23.4;
export const HIDES = 27.2;
/** The mat touches the sand, runs by itself and lies. */
export const LAID = 31;
export const PUSH = 31.4;
export const PUSHES = 0.46;
const PUSHED = 0.1;
/** Then it runs on with the speed that the hands gave it. */
export const FLAT = PUSH + PUSHES + ((1 - PUSHED) / PUSHED) * PUSHES;
/** Tea into the cap of the flask. */
export const POURS = 31.2;
export const SIT: Record<Who, number> = {
  tea: 37.6,
  hero: 38.4,
  she: 39.2,
  he: 40.6,
};
/** The box gets on the sand and leaves it. */
export const PUTS = 37.9;
export const CHEERS = 56;
export const RISE: Record<Who, number> = {
  he: 68.4,
  hero: 68.8,
  she: 69.3,
  tea: 70.1,
};
export const TAKES = 72.1;
/** He rolls the mat up, going along it. */
export const ROLLS = 73.6;
export const ROLLED = 77.1;
export const LIFTS = 77.3;
export const LOOP = 84;
/** The guest opens the page when the last of the four comes out of the bush. */
export const START = 6.2;

/** The crab: out of the bush with a shell, home, and then to the box. */
export const CRAB = {
  comes: 23.6,
  there: 25.3,
  hides: 28.3,
  hidden: 30,
  back: 41.2,
  settles: 42.8,
  leaves: 69.8,
  away: 71.6,
};

type Run = [from: number, to: number, ...points: [x: number, z: number][]];
const HOME: Record<Who, Spot> = {
  tea: { x: 180, z: 1330 },
  she: { x: 212, z: 1600 },
  he: { x: 226, z: 1640 },
  hero: { x: 150, z: 1000 },
};
const seat = (who: Who): [number, number] => [SEATS[who].x, SEATS[who].z];
const runs: Record<Who, Run[]> = {
  tea: [
    [0.2, 5.2, [-222, 1230]],
    [25.2, 26.2, [-204, 1205]],
    [35.3, 36.7, seat("tea")],
    [71.8, 73, [-168, 1216]],
    [73.9, 76, [-16, 1236]],
    [79.3, 82, [178, 1250]],
  ],
  she: [
    [2.2, 6.6, [-30, 1405]],
    [24.6, 25.9, [18, 1338]],
    [34.9, 37.9, [-104, 1196], seat("she")],
    [71, 72.4, [-88, 1216]],
    [73.7, 75.1, [26, 1240]],
    [79, 81.3, [176, 1250]],
  ],
  he: [
    [3, 7.3, [16, 1400]],
    [24.9, 26.1, [64, 1332]],
    [34.6, 37, [-45, 1130]],
    [39.2, 39.8, seat("he")],
    [70.3, 70.9, [-45, 1130]],
    [73, 74.8, [68, 1212]],
    [78.7, 80.5, [176, 1215]],
  ],
  hero: [
    [5.6, 9.2, [-112, 1030]],
    [27.9, 29.8, [-19, 1118]],
    [34, 37.3, [-62, 1062], [-136, 1068], seat("hero")],
    [70.5, 72.6, [-150, 1080], [-221, 1104]],
    [ROLLS, ROLLED, [-221 + MAT.right - MAT.left, 1104]],
    [79.2, 82.3, [HOME.hero.x, 1000]],
  ],
};
/** Quickly gains its pace, keeps it and quickly stops. */
const paced = (from: number, to: number, t: number) => {
  const all = to - from;
  const ramp = Math.min(0.4, all / 3);
  const s = Math.min(all, Math.max(0, t - from));
  const top = 1 / (all - ramp);
  if (s < ramp) return (top * s * s) / (2 * ramp);
  if (s > all - ramp) return 1 - (top * (all - s) ** 2) / (2 * ramp);
  return top * (s - ramp / 2);
};
const between = (a: Spot, b: Spot, k: number): Spot => ({
  x: a.x + (b.x - a.x) * k,
  z: a.z + (b.z - a.z) * k,
});
/** Along a broken line: `k` is the share of its whole length. */
function onWay(from: Spot, points: Spot[], k: number): Spot {
  const long = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, b.z - a.z);
  const before = (i: number) => points[i - 1] ?? from;
  let left = k * points.reduce((sum, p, i) => sum + long(before(i), p), 0);
  for (const [i, to] of points.entries()) {
    const part = long(before(i), to);
    if (left <= part) return between(before(i), to, part ? left / part : 1);
    left -= part;
  }
  return points.at(-1) ?? from;
}
export function place(who: Who, t: number): Spot {
  let p = HOME[who];
  for (const [from, to, ...points] of runs[who]) {
    if (t <= from) break;
    const way = points.map(([x, z]) => ({ x, z }));
    p = onWay(p, way, paced(from, to, t));
  }
  // Behind the edge everybody goes back to where he comes from.
  return t > LOOP - 1 ? HOME[who] : p;
}
export const moves = (who: Who) =>
  runs[who].map(([from, to]) => [from, to] as const);
/** Every walk: when, and to which side of the picture it goes. */
export const walks = (who: Who) =>
  moves(who).map(([from, to]) => ({
    from,
    to,
    side: Math.sign(place(who, to).x - place(who, from).x) as 1 | -1,
  }));
export const stands = (who: Who, t: number) => {
  const [a, b] = [place(who, t - 0.05), place(who, t + 0.05)];
  return Math.hypot(a.x - b.x, a.z - b.z) < 0.5;
};

/** 0 stands, 1 sits on the mat. */
export const low = (who: Who, t: number) =>
  smooth(SIT[who], SIT[who] + SITS, t) - smooth(RISE[who], RISE[who] + SITS, t);

/** Where the roll is: 0 is the right end, 1 the left one. */
export function unrolled(t: number) {
  if (t >= ROLLS) return 1 - paced(ROLLS, ROLLED, t);
  // The hands push it a little way, then it runs slower and slower.
  const s = Math.min(FLAT, Math.max(PUSH, t)) - PUSH;
  if (s < PUSHES) return PUSHED * (s / PUSHES) ** 2;
  const left = (FLAT - PUSH - s) / (FLAT - PUSH - PUSHES);
  return 1 - (1 - PUSHED) * left ** 2;
}

/** The grass is a step higher than the sand. */
export const climbs = (p: Spot) => 12 * smooth(138, 158, p.x);
/** The sun is over the city and low: long shadows lie towards the sea. */
export function shadow(p: Spot, sits = 0) {
  const top = { x: p.x - 3.4 * PERSON, z: p.z - 0.6 * PERSON };
  const { turn, wide, long } = cast(p, along(p, top));
  const here = 1 - smooth(116, 146, p.x);
  return {
    turn,
    wide,
    long: long * (1 - 0.5 * sits),
    dark: (0.26 - 0.1 * sits) * here,
  };
}

const light = () => 1;
export const actors = names.map((who) => ({
  selector: `.${who}`,
  loop: LOOP,
  light,
  stands: (t: number) => stands(who, t),
}));
