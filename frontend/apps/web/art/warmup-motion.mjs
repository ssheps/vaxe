/**
 * Writes the training of four friends and four crabs before dawn in Nha Trang as
 * keyframes.
 *
 * Run: node art/warmup-motion.mjs > features/city/nha-trang/predawn-motion.css
 */
import { pathToFileURL } from "node:url";
import * as path from "../features/city/nha-trang/predawn-path.ts";
import { FOCUS, above } from "../features/city/scene/camera.ts";
import { acting } from "./acting.mjs";
import { crabBody, crabSpot, crabWay } from "./crab-body.mjs";
import { faded, frames, moved } from "./keyframes.mjs";
import * as warmup from "./warmup.mjs";
import { EASE, writer } from "./writer.mjs";

const { LOOP, START, names, crabs, SINK, PEEKS, NOTICES } = path;
const { FALLS, HELPS, TURNED, LEAVE, PLACES, ROW, SIZES } = path;
const { SCENE, play, write } = writer("nha-trang", "predawn");
/** The still picture: people and crabs are down together. */
const STILL = SINK.from + SINK.beat + 0.85;

const { shown, person } = acting({
  scene: { SCENE, play },
  city: ".nha-trang",
  path,
  play: warmup,
  STILL,
  full: () => [],
  fine: [3.6, 0.06, 4.8, 0.06, 0.7],
  eased: true,
});
function friend(who) {
  const [[down, up]] = warmup.sits(who);
  return [
    ...person(who),
    ...shown(`.${who} .sitting`, `${who}-sitting`, [[down, up]]),
    ...shown(`.${who} .standing`, `${who}-standing`, [
      [0, down],
      [up, LOOP],
    ]),
  ];
}

// ————— Crabs, in points of the picture.
const spot = (who, x) => ({
  ...above({ x, z: ROW }, 0),
  size: (SIZES[who] * FOCUS) / ROW,
});
const BUSH = { x: 912, y: 352, size: 1 };
/** Where they look out of the leaves. */
const LEAVES = {
  first: { x: 806, y: 351, size: 0.95 },
  second: { x: 842, y: 334, size: 0.9 },
  little: { x: 776, y: 362, size: 0.78 },
};
/** They run one after another: who stands farther from the bush comes first. */
const TAKES = { first: 1.9, second: 1.6, third: 1.35, little: 1.1 };
const GOES = { little: 0.3, third: 0.8, second: 1.3, first: 1.8 };
function crab(who) {
  const mine = spot(who, PLACES[who]);
  const come = warmup.arrives(who);
  const peek = PEEKS[who];
  const aside = spot(who, PLACES[who] - 20);
  const go = LEAVE + GOES[who];
  const runs = [
    ...(peek ? [[peek, peek + 1, LEAVES[who]]] : []),
    [come, come + TAKES[who], mine],
    ...warmup.SHOWS.map(([from, to], i) => [from, to, i % 2 ? mine : aside]),
    [go, go + TAKES[who] + 0.3, BUSH],
  ];
  return [
    `${SCENE} .${who} { ${crabSpot(mine)} }`,
    ...crabWay({ play, LOOP, EASE }, who, runs, BUSH),
    ...crabBody({ SCENE, play, LOOP, STILL, rough: 2 }, who, `.${who}`, (t) =>
      warmup.copies(who, t),
    ),
  ];
}
function flips() {
  play(".little .flips", "flips", LOOP, EASE);
  const turned = (angle, up) =>
    moved(`translateY(${up}px) rotate(${angle}deg)`);
  return [
    frames(
      "flips",
      LOOP,
      [
        [0, 0, 0],
        [FALLS - 0.5, 0, 0],
        [FALLS, 180, 2],
        [FALLS + 0.9, 172, 2],
        [FALLS + 1.8, 189, 2],
        [FALLS + 2.7, 171, 2],
        [FALLS + 3.6, 188, 2],
        [HELPS, 180, 2],
        [HELPS + 0.3, 250, -5],
        [TURNED, 360, 0],
        [LOOP, 360, 0],
      ],
      turned,
    ),
  ];
}

export const motion = () =>
  write(
    "warmup-motion.mjs",
    LOOP,
    START,
    () => [
      ...names.flatMap(friend),
      ...crabs.flatMap(crab),
      ...flips(),
      ...shown(".idea", "idea", [[NOTICES - 0.2, NOTICES + 0.9]]),
    ],
    { gathers: true },
  );

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion());
