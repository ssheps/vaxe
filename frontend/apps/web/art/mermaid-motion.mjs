/**
 * Writes the movement of the day in Nha Trang as keyframes.
 *
 * Run: node art/mermaid-motion.mjs > features/city/nha-trang/day-motion.css
 */
import { pathToFileURL } from "node:url";
import * as camera from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/day-path.ts";
import {
  casts,
  follow,
  frames,
  moved,
  round,
  seen,
  still,
  stillCast,
  turned,
} from "./keyframes.mjs";
import * as mermaid from "./mermaid.mjs";
import { squats } from "./squat.mjs";
import { EASE, crabSteps, hands, limb, posing, writer } from "./writer.mjs";

const { LOOP, START, STOP, JOIN, LEAVE, GOES, GONE, FLAPS, CRAB } = path;
const { SPOT, names, spots, place, layer, low, shadow } = path;
const { SCENE, play, write } = writer("nha-trang", "day");
/** The still picture: the fin is ready, all the arms are up. */
const STILL = FLAPS[0] + 0.8;
const now = (keys) => (keys.find(([t]) => t > STILL) ?? keys[0])[1];

const spansOf = (...more) => {
  const cuts = [...new Set([0, ...more, LOOP])].sort((a, b) => a - b);
  return cuts
    .slice(1)
    .map((t, i) => [cuts[i], t])
    .filter(([a, b]) => b - a > 0.02);
};
const at = (t) => place(t >= GONE ? 0 : t);
const where = (p) => {
  const { shift, size } = camera.pose(p);
  const up = (100 * path.climbs(p) * camera.near(p.z)) / 384;
  return [shift, up, size, layer(p)];
};
const placed = (shift, up, size, over) =>
  `transform: translate(${round(shift, 2)}%, ${round(-up, 2)}%) scale(${round(size, 4)}); z-index: ${Math.round(over)};`;

function hero() {
  const swaps = [];
  for (let t = 0.05; t < GONE; t += 0.05)
    if (layer(at(t)) !== layer(at(t - 0.05))) swaps.push(+t.toFixed(2));
  play(".hero", "hero", LOOP);
  play(".hero .casts", "dark-hero", LOOP);
  play(".hero .cast", "cast-hero", LOOP);
  play(".hero .works", "works", LOOP);
  play(".hero .walks", "walks", LOOP);
  play(".hero .grain", "grain", LOOP);
  play(".hero .ahead", "ahead", LOOP);
  play(".hero .aside", "aside", LOOP);
  const looks = [[STOP - 1.4, GOES + 0.4]];
  return [
    `${SCENE} .hero { --light: 1; ${placed(...where(SPOT))} }`,
    stillCast(`${SCENE} .hero .casts`, shadow(SPOT, 1)),
    frames(
      "hero",
      LOOP,
      follow(
        spansOf(STOP, GOES, GONE, ...swaps),
        (t) => where(at(t)),
        [0.08, 0.1, 0.003, 0.4],
        0.1,
      ),
      placed,
    ),
    ...casts(
      "hero",
      LOOP,
      spansOf(JOIN, LEAVE, GONE),
      (t) => shadow(at(t), low(t)),
      1.5,
    ),
    seen("works", LOOP, [[JOIN, LEAVE]]),
    seen("walks", LOOP, [[JOIN, LEAVE]], false),
    seen("ahead", LOOP, looks, false),
    seen("aside", LOOP, looks),
    seen("grain", LOOP, mermaid.carries),
    ...hands.flatMap(([hand, s]) =>
      [
        ["works", mermaid.builds(s)],
        ["walks", mermaid.walks(s)],
      ].flatMap(([part, keys]) => {
        const name = `${part}-${hand}`;
        play(`.hero .${part} .${hand}`, name, LOOP, EASE);
        play(`.hero .${part} .${hand} .hand`, `${name}-end`, LOOP, EASE);
        return [
          ...posing(`${SCENE} .hero .${part} .${hand}`, now(keys)),
          ...limb(name, LOOP, keys),
        ];
      }),
    ),
  ];
}

