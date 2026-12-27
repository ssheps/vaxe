/**
 * Light of the three lamps, counted from where art/da-nang.mjs draws them. How
 * bright people are and where their shadows lie both follow from the distance to
 * each lamp, so they always agree. Beyond the last lamp there is no light, and
 * people turn into the colour of the dark around them.
 */
import {
  EYE,
  FOCUS,
  PERSON,
  along,
  cast,
  smooth,
  type Spot,
} from "../scene/camera.ts";

export const lamps: Spot[] = [0.98, 0.56, 0.37].map((size) => {
  const s = (151 * size) / EYE;
  return { x: (-218 * size) / s, z: FOCUS / s };
});
const LAMP = 195; // height of the light
const DARK = 3300; // no light at all from here on

const glow = (p: Spot, lamp: Spot) => {
  const d = (p.x - lamp.x) ** 2 + (p.z - lamp.z) ** 2;
  return (LAMP ** 2 / (LAMP ** 2 + d)) ** 1.5;
};
export const dusk = (z: number) => 1 - smooth(2550, DARK, z);

/** A lamp on the side we see lights people more: behind those who go away. */
export function light(p: Spot, comes = false) {
  const lit = lamps.reduce((sum, lamp) => {
    const side = comes ? lamp.z - p.z : p.z - lamp.z;
    return sum + glow(p, lamp) * (0.45 + 0.55 * smooth(-160, 160, side));
  }, 0);
  return Math.min(1, 0.34 + 1.2 * lit) * dusk(p.z);
}

/** Where the shadow of something this tall falls, in the picture. */
export function fall(p: Spot, lamp: Spot, tall: number) {
  const long = tall / (LAMP - tall) / 2;
  const half = along(p, {
    x: p.x + (p.x - lamp.x) * long,
    z: Math.max(p.z * 0.6, p.z + (p.z - lamp.z) * long),
  });
  return { x: 2 * half.x, y: 2 * half.y };
}

export function shadow(p: Spot, lamp: Spot) {
  const all = lamps.reduce((sum, other) => sum + glow(p, other), 0.14);
  return {
    ...cast(p, fall(p, lamp, PERSON)),
    dark: 0.72 * Math.max(0, glow(p, lamp) / all - 0.05) * dusk(p.z),
  };
}
