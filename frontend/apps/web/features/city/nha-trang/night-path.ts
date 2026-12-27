/**
 * The night on the beach: there are no people, and the crabs rush about. One climbs
 * a heap of sand under the lamp, turns to the sea like an actor and clicks its claws.
 * The others line up around it in a rectangle, and the training begins. The exercises
 * are in art/crossfit.mjs, art/scurry.mjs has found the ways to rush about.
 */
import {
  EYE,
  FAR,
  FOCUS,
  UNIT,
  near,
  smooth,
  type Spot,
} from "../scene/camera.ts";
import { RUNS } from "./night-runs.ts";

/** Seconds. The coach is on the heap, turns to the sea and calls everybody. */
export const CLIMBS = 11.5;
export const CALLS = 12.6;
export const FREEZE = 13;
/** Everybody is in the line but the little one, who comes from behind the bush. */
export const LINED = 18.4;
export const COMES = 18.2;
export const TRAINS = 20.8;
export const SQUATS = { from: TRAINS, beat: 1.6, count: 5 };
export const SHUTTLE = { from: 29.4, beat: 1.6, count: 4 };
export const LIFTS = { from: 36.4, beat: 1.3, count: 6 };
export const BURPEES = { from: 44.8, beat: 2.3, count: 4 };
/** The coach bows to the sea, the others clap with their claws. */
export const BOWS = 55;
export const SCATTER = 59.5;
export const LOOP = 72;
export const START = 6;

/** The heap, the stage of the coach. */
export const HEAP: Spot = { x: -60, z: 1310 };
/** Three sides of a rectangle; the fourth one is the park. */
export const spots = {
  coach: { x: HEAP.x, z: HEAP.z - 14 },
  farA: { x: -290, z: 2054 },
  farB: { x: -200, z: 2054 },
  farC: { x: 8, z: 2054 },
  farD: { x: 98, z: 2054 },
  side: { x: -242, z: 1330 },
  nearA: { x: -270, z: 968 },
  nearB: { x: -178, z: 968 },
  little: { x: -92, z: 968 },
} satisfies Record<string, Spot>;
export type Crab = keyof typeof spots;
export const names = Object.keys(spots) as Crab[];
/** Whose face is not seen while they look at the coach, and who is seen from aside. */
export const BACKS: Crab[] = ["nearA", "nearB", "little"];
export const ASIDE: Crab[] = ["coach", "side"];

/** One unit of a drawn crab on the ground. */
export const SIZE = (who: Crab) =>
  who === "coach" ? 2.6 : who === "little" ? 1.3 : 1.75;

/** Straight in the picture, so one run is one keyframe: near(z) goes evenly. */
export function between(a: Spot, b: Spot, k: number): Spot {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const [p, q] = [near(a.z), near(b.z)];
  const s = p + k * (q - p);
  return { x: (a.x * p + k * (b.x * q - a.x * p)) / s, z: FOCUS / s };
}

/** Runs sideways and stops, again and again. */
export function runs(who: Crab, t: number): Spot {
  const now = t < SCATTER ? t + LOOP : t;
  let spot: Spot = spots[who];
  for (const [from, to, x, z] of RUNS[who] ?? []) {
    if (now <= from) break;
    spot = between(spot, { x, z }, smooth(from, to, now));
  }
  return spot;
}

/** Everybody runs aside and back together, only the little one is late. */
export const LATE = (who: Crab) => (who === "little" ? 0.45 : 0);
const ENDS = [0, 1, -1, 1, 0];
export function shuttle(t: number) {
  const { from, beat, count } = SHUTTLE;
  const i = Math.floor((t - from) / beat);
  if (i < 0 || i >= count) return 0;
  const [a, b] = [ENDS[i] ?? 0, ENDS[i + 1] ?? 0];
  return a + (b - a) * smooth(0, 1.05, t - from - i * beat);
}

export function place(who: Crab, t: number): Spot {
  const { x, z } = runs(who, t);
  return who === "coach" ? { x, z } : { x: x + 30 * shuttle(t - LATE(who)), z };
}
/** The coach goes up the heap. */
export const HIGH = 17;
export const climbs = (p: Spot) =>
  HIGH *
  smooth(92, 38, Math.abs(p.x - HEAP.x)) *
  smooth(150, 60, Math.abs(p.z - HEAP.z));

export function stands(who: Crab, t: number) {
  const [a, b] = [place(who, t - 0.03), place(who, t + 0.03)];
  return Math.hypot(a.x - b.x, a.z - b.z) < 0.8;
}

/** A crab is a small layer of its own, this wide and this high in the picture. */
export const BOX = { width: 76.8, height: 67.2, unit: 1.6 };
export function pose(who: Crab, p: Spot) {
  const s = near(p.z);
  const x = FAR.x + p.x * s;
  const y = FAR.y + (EYE - (who === "coach" ? climbs(p) : 0)) * s;
  return {
    x: (100 * (x - BOX.width / 2)) / BOX.width,
    y: (100 * (y - (BOX.height * 36) / 42)) / BOX.height,
    size: (SIZE(who) * s) / BOX.unit,
  };
}
/** The nearer, the higher; all are under the corner bush. */
export const layer = (p: Spot) =>
  Math.max(2, Math.min(18, 2 + (2400 - p.z) / 90));

/** The lamps of the park shine on the sand on the right. */
export function light(p: Spot) {
  const s = near(p.z);
  const [x, y] = [FAR.x + p.x * s, FAR.y + EYE * s];
  const far = ((x - 785) / 150) ** 2 + ((y - 278) / 60) ** 2;
  // By small steps: every change of the light repaints the whole crab.
  return Math.round((0.68 + 0.32 * Math.exp(-far)) * 20) / 20;
}
/** Where a thing drawn like a person, with the foot at 0, 0, stands. */
export const stand = ({ x, z }: Spot) =>
  `translate(${(FAR.x + x * near(z)).toFixed(1)} ${(FAR.y + EYE * near(z)).toFixed(1)}) scale(${(near(z) * UNIT).toFixed(4)})`;

export const actors = names.map((who) => ({
  selector: `.${who}`,
  loop: LOOP,
  light: (t: number) => light(place(who, t)),
}));
