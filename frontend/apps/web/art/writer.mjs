/**
 * Writes the movement of one scene of a city. Names of movements and classes carry
 * the city, because styles of two cities can be on one page.
 */
import { fore, frames, moved, round, upper } from "./keyframes.mjs";

export const EASE = "cubic-bezier(0.333, 0, 0.667, 1)";
export const hands = [
  ["left", -1],
  ["right", 1],
];
const bones = ({ angles: [u, a, f, b] }) => [upper(u, a), fore(a, f, b)];
/** Two bones from pose to pose: CSS itself goes slowly at both ends. */
export const limb = (name, loop, keys) => {
  const rows = keys.map(([t, pose]) => [t, ...bones(pose)]);
  return [
    frames(name, loop, rows, (u) => u, 2),
    frames(`${name}-end`, loop, rows, (_, f) => f, 2),
  ];
};
export const posing = (selector, pose) => {
  const [u, f] = bones(pose);
  return [`${selector} { ${u} }`, `${selector} .hand { ${f} }`];
};

/** The legs of a crab go only while it does. */
export function crabSteps(loop, far) {
  const steps = [[0, 0]];
  let side = 1;
  for (let t = 0.12; t < loop; t += 0.12) {
    const way = far(t - 0.12, t);
    if (way > 0.12) side = -side;
    steps.push([t, way > 0.12 ? side : 0]);
  }
  steps.push([loop, 0]);
  return frames(
    "steps",
    loop,
    steps.filter(
      ([, v], i) =>
        v !== steps[i - 1]?.[1] || v !== steps[i + 1]?.[1] || v !== 0,
    ),
    (v) => moved(`skewX(${v * 14}deg)`),
  );
}

/**
 * Poses that come again and again are written once, with all their moments: a
 * training is half as heavy this way.
 */
const gathered = (css) =>
  css.replace(
    /(@keyframes [\w-]+ \{\n)([^@]*?)(\n\})/g,
    (_, open, body, close) => {
      const poses = new Map();
      for (const [, moment, pose] of body.matchAll(/^ {2}(\S+%) (\{.*\})$/gm))
        poses.set(pose, [...(poses.get(pose) ?? []), moment]);
      const rows = [...poses].map(
        ([pose, all]) => `  ${all.join(", ")} ${pose}`,
      );
      return open + rows.join("\n") + close;
    },
  );

export function writer(city, name) {
  const SCENE = `.${city}-${name}`;
  const plays = [];
  return {
    SCENE,
    /** What moves gets its name here, so a name is never written twice by hand. */
    play(selector, movement, time, ease = "linear", late = "0s") {
      plays.push(
        `${SCENE} ${selector} { animation: ${movement} ${time}s ${ease} calc(var(--from) + ${late}) infinite; }`,
      );
    },
    /** Takes the parts as a function: they say what plays while they are made. */
    write(source, loop, start, parts, { gathers = false } = {}) {
      plays.length = 0;
      const body = gathers ? parts().map(gathered) : parts();
      return [
        `/* Made by art/${source}. Change the numbers there, not here. */`,
        `.${city}${SCENE} { --loop: ${loop}s; --from: ${round(-start, 1)}s; }`,
        ...body,
        `@media (prefers-reduced-motion: no-preference) {\n${plays.join("\n")}\n}`,
      ]
        .join("\n\n")
        .replaceAll("@keyframes ", `@keyframes ${city}-${name}-`)
        .replaceAll("{ animation: ", `{ animation: ${city}-${name}-`);
    },
  };
}
