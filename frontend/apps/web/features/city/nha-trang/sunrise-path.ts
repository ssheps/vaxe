/**
 * Sunrise on the beach. The newcomer goes into the sea up to his trunks and does not
 * dare to wet them: with every wave he stands on tiptoe. At last he dives in, and at
 * once a crab runs up and drags one of his sandals away. He sees it, the crab drops
 * the sandal and runs, he comes out and puts it on. The arms are in art/bathing.mjs.
 */
import {
  PERSON,
  along,
  cast,
  journey,
  smooth,
  UNIT,
  type Spot,
} from "../scene/camera.ts";
import { shore } from "./shore.ts";

/** One breath of the sea: the same time as in stage.css. */
export const BREATH = 6.4;
/** Two tongues of foam take turns, this is when one gets farthest up the sand. */
const wave = (after: number) =>
  0.64 + (BREATH / 2) * Math.ceil((after - 0.64) / (BREATH / 2));

export type Who = "far" | "aunt" | "near" | "hero";
export const spots: Record<Exclude<Who, "hero">, Spot> = {
  far: { x: -523, z: 2116 },
  aunt: { x: -648, z: 1994 },
  near: { x: -451, z: 1298 },
};
export const names = Object.keys(spots) as (keyof typeof spots)[];

type Point = [number, number];
/** How deep the feet are, in units of a drawn person: 41 is up to the hips. */
export const depth = ({ x, z }: Spot) => 46 * smooth(0, 92, shore(z) - x);
/** Where the water is this deep. */
function deep(z: number, want: number): Point {
  let off = 0;
  while (off < 92 && depth({ x: shore(z) - off, z }) < want) off += 0.25;
  return [shore(z) - off, z];
}
/** Where the sandals stay: the crab knows it too. */
export const SANDALS: Spot = { x: -263, z: 1250 };
const DRY: Point = [SANDALS.x, SANDALS.z];
/** The trunks end here: the water is just under them until he dares. */
export const TRUNKS = 23;
const UNDER = deep(1318, 21);
const TRIES = deep(1330, 30);
const BACK = deep(1314, 18);
export const SEA: Spot = { x: shore(1376) - 78, z: 1376 };

/** The crab: from the bush to the sandals and with one of them some way back. */
const BUSH: Spot = { x: 66, z: 850 };
/** Where a sandal of a pair is, from the middle, and how far a crab holds it. */
const PAIR = 5.1;
export const HELD = 17;
const BESIDE: Spot = { x: SANDALS.x + (HELD + PAIR) * UNIT, z: SANDALS.z };
const DRAGS = 0.3;
const between = (k: number): Spot => ({
  x: BUSH.x + (BESIDE.x - BUSH.x) * k,
  z: BUSH.z + (BESIDE.z - BUSH.z) * k,
});
export const DROPPED = between(1 - DRAGS);
/** The foot comes down right on the sandal. */
const FOUND: Point = [DROPPED.x - (HELD + PAIR) * UNIT, DROPPED.z];

/** The whole visit, piece by piece: a way with its pace or a rest until a moment. */
const pieces: {
  from: number;
  to: number;
  walk?: ReturnType<typeof journey>;
}[] = [];
let last: Point = [175, 700];
const now = () => pieces.at(-1)?.to ?? 0;
function go(way: Point[], pace: number) {
  const walk = journey([last, ...way], pace);
  const from = now();
  const to = from + (walk.times.at(-1) ?? 0);
  pieces.push({ from, to, walk });
  last = way.at(-1) ?? last;
  return to;
}
function rest(until: number) {
  const [x, z] = last;
  pieces.push({ from: now(), to: until, walk: journey([[x, z]], 1) });
  return until;
}

