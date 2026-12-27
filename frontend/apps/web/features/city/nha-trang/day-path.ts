/**
 * The day on the beach. Two have buried a friend in the sand and make a mermaid of
 * him, but the tail has only one half of the fin. The newcomer is called, builds the
 * other half, the mermaid flaps the tail and a crab comes to sit on it. How they
 * work is in art/mermaid.mjs.
 */
import {
  EYE,
  FAR,
  PERSON,
  SITS,
  UNIT,
  along,
  cast,
  journey,
  near,
  smooth,
  type Spot,
} from "../scene/camera.ts";

/** Seconds: take sand, press it, pat it. As at sunset. */
export const TOUR = 8;
/** The middle of the mermaid; the head is on the left, the fin is on the right. */
export const MERMAID: Spot = { x: -150, z: 1120 };
export const spots = {
  girl: { x: MERMAID.x - 27 * UNIT, z: 1160 },
  man: { x: MERMAID.x + 15 * UNIT, z: 1160 },
};
export type Friend = keyof typeof spots;
export const names = Object.keys(spots) as Friend[];
/** He builds the right half of the fin. */
export const SPOT: Spot = { x: MERMAID.x + 101 * UNIT, z: 1112 };

type Point = [number, number];
const PACE = 76;
const comes = journey(
  [
    [175, 700],
    [64, 830],
    [0, 960],
    [SPOT.x, SPOT.z],
  ],
  PACE,
);
const leaves = journey(
  [
    [SPOT.x, SPOT.z],
    [40, 1500],
    [150, 2200],
    [310, 2500],
  ] satisfies Point[],
  PACE,
);
/** They call him while he passes by, he stops and looks. */
export const CALL = 3;
export const STOP = comes.times.at(-1) ?? 0;
export const JOIN = STOP + 4;
/** Two tours of work, and the fin is ready. */
export const WORKS = JOIN + SITS;
export const READY = WORKS + 2 * TOUR;
/** The mermaid flaps the tail, everybody is glad. */
export const FLAPS: [number, number] = [READY + 0.3, READY + 4.7];
export const LEAVE = READY + 5.4 + SITS;
export const GOES = LEAVE + 2.6;
export const GONE = GOES + (leaves.times.at(-1) ?? 0);
/** When he is far away the new half slumps: feet do not like to lie still. */
export const SLUMPS = GONE + 2;
export const LOOP = TOUR * Math.ceil((SLUMPS + 5) / TOUR);
export const START = CALL - 0.6;

export function place(t: number): Spot {
  if (t < STOP) return comes.place(Math.max(0, t));
  if (t <= GOES) return SPOT;
  return leaves.place(Math.min(GONE - GOES - 0.001, t - GOES));
}
export function stands(t: number) {
  const [a, b] = [place(t - 0.05), place(t + 0.05)];
  return Math.hypot(a.x - b.x, a.z - b.z) < 0.5;
}
/** 0 stands, 1 squats. */
export const low = (t: number) =>
  smooth(JOIN, JOIN + SITS, t) - smooth(LEAVE - SITS, LEAVE, t);
/** The grass is a step higher than the sand. */
export const climbs = (p: Spot) => 12 * smooth(138, 158, p.x);

/** The friends squat behind the mermaid, he works in front of its end. */
export const LAYERS = { friends: 2, mermaid: 4 };
export const layer = (p: Spot) =>
  p.z < MERMAID.z ? 6 : p.z < spots.girl.z ? 3 : 1;

/** Where a thing drawn like a person, with the foot at 0, 0, stands. */
export const stand = ({ x, z }: Spot) =>
  `translate(${(FAR.x + x * near(z)).toFixed(1)} ${(FAR.y + EYE * near(z)).toFixed(1)}) scale(${(near(z) * UNIT).toFixed(4)})`;

/** The sun is high: a short shadow. */
export function shadow(p: Spot, sits = 0) {
  const top = { x: p.x + 0.55 * PERSON, z: p.z - 0.3 * PERSON };
  const { turn, wide, long } = cast(p, along(p, top));
  return { turn, wide, long: long * (1 - 0.36 * sits), dark: 0.3 };
}

/** The crab, in units of a person from the middle of the mermaid. */
export const CRAB = {
  comes: READY - 9,
  climbs: READY - 4.6,
  top: READY - 2.6,
  down: GOES + 7,
  sand: GOES + 9,
  home: GOES + 13.4,
};
const HOME = { x: -66, y: 17 };
const FOOT = { x: 1, y: 13 };
const BELLY = { x: 5, y: -19 };
export function crab(t: number) {
  const walk =
    smooth(CRAB.comes, CRAB.climbs, t) - smooth(CRAB.sand, CRAB.home, t);
  const up = smooth(CRAB.climbs, CRAB.top, t) - smooth(CRAB.down, CRAB.sand, t);
  return {
    x: HOME.x + (FOOT.x - HOME.x) * walk + (BELLY.x - FOOT.x) * up,
    y: HOME.y + (FOOT.y - HOME.y) * walk + (BELLY.y - FOOT.y) * up,
  };
}

const light = () => 1;
export const actors = [
  { selector: ".hero", loop: LOOP, light, stands },
  ...names.map((who) => ({
    selector: `.${who}`,
    loop: LOOP,
    light,
    stands: () => true,
  })),
];
