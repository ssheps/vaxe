/** Evening: one friend waits by the lamp, two more come, the three walk away. */
import { EYE, FAR, FOCUS, LANE, smooth, type Spot } from "../scene/camera.ts";
import { light } from "./lamplight.ts";

// Seconds. The cat runs twice while the friends walk once.
export const LOOP = 90;
export const CAT_LOOP = 45;
export const GONE = 76;
/** The guest opens the page when the first friend is about to wave. */
export const START = 3;
const PACE = 41.5;

// From the right edge behind the bush, then straight ahead.
const curve = (t: number): Spot => {
  const mix = (a: number, b: number, c: number) =>
    (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
  return { x: mix(140, LANE, LANE), z: mix(690, 860, 1000) };
};
const turn: (Spot & { way: number })[] = [];
let bend = 0;
for (let i = 0, last = curve(0); i <= 400; i++) {
  const p = curve(i / 400);
  bend += Math.hypot(p.x - last.x, p.z - last.z);
  turn.push({ ...p, way: bend });
  last = p;
}

/** Where the friends are after so many seconds. */
export function place(seconds: number): Spot {
  const way = seconds * PACE;
  return turn.find((p) => p.way >= way) ?? { x: LANE, z: 1000 + way - bend };
}
/** When the friends, already walking straight, are this far. */
export const whenAt = (z: number) => (z - 1000 + bend) / PACE;

/** The one who waits comes first, when the last walk is already in the dark. */
export const EARLY = 74;
export const MEET = whenAt(1000);
export function waits(seconds: number): Spot {
  if (seconds >= MEET && seconds < EARLY) return place(seconds);
  return place(seconds < MEET ? MEET : Math.min(MEET, seconds - EARLY));
}
export const waiting = (seconds: number) =>
  seconds < MEET || seconds > EARLY + MEET;

// The cat runs from the lower edge behind the bush, and out of the picture there.
export const RUN = 10;
/** Units of the drawn cat a second: a metre and a quarter for a trot. */
export const TROTS = 150;
/** The drawn cat on the ground: 50 units are as high as a cat of 28. */
const DRAWN = 0.544;
const catAt = (x: number) => {
  const y = 372 + 54 * (1 - smooth(480, 690, x));
  const s = (y - FAR.y) / EYE;
  return {
    x,
    y,
    size: DRAWN * s,
    ground: { x: (x - FAR.x) / s, z: FOCUS / s },
  };
};
// Near the viewer she is bigger, and the same step takes her farther.
const STEP = 1 / 60;
const dash = [500];
for (let x = 500; x < 915; dash.push(x)) x += TROTS * catAt(x).size * STEP;
export const RUN_TIME = (dash.length - 1) * STEP;
export function catPlace(seconds: number) {
  const k = Math.min(1, Math.max(0, (seconds - RUN) / RUN_TIME));
  const way = k * (dash.length - 1);
  const i = Math.floor(way);
  const x = dash[i] ?? 915;
  return catAt(x + ((dash[i + 1] ?? x) - x) * (way - i));
}

export const actors = [
  {
    selector: ".pair",
    loop: LOOP,
    light: (t: number) => light(place(t)),
  },
  {
    selector: ".waits",
    loop: LOOP,
    light: (t: number) => light(waits(t)),
    stands: waiting,
  },
  {
    selector: ".runner",
    loop: CAT_LOOP,
    light: (t: number) => light(catPlace(t).ground),
    stands: (t: number) => t < RUN || t > RUN + RUN_TIME,
  },
];
