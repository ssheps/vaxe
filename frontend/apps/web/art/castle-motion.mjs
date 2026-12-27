/**
 * Writes the movement of the sand tower in Nha Trang as keyframes.
 *
 * Run: node art/castle-motion.mjs > features/city/nha-trang/golden-motion.css
 */
import { pathToFileURL } from "node:url";
import * as camera from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/golden-path.ts";
import * as castle from "./castle.mjs";
import * as dance from "./dance.mjs";
import {
  casts,
  follow,
  frames,
  moved,
  round,
  seen,
  still,
  stillCast,
} from "./keyframes.mjs";
import { squats } from "./squat.mjs";
import { EASE, crabSteps, hands, limb, posing, writer } from "./writer.mjs";

const { LOOP, TOUR, JOIN, LEAVE, GOES, STOP, START } = path;
const { shadow, low } = path;
const { spots, names, place, crowds, enters, gone, layer, climbs } = path;
const { SCENE, play, write } = writer("nha-trang", "golden");
/** Neighbours do not work in step. */
const LATE = { first: 0, hero: -2.6, mate: -5.1, aunt: -3.7, last: 0 };

function stays() {
  return names.flatMap((who) => [
    still(`.nha-trang${SCENE} .${who}`, camera.pose(spots[who]), 1),
    `${SCENE} .${who} { z-index: ${layer(spots[who])}; }`,
    stillCast(`${SCENE} .${who} .casts`, shadow(spots[who], 1)),
    ...hands.flatMap(([hand, s]) => {
      const keys = castle.tours(who, s);
      const name = `${who}-${hand}`;
      play(`.stays.${who} .works .${hand}`, name, TOUR, EASE, `${LATE[who]}s`);
      play(
        `.stays.${who} .works .${hand} .hand`,
        `${name}-end`,
        TOUR,
        EASE,
        `${LATE[who]}s`,
      );
      return [
        ...posing(`${SCENE} .${who} .works .${hand}`, keys[4][1]),
        ...limb(name, TOUR, keys),
      ];
    }),
    ...(castle.carries(who).length
      ? [
          (play(
            `.stays.${who} .grain`,
            `${who}-grain`,
            TOUR,
            "linear",
            `${LATE[who]}s`,
          ),
          seen(`${who}-grain`, TOUR, castle.carries(who))),
        ]
      : []),
  ]);
}

function comes(who) {
  const from = Math.max(0, enters(who));
  const at = (t) => place(who, t > gone(who) ? 0 : t);
  const cuts = [0, from, STOP, GOES, gone(who), LOOP];
  for (let t = 0.1; t < LOOP; t += 0.1)
    if (layer(at(t)) !== layer(at(t - 0.1)))
      if (Math.abs(t - gone(who)) > 0.2) cuts.push(+t.toFixed(1));
  cuts.sort((a, b) => a - b);
  const spans = cuts
    .slice(1)
    .map((t, i) => [cuts[i], t])
    .filter(([a, b]) => b - a > 0.05);
  play(`.comes.${who}`, who, LOOP);
  play(`.comes.${who} .casts`, `dark-${who}`, LOOP);
  play(`.comes.${who} .cast`, `cast-${who}`, LOOP);
  for (const [hand] of hands) {
    play(`.comes.${who} .works .${hand}`, `${who}-visit-${hand}`, LOOP, EASE);
    play(
      `.comes.${who} .works .${hand} .hand`,
      `${who}-visit-${hand}-end`,
      LOOP,
      EASE,
    );
  }
  play(`.comes.${who} .grain`, `${who}-visit-grain`, LOOP);
  const grains = castle
    .begins()
    .flatMap((t) => castle.carries(who).map(([a, b]) => [t + a, t + b]));
  return [
    frames(
      who,
      LOOP,
      follow(
        spans,
        (t) => {
          const p = at(t);
          const { shift, size } = camera.pose(p);
          const up = (100 * climbs(p) * camera.near(p.z)) / 384;
          return [shift, up, size, layer(p)];
        },
        [0.08, 0.1, 0.003, 0.4],
        0.1,
      ),
      (shift, up, size, over) =>
        `transform: translate(${round(shift, 2)}%, ${round(-up, 2)}%) scale(${round(size, 4)}); z-index: ${Math.round(over)};`,
    ),
    ...casts(
      who,
      LOOP,
      [
        [0, JOIN],
        [JOIN, LEAVE],
        [LEAVE, LOOP],
      ],
      (t) => shadow(at(t), low(t)),
      1.5,
    ),
    ...hands.flatMap(([hand, s]) =>
      limb(`${who}-visit-${hand}`, LOOP, castle.visit(who, s)),
    ),
    seen(`${who}-visit-grain`, LOOP, grains),
  ];
}

