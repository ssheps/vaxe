/**
 * Writes the movement of the sunrise in Nha Trang as keyframes.
 *
 * Run: node art/bathing-motion.mjs > features/city/nha-trang/sunrise-motion.css
 */
import { pathToFileURL } from "node:url";
import * as camera from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/sunrise-path.ts";
import * as bathing from "./bathing.mjs";
import {
  casts,
  faded,
  follow,
  frames,
  moved,
  round,
  seen,
  still,
  stillCast,
} from "./keyframes.mjs";
import { EASE, crabSteps, hands, limb, posing, writer } from "./writer.mjs";

const { LOOP, START, COMES, BARE, DIVES, SEES, ONE, THERE, GOES, GONE } = path;
const { CRAB, DEPTHS, SANDALS, SWELLS, names, spots, place, sinks, layer } =
  path;
const { SCENE, play, write } = writer("nha-trang", "sunrise");
/** The still picture: on tiptoe in the water, the neighbours call him. */
const STILL = SWELLS[1];

const spansOf = (...more) => {
  const cuts = [...new Set([...path.turns, ...more])].sort((a, b) => a - b);
  return cuts
    .slice(1)
    .map((t, i) => [cuts[i], t])
    .filter(([a, b]) => b - a > 0.02);
};
const at = (t) => place(t >= GONE ? 0 : t);
const placed = (shift, up, size, over) =>
  `transform: translate(${round(shift, 2)}%, ${round(-up, 2)}%) scale(${round(size, 4)}); z-index: ${Math.round(over)};`;
const where = (p) => {
  const { shift, size } = camera.pose(p);
  return [
    shift,
    (100 * path.climbs(p) * camera.near(p.z)) / 384,
    size,
    layer(p),
  ];
};
const sunk = (y) => moved(`translateY(${round(y, 1)}px)`);

function hero() {
  // The layer changes at once, so it is a border between two pieces.
  const swaps = [];
  for (let t = 0.05; t < GONE; t += 0.05)
    if (layer(at(t)) !== layer(at(t - 0.05))) swaps.push(+t.toFixed(2));
  const spans = spansOf(
    ...swaps,
    ...SWELLS.flatMap((t) => [t - 0.55, t, t + 0.45, t + 1.1]),
    ...[-0.45, 0, 0.3, 0.45, 1.2].map((t) => DIVES + t),
    path.LEAVES + 0.8,
  );
  play(".hero", "hero", LOOP);
  play(".hero .casts", "dark-hero", LOOP);
  play(".hero .cast", "cast-hero", LOOP);
  play(".hero .wades", "wades", LOOP);
  play(".hero .ring", "ring", LOOP);
  play(".hero .ahead", "ahead", LOOP);
  play(".hero .seaward", "seaward", LOOP);
  play(".hero .landward", "landward", LOOP);
  play(".hero .slipper.a", "slipper-a", LOOP);
  play(".hero .slipper.b", "slipper-b", LOOP);
  // Once he looks back at the sand: not to go in at all?
  const doubts = [SWELLS[3] + 1.6, SWELLS[4] - 0.7];
  const seaward = [
    [COMES - 1.4, doubts[0]],
    [doubts[1], SEES],
    [THERE + 0.8, GOES],
  ];
  const landward = [doubts, [SEES, THERE + 0.8]];
  const rest = at(STILL);
  return [
    `${SCENE} .hero { --light: 1; ${placed(...where(rest))} }`,
    stillCast(`${SCENE} .hero .casts`, path.shadow(rest)),
    `${SCENE} .hero .wades { ${sunk(sinks(STILL))} }`,
    frames(
      "hero",
      LOOP,
      follow(spans, (t) => where(at(t)), [0.08, 0.1, 0.003, 0.4], 0.1),
      placed,
    ),
    ...casts("hero", LOOP, spans, (t) => path.shadow(at(t)), 1.5),
    frames(
      "wades",
      LOOP,
      follow(spans, (t) => [t >= GONE ? 0 : sinks(t)], [0.3], 0.05),
      sunk,
    ),
    frames(
      "ring",
      LOOP,
      follow(
        spans,
        (t) => [camera.smooth(1, 6, path.depth(at(t)))],
        [0.05],
        0.05,
      ),
      faded,
    ),
    seen("seaward", LOOP, seaward),
    seen("landward", LOOP, landward),
    seen("ahead", LOOP, [[COMES - 1.4, GOES]], false),
    seen("slipper-a", LOOP, [[BARE, ONE]], false),
    seen("slipper-b", LOOP, [[BARE, THERE]], false),
    ...water(),
    ...hands.flatMap(([hand, s]) => {
      const keys = bathing.hero(s);
      play(`.hero .${hand}`, `hero-${hand}`, LOOP, EASE);
      play(`.hero .${hand} .hand`, `hero-${hand}-end`, LOOP, EASE);
      const joy = keys.find(([t]) => t > STILL - 0.2);
      return [
        ...posing(`${SCENE} .hero .${hand}`, joy[1]),
        ...limb(`hero-${hand}`, LOOP, keys),
      ];
    }),
  ];
}

