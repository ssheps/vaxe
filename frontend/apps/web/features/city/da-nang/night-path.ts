/**
 * Night: a sweeper comes out of the dark, clears the promenade and rests with a
 * cat. A swing of the broom, two steps, a swing again: everything follows this
 * beat. How the broom and the leaves move is counted in art/sweeping.mjs.
 */
import { FOCUS, above, smooth, type Spot } from "../scene/camera.ts";
import { light } from "./lamplight.ts";

/** Seconds: a whole beat, and how long the broom works on the ground in it. */
export const BEAT = 1.4;
export const SWING = 0.6;

/** The heap before a swing and where it has to be after it: 1 is to the right. */
export type Swing = { side: 1 | -1; heap: Spot; next: Spot };

/** The bench as art/da-nang.mjs draws it, on the ground. */
export const BENCH = {
  left: -100,
  right: 38,
  front: 964,
  back: 1014,
  high: 29,
};

/** A swing drives the heap aside and forward, towards the viewer. */
const PUSH = { aside: 36, forward: 48 };
/**
 * The left edge of her way. From under the bridge she walks in the middle, then
 * nearer to the railing and past the bench on its left: the bench is a part of
 * the picture behind her, so she may never cover it from the far side.
 */
const lane = (z: number) => {
  const middle = -146 + 24 * smooth(2200, 3366, z);
  const beside = (-135 * z) / FOCUS;
  return beside + (middle - beside) * smooth(1270, 1750, z);
};
const HOME = { x: lane(870), z: 870 }; // the heap lies here while she rests

/** From one side, then from the other: the first swing of a pair goes right. */
function plan(count: number): Swing[] {
  const heap = (i: number): Spot => {
    const z = HOME.z + (count - i) * PUSH.forward;
    return { x: lane(z) + (i % 2 ? PUSH.aside : 0), z };
  };
  return Array.from({ length: count }, (_, i) => ({
    side: i % 2 ? -1 : 1,
    heap: heap(i),
    next: heap(i + 1),
  }));
}

/** She sweeps the heap past the bench and behind the bush. */
function leave(count: number): Swing[] {
  const swings: Swing[] = [];
  let heap: Spot = HOME;
  for (let i = 0; i < count; i++) {
    const z = heap.z - 32;
    const next = { x: (heap.x * z) / heap.z + 44, z };
    swings.push({ side: 1, heap, next });
    heap = next;
  }
  return swings;
}

const COMES = plan(52);
const LEAVES = leave(7);
const PAUSE = 20; // beats

/** Every swing with the beat it begins at. */
export const swings = [
  ...COMES.map((swing, i) => ({ ...swing, beat: i })),
  ...LEAVES.map((swing, i) => ({ ...swing, beat: COMES.length + PAUSE + i })),
];

// Seconds.
export const REST = COMES.length * BEAT;
export const BACK = REST + PAUSE * BEAT;
export const SIT = REST + 1.2;
export const RISE = BACK - 1.2;
export const GONE = BACK + LEAVES.length * BEAT;
/** Whole pairs of beats, so that the swings never leave the steps. */
export const LOOP = GONE + 11 * BEAT;
/** The guest opens the page when she works by the second lamp. */
export const START = 32.6 * BEAT;

/** Where she stands for a swing: behind the heap, a little to the far side. */
export function stand({ heap, side }: Swing): Spot {
  const z = heap.z + 50;
  return { x: ((heap.x + 25 * side) * z) / heap.z, z };
}
/** Where she sits. */
export const SEAT = { x: -56, z: 938 };

/** The cat on the bench, in the picture: where she waits and where she lies. */
export const CAT = {
  waits: 806,
  lies: 784,
  y: 320,
  size: 0.5,
  comes: SIT + 3.3,
  settles: SIT + 5.2,
  rises: RISE + 1.8,
  /** She sits up before the sweeper passes in front of her. */
  sits: RISE + 3,
  takes: 1.8,
};
/** The palm is on her back: it comes when she lies and leaves before that ends. */
export const PETS = { from: SIT + 7.4, to: RISE - 2.4, stroke: 2.6 };
const mix = (a: Spot, b: Spot, k: number) => ({
  x: a.x + (b.x - a.x) * k,
  z: a.z + (b.z - a.z) * k,
});

/** She stands during a swing and steps after it. In the dark she starts anew. */
export function place(seconds: number): Spot {
  if (seconds >= REST && seconds < BACK) {
    const home = stand({ heap: HOME, next: HOME, side: 1 });
    const k = smooth(REST, SIT, seconds) - smooth(RISE, BACK, seconds);
    return mix(home, SEAT, k);
  }
  const t = seconds < GONE ? seconds : 0;
  const beat = Math.floor(t / BEAT + 1e-6);
  const i = beat - (t < REST ? 0 : PAUSE);
  const now = swings[i];
  if (!now) return SEAT;
  const next = { side: now.side, ...swings[i + 1], heap: now.next };
  return mix(
    stand(now),
    stand({ ...now, ...next }),
    smooth(SWING * 0.85, BEAT * 0.98, t - beat * BEAT),
  );
}

/**
 * Where the cat is in the picture. Back to her place she goes behind the sweeper
 * and only while the sweeper hides her.
 */
export function catAt(seconds: number, comes: number) {
  if (seconds < CAT.sits) return CAT.waits - comes;
  const beside = above(place(seconds), 0).x - 2.5;
  return seconds < GONE - BEAT
    ? Math.min(CAT.waits, Math.max(CAT.lies, beside))
    : CAT.waits;
}

/** Leaves by their numbers: the swing that finds each one lies in LITTER. */
export const LITTER = [
  { swing: 16, along: 0.55, across: -8 },
  { swing: 19, along: 0.8, across: 5 },
  { swing: 21, along: 0.6, across: 3 },
  { swing: 33, along: 0.7, across: 9 },
  { swing: 35, along: 0.5, across: -6 },
  { swing: 36, along: 0.9, across: 6 },
  { swing: 38, along: 0.6, across: -10 },
  { swing: 47, along: 0.55, across: 8 },
  { swing: 48, along: 0.8, across: -7 },
  { swing: 50, along: 0.5, across: 4 },
  { swing: 51, along: 0.85, across: -9 },
];

export const actors = [
  { selector: ".umbra", loop: LOOP, light: (t: number) => light(place(t)) },
  {
    selector: ".sweeper",
    loop: LOOP,
    light: (t: number) => light(place(t), true),
  },
];