const friends = () =>
  names.flatMap((who) => [
    still(`.nha-trang${SCENE} .${who}`, camera.pose(spots[who]), 1),
    `${SCENE} .${who} { z-index: ${path.LAYERS.friends}; }`,
    stillCast(`${SCENE} .${who} .casts`, shadow(spots[who], 1)),
    ...hands.flatMap(([hand, s]) => {
      const keys = mermaid.friend(who, s);
      const name = `${who}-${hand}`;
      play(`.${who} .works .${hand}`, name, LOOP, EASE);
      play(`.${who} .works .${hand} .hand`, `${name}-end`, LOOP, EASE);
      return [
        ...posing(`${SCENE} .${who} .works .${hand}`, now(keys)),
        ...limb(name, LOOP, keys),
      ];
    }),
  ]);

function sand() {
  play(".buried .grows", "grows", LOOP, "ease-in-out");
  play(".buried .flaps", "flaps", LOOP, "ease-in-out");
  play(".buried .calls", "calls", LOOP, "ease-in-out");
  play(".buried .laughs", "laughs", LOOP, "ease-in-out");
  const [from, to] = FLAPS;
  const laughs = [
    [0, 0],
    [from, 0],
    ...Array.from({ length: 9 }, (_, i) => [
      from + 0.4 + (i * (to - from - 0.8)) / 8,
      i % 2 ? -4 : 5,
    ]),
    [to + 0.4, 0],
    [LOOP, 0],
  ];
  return [
    frames("grows", LOOP, mermaid.fin(), (v) =>
      moved(`scale(${round(0.4 + 0.6 * v, 2)}, ${round(v, 2)})`),
    ),
    frames("flaps", LOOP, mermaid.flaps(), (v) => turned(round(v, 1))),
    frames("calls", LOOP, mermaid.calls(), (v) => turned(round(v, 1))),
    frames("laughs", LOOP, laughs, (v) => turned(round(v, 1))),
    `${SCENE} .calls { ${turned(-14)} }`,
  ];
}

function crab() {
  const spot = (x, y) => moved(`translate(${round(x, 1)}px, ${round(y, 1)}px)`);
  const drawn = (t) => {
    const { x, y } = path.crab(t);
    return [x, y];
  };
  play(".crab", "crab", LOOP);
  play(".crab .steps", "steps", LOOP);
  // On the top it claps with the claws.
  const claws = [[0, 0]];
  const [from, to] = [FLAPS[0], FLAPS[1] + 0.6];
  claws.push([from, 0]);
  for (let t = from + 0.5, i = 0; t < to; t += 0.5, i++)
    claws.push([t, i % 2 ? 0 : 1]);
  claws.push([to + 0.5, 0], [LOOP, 0]);
  return [
    `${SCENE} .crab { ${spot(...drawn(STILL))} }`,
    frames(
      "crab",
      LOOP,
      follow(spansOf(...Object.values(CRAB)), drawn, [0.25, 0.25], 0.1),
      spot,
    ),
    crabSteps(LOOP, (a, b) => {
      const [p, q] = [path.crab(a), path.crab(b)];
      return Math.hypot(p.x - q.x, p.y - q.y);
    }),
    ...["a", "b"].map((one, i) => {
      play(`.crab .claw.${one}`, `claw-${one}`, LOOP, "ease-in-out");
      return frames(`claw-${one}`, LOOP, claws, (v) =>
        turned(round((i ? 1 : -1) * -34 * v)),
      );
    }),
  ];
}

export const motion = () =>
  write("mermaid-motion.mjs", LOOP, START, () => [
    ...squats(SCENE, play, LOOP, JOIN, LEAVE),
    ...friends(),
    ...hero(),
    ...sand(),
    ...crab(),
  ]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion());