/** Two bodies in one place: one walks, the other one works. */
function change() {
  const [left, right] = [dance.hangs(-1), dance.hangs(1)];
  const bye = dance.wave(LEAVE + 0.1, GOES + 0.7);
  play(".comes .works", "works", LOOP);
  play(".comes .walks", "walks", LOOP);
  play(".comes .walks .right", "bye", LOOP, EASE);
  play(".comes .walks .right .hand", "bye-end", LOOP, EASE);
  play(".comes .ahead", "ahead", LOOP);
  play(".comes .aside", "aside", LOOP);
  const looking = [[STOP - 1.4, GOES + 0.4]];
  return [
    ...posing(`${SCENE} .walks .left`, left),
    ...posing(`${SCENE} .walks .right`, right),
    ...limb("bye", LOOP, [[0, right], ...bye, [LOOP, right]]),
    seen("works", LOOP, [[JOIN, LEAVE]]),
    seen("walks", LOOP, [[JOIN, LEAVE]], false),
    seen("ahead", LOOP, looking, false),
    seen("aside", LOOP, looking),
  ];
}

function heap() {
  play(".heap.grows .sands", "heap", LOOP);
  return [
    frames("heap", LOOP, castle.heap(), (v) =>
      moved(`scale(${round(0.55 + 0.45 * v, 2)}, ${round(v, 2)})`),
    ),
  ];
}

function crab() {
  const { crab, WAVES } = castle;
  const spans = [[0, LOOP]];
  const rows = follow(
    spans,
    (t) => {
      const { x, up, turn, down } = crab(t);
      return [x, up, turn, down];
    },
    [0.2, 0.006, 2, 0.2],
    0.1,
  );
  play(".crab", "crab", LOOP);
  play(".crab .steps", "steps", LOOP);
  const claws = [[0, 0]];
  for (let t = WAVES[0], i = 0; t < WAVES[1]; t += 0.7, i++)
    claws.push([t, i % 2 ? 1 : 0.35]);
  claws.splice(1, 0, [WAVES[0] - 0.7, 0]);
  claws.push([WAVES[1] + 0.5, 0], [LOOP, 0]);
  play(".crab .claw.a", "claw-a", LOOP, "ease-in-out");
  play(".crab .claw.b", "claw-b", LOOP, "ease-in-out");
  const spot = (x, up, turn, down) =>
    moved(
      `translate(${round(x, 1)}px, calc(var(--top) * ${round(-up)}px + ${round(down, 1)}px)) rotate(${round(turn, 1)}deg)`,
    );
  const rest = crab(castle.CRAB.top + 1);
  return [
    `${SCENE} .crab { ${spot(rest.x, rest.up, rest.turn, rest.down)} }`,
    frames("crab", LOOP, rows, spot),
    crabSteps(LOOP, (from, to) => {
      const [a, b] = [crab(from), crab(to)];
      return Math.hypot(a.x - b.x, (a.up - b.up) * 60);
    }),
    ...["a", "b"].map((one, i) =>
      frames(`claw-${one}`, LOOP, claws, (v) =>
        moved(`rotate(${round((i ? 1 : -1) * -52 * v, 0)}deg)`),
      ),
    ),
  ];
}

export const motion = () =>
  write("castle-motion.mjs", LOOP, START, () => [
    ...squats(SCENE, play, LOOP, JOIN, LEAVE),
    ...stays(),
    ...change(),
    ...crowds.flatMap(({ comes: who }) => comes(who)),
    ...crab(),
    ...heap(),
  ]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion());
