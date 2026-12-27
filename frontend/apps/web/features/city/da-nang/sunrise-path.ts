/**
 * The first half an hour of the sun: two people from an early flight wait on the
 * bench with their packs, a neighbour on her way from the market gives them bánh
 * mì, a girl runs past. Hands and bread are counted in art/breakfast.mjs.
 */
import { journey, smooth, type Spot } from "../scene/camera.ts";

const TURN: [number, number] = [8, 3900];
const BEHIND: [number, number] = [216, 5700];
const BUSH: [number, number] = [175, 700];
/** Where the neighbour stops: to the left of the packs. */
export const HERE = { x: -150, z: 985 };

const comes = journey([BEHIND, TURN, [HERE.x, HERE.z]], 74);
// Seconds.
export const STOP = comes.times.at(-1) ?? 0;
/** She takes the first bread out of the bag, then the second one. */
export const FIRST = STOP + 1.2;
export const SECOND = FIRST + 5.4;
export const LEAVE = SECOND + 5.8;
const goes = journey([[HERE.x, HERE.z], [-120, 860], [-20, 770], BUSH], 74);
export const GONE = LEAVE + (goes.times.at(-1) ?? 0);

/** The girl comes from behind the bush when the neighbour is already there. */
export const RUN = STOP + 26;
const runs = journey(
  [BUSH, [80, 750], [-70, 820], [-150, 930], [-156, 1080], TURN, BEHIND],
  175,
);
export const RAN = RUN + (runs.times.at(-1) ?? 0);
export const LOOP = Math.ceil(RAN + 1);
/** The guest opens the page when the neighbour is almost there. */
export const START = STOP - 10;

export function neighbour(t: number): Spot {
  if (t < LEAVE) return comes.place(Math.min(t, STOP - 0.001));
  return goes.place(Math.min(t, GONE - 0.001) - LEAVE);
}
export const stops = (t: number) => t > STOP && t < LEAVE;
export function runner(t: number): Spot {
  return runs.place(Math.min(Math.max(0, t - RUN), RAN - RUN - 0.001));
}

/** The sky gives all the light here: the houses still hide the sun. */
export const light = (p: Spot) =>
  0.96 - 0.3 * smooth(3560, 3760, p.z) * (1 - smooth(6200, 6600, p.z));

export const actors = [
  {
    selector: ".neighbour",
    loop: LOOP,
    light: (t: number) => light(neighbour(t)),
    stands: (t: number) => stops(t) || t > GONE,
  },
  {
    selector: ".runner",
    loop: LOOP,
    light: (t: number) => light(runner(t)),
    stands: (t: number) => t < RUN || t > RAN,
  },
];