/** A swell goes by from the sea to the sand; drops fly when he dives. */
function water() {
  play(".hero .crest", "crest", LOOP);
  play(".hero .drops", "drops", LOOP);
  const crest = SWELLS.flatMap((t) => [
    [t - 1.1, -34, 0],
    [t - 0.5, -18, 0.9],
    [t + 0.4, 10, 0.9],
    [t + 1.1, 30, 0],
  ]);
  const drops = [
    [DIVES - 0.15, 0.3, 0],
    [DIVES + 0.05, 0.6, 1],
    [DIVES + 0.45, 1.15, 0.9],
    [DIVES + 0.9, 1.35, 0],
  ];
  const closed = (rows) => [
    [0, ...rows[0].slice(1)],
    ...rows,
    [LOOP, ...rows.at(-1).slice(1)],
  ];
  return [
    frames(
      "crest",
      LOOP,
      closed(crest),
      (x, v) => `${faded(v)} ${moved(`translateX(${x}px)`)}`,
    ),
    frames(
      "drops",
      LOOP,
      closed(drops),
      (k, v) => `${faded(v)} ${moved(`scale(${k})`)}`,
    ),
  ];
}

const neighbours = () =>
  names.flatMap((who) => [
    still(`.nha-trang${SCENE} .${who}`, camera.pose(spots[who]), 1),
    `${SCENE} .${who} { z-index: ${2 * (names.indexOf(who) + 1)}; }`,
    `${SCENE} .${who} .wades { ${sunk(DEPTHS[who])} }`,
    ...hands.flatMap(([hand, s]) => {
      const keys = bathing.neighbour(who, s);
      play(`.${who} .${hand}`, `${who}-${hand}`, LOOP, EASE);
      play(`.${who} .${hand} .hand`, `${who}-${hand}-end`, LOOP, EASE);
      const joy = keys.find(([t]) => t > STILL - 0.2);
      return [
        ...posing(`${SCENE} .${who} .${hand}`, joy[1]),
        ...limb(`${who}-${hand}`, LOOP, keys),
      ];
    }),
  ]);

function crab() {
  const spans = spansOf(...Object.values(CRAB));
  const drawn = (p) => {
    const { x, y, size } = camera.onPicture(p, 0, 0);
    return [x, y, size];
  };
  const spot = (x, y, size) =>
    moved(
      `translate(${round(x, 1)}px, ${round(y, 1)}px) scale(${round(size, 3)})`,
    );
  play(".crab", "crab", LOOP);
  play(".crab .steps", "steps", LOOP);
  play(".crab .loot", "loot", LOOP);
  play(".sandals .slipper.a", "left-a", LOOP);
  play(".sandals .slipper.b", "left-b", LOOP);
  play(".crab .claw.a", "claw-a", LOOP, "ease-in-out");
  play(".dropped", "dropped", LOOP);
  const { there, takes, stops, drops, away } = CRAB;
  const grips = [
    [0, 0],
    [there - 0.4, 0],
    [there, 1],
    [there + 0.3, 0.2],
    [there + 0.6, 1],
    [stops, 1],
    // Me? I have nothing!
    [drops, 0.9],
    [drops + 0.3, -0.35],
    [away, 0],
    [LOOP, 0],
  ];
  const { x, y, size } = camera.onPicture(SANDALS, 0, 0);
  return [
    `${SCENE} .dropped { ${spot(...drawn(path.DROPPED))} }`,
    `${SCENE} .sandals { ${spot(x, y, size)} }`,
    `${SCENE} .crab { ${spot(...drawn(path.crab(0)))} }`,
    frames(
      "crab",
      LOOP,
      follow(spans, (t) => drawn(path.crab(t)), [0.25, 0.25, 0.004], 0.1),
      spot,
    ),
    crabSteps(LOOP, (from, to) => {
      const [a, b] = [path.crab(from), path.crab(to)];
      return Math.hypot(a.x - b.x, a.z - b.z) / 2;
    }),
    seen("loot", LOOP, [[takes, drops]]),
    seen("dropped", LOOP, [[drops, THERE]]),
    seen("left-b", LOOP, [[BARE, takes]]),
    seen("left-a", LOOP, [[BARE, ONE]]),
    frames("claw-a", LOOP, grips, (v) => moved(`rotate(${round(-52 * v)}deg)`)),
  ];
}

export const motion = () =>
  write("bathing-motion.mjs", LOOP, START, () => [
    ...hero(),
    ...neighbours(),
    ...crab(),
  ]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion());
