/**
 * The view all scenes of the Da Nang promenade share: 880 × 384, everything goes
 * to one far point. art/da-nang.mjs draws the place in the same units.
 * x is to the right of that point, z is how far away, both on the ground.
 */
export type Spot = { x: number; z: number };

export const WIDTH = 880;
export const FAR = { x: 800, y: 203 };
export const EYE = 181; // height of the eye above the ground
export const FOCUS = 760;
export const near = (z: number) => FOCUS / z;

/** People are drawn once, with the feet at 672, 352, and moved from there. */
const DRAWN = { x: 672, y: 352 };
const SIZE = (DRAWN.y - FAR.y) / EYE;
export const LANE = (DRAWN.x - FAR.x) / SIZE;
/** One unit of a drawn person on the ground. */
export const UNIT = 1 / SIZE;
export const PERSON = 116;
/** Seconds to sit down or to stand up without a hurry. */
export const SITS = 1.6;
export const CAT = 28;

export const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Moves a drawn person to this place: per cent of the width and a scale. */
export function pose(p: Spot) {
  const s = near(p.z);
  return { shift: (100 * (p.x - LANE) * s) / WIDTH, size: s / SIZE };
}

/** Where a point of a drawn person gets in the picture. */
export function onPicture(p: Spot, x: number, y: number) {
  const { shift, size } = pose(p);
  return {
    x: FAR.x + (DRAWN.x + x - FAR.x) * size + (shift * WIDTH) / 100,
    y: FAR.y + (DRAWN.y + y - FAR.y) * size,
    size,
  };
}

/** Where something at this height above the ground gets in the picture. */
export const above = (p: Spot, height: number) => ({
  x: FAR.x + p.x * near(p.z),
  y: FAR.y + (EYE - height) * near(p.z),
});

/** The way from one place to another in the picture, along the ground. */
export const along = (from: Spot, to: Spot) => ({
  x: to.x * near(to.z) - from.x * near(from.z),
  y: EYE * (near(to.z) - near(from.z)),
});

/** A shadow as a turned and stretched figure: 180° lies towards the viewer. */
export function cast(p: Spot, { x, y }: { x: number; y: number }) {
  const angle = Math.atan2(x, -y);
  const long = Math.hypot(x, y) / (PERSON * near(p.z));
  return {
    turn: (angle * 180) / Math.PI,
    wide: Math.sqrt(Math.cos(angle) ** 2 + 0.13),
    long: 1.9 * Math.tanh(long / 1.9),
  };
}

/** A walk through places with stops: [x, z] is a place, a number is a pause. */
export function journey(steps: ([number, number] | number)[], pace: number) {
  const keys: (Spot & { t: number })[] = [];
  for (const step of steps) {
    const last = keys.at(-1);
    if (typeof step === "number") {
      if (last) keys.push({ ...last, t: last.t + step });
      continue;
    }
    const [x, z] = step;
    const way = last ? Math.hypot(x - last.x, z - last.z) : 0;
    keys.push({ x, z, t: (last?.t ?? 0) + way / pace });
  }
  const leg = (seconds: number) => {
    const i = keys.findIndex((key) => key.t > seconds);
    const b = keys.at(i) ?? { x: 0, z: 1, t: 0 };
    return { a: keys[i < 0 ? keys.length - 1 : i - 1] ?? b, b };
  };
  return {
    times: keys.map((key) => key.t),
    place(seconds: number): Spot {
      const { a, b } = leg(seconds);
      const k = b.t > a.t ? (seconds - a.t) / (b.t - a.t) : 0;
      return { x: a.x + k * (b.x - a.x), z: a.z + k * (b.z - a.z) };
    },
    moves(seconds: number) {
      const { a, b } = leg(seconds);
      return a.x !== b.x || a.z !== b.z;
    },
  };
}