/** Moments of the story, seconds of the loop. */
export const COMES = go([[64, 830], DRY], 76);
/** Out of the sandals. */
export const BARE = rest(COMES + 1.3);
export const WET = go([UNDER], 62);
/** A swell goes by him a little before its foam is highest on the sand. */
const first = wave(WET + 1.2) - 0.9;
export const SWELLS = [0, 1, 2, 3, 4].map((i) => first + (i * BREATH) / 2);
const swell = (i: number) => SWELLS[i] ?? first;
/** One step more, but the trunks get wet and he is back. */
rest(swell(2) - 0.75);
export const TOUCH = go([TRIES], 44);
go([BACK], 74);
rest(swell(3) + 1);
go([UNDER], 34);
export const DARES = rest(swell(4) + 1.9);
/** Down to the neck and up: everybody is glad. */
export const DIVES = go([[SEA.x, SEA.z]], 58);
export const JOINS = DIVES + 0.9;
export const CRAB = {
  comes: DARES - 0.4,
  there: DARES + 4.6,
  takes: DARES + 5.4,
  stops: DARES + 9,
  drops: DARES + 9.5,
  runs: DARES + 9.9,
  away: DARES + 13,
};
/** He turns round and calls; the crab stops because of it. */
export const SEES = CRAB.stops - 0.7;
export const LEAVES = rest(CRAB.runs + 1.2);
export const OUT = go([DRY], 58);
/** One sandal is here, the other one is over there. */
export const ONE = OUT;
rest(ONE + 1);
export const THERE = go([FOUND], 62);
export const BOTH = rest(THERE + 0.8);
export const GOES = rest(BOTH + 2.6);
export const GONE = go(
  [
    [-60, 1600],
    [150, 2200],
    [310, 2500],
  ],
  78,
);
export const LOOP = +(BREATH * Math.ceil((GONE + 1.5) / BREATH)).toFixed(1);
/** The guest opens the page when the feet are about to touch the water. */
export const START = BARE - 0.4;

/** On tiptoe when a swell comes, down to the neck when he dives. */
export function sinks(t: number) {
  const tiptoe = SWELLS.reduce(
    (sum, s) => sum + smooth(s - 0.55, s, t) - smooth(s + 0.45, s + 1.1, t),
    0,
  );
  const dive =
    27 *
    (smooth(DIVES - 0.45, DIVES + 0.3, t) -
      smooth(DIVES + 0.45, DIVES + 1.2, t));
  const stays =
    5 * (smooth(DIVES, DIVES + 1, t) - smooth(LEAVES, LEAVES + 0.8, t));
  return depth(place(t)) - 6 * tiptoe + dive + stays;
}

export function place(t: number): Spot {
  const piece = pieces.find(({ to }) => t < to) ?? pieces.at(-1);
  if (!piece?.walk) return SANDALS;
  const long = piece.walk.times.at(-1) ?? 0;
  const s = Math.min(t, piece.to) - piece.from;
  if (!long) return piece.walk.place(0);
  return piece.walk.place(Math.max(0, Math.min(long - 1e-6, s)));
}
export function stands(t: number) {
  const [a, b] = [place(t - 0.05), place(t + 0.05)];
  return Math.hypot(a.x - b.x, a.z - b.z) < 0.5;
}
/** Every moment when a way begins or ends. */
export const turns = [...new Set([0, ...pieces.map(({ to }) => to), LOOP])];

export const DEPTHS: Record<keyof typeof spots, number> = {
  far: 52,
  aunt: 56,
  near: 47,
};
/** The grass is a step higher than the sand. */
export const climbs = (p: Spot) => 12 * smooth(138, 158, p.x);

const ORDER = [spots.far, spots.aunt, spots.near];
/** Who is nearer covers who is farther. */
export const layer = (p: Spot) =>
  2 * ORDER.filter(({ z }) => z >= p.z).length + 1;

/** The sun is over the sea, on the left; in the water there is no shadow. */
export function shadow(p: Spot) {
  const top = { x: p.x + 5.4 * PERSON, z: p.z + 0.9 * PERSON };
  const dry = 1 - smooth(0, 12, depth(p));
  return { ...cast(p, along(p, top)), dark: 0.26 * dry };
}

export const crab = (t: number) =>
  between(
    smooth(CRAB.comes, CRAB.there, t) -
      DRAGS * smooth(CRAB.takes, CRAB.stops, t) -
      (1 - DRAGS) * smooth(CRAB.runs, CRAB.away, t),
  );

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
