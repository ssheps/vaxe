/**
 * Writes the evening of five friends and four crabs in Nha Trang as keyframes.
 *
 * Run: node art/charades-motion.mjs > features/city/nha-trang/evening-motion.css
 */
import { pathToFileURL } from "node:url";
import * as path from "../features/city/nha-trang/evening-path.ts";
import { FOCUS, above } from "../features/city/scene/camera.ts";
import { acting } from "./acting.mjs";
import * as charades from "./charades.mjs";
import { faded, follow, frames, moved, round, spansOf } from "./keyframes.mjs";
import { EASE, writer } from "./writer.mjs";

const { LOOP, START, names, STARS, MIMES, GUESSED, SHRUGS, SUN } = path;
const { LIGHTS, NOTICED, LIFTS, GATHERS, FOLDED, CRABS, DARK } = path;
const { THROWS, SPREAD, PUTS, PEEKS, crabs, spread } = path;
const { SCENE, play, write } = writer("nha-trang", "evening");
/** The still picture: he shows the sunset, and the lights are on. */
const STILL = 42.3;

/** When something is in this hand. */
function full(who, k) {
  const { out } = charades.SHOWS;
  if (who === "five" && k > 0) return [[out, path.HIDES + 0.1]];
  if (who === "tea" && k > 0) return [[FOLDED, THROWS]];
  if (who === "he" && k < 0) return [[LIFTS, PUTS + 0.1]];
  return [];
}
const { shown, person } = acting({
  scene: { SCENE, play },
  city: ".nha-trang",
  path,
  play: charades,
  STILL,
  full,
  // Five people are many: their legs are written a little rougher.
  fine: [3.6, 0.06, 4.8, 0.06, 0.7],
});

/** What is outside these windows. */
const between = (windows) => {
  const edges = [0, ...windows.flat(), LOOP];
  return edges
    .filter((_, i) => i % 2 === 0)
    .map((from, i) => [from, edges[2 * i + 1]])
    .filter(([a, b]) => b > a);
};
function member(who) {
  const sits = charades.sits(who);
  return [
    ...person(who),
    ...shown(`.${who} .sitting`, `${who}-sitting`, sits),
    ...shown(`.${who} .standing`, `${who}-standing`, between(sits)),
  ];
}

/** Slowly in and slowly out. */
function dawns(selector, name, windows, soft) {
  play(selector, name, LOOP);
  const rows = [
    [0, 0],
    ...windows.flatMap(([a, b]) => [
      [a, 0],
      [a + soft, 1],
      [b - soft, 1],
      [b, 0],
    ]),
    [LOOP, 0],
  ];
  const now = windows.some(([a, b]) => a <= STILL && STILL <= b);
  return [
    `${SCENE} ${selector} { opacity: ${+now}; }`,
    frames(name, LOOP, rows, faded),
  ];
}

function things() {
  const { out, up } = charades.SHOWS;
  const down = STARS + 1.6;
  const flips = [
    [0, 1],
    ...[up - 0.5, down].flatMap((t) => [
      [t, 1],
      [t + 0.16, 0.05],
      [t + 0.32, 1],
    ]),
    [LOOP, 1],
  ];
  play(".phone", "flips", LOOP);
  play(".plaid", "plaid", LOOP);
  return [
    frames("flips", LOOP, flips, (k) => moved(`scaleX(${k})`)),
    ...shown(".phone-held", "phone", [[out, path.HIDES + 0.1]]),
    ...shown(".screen", "screen", [[up - 0.34, down + 0.16]]),
    ...shown(".at-lantern", "stands", [
      [0, LIFTS + 0.06],
      [PUTS + 0.05, LOOP],
    ]),
    ...shown(".lantern", "hangs", [[LIFTS + 0.05, PUTS + 0.06]]),
    ...shown(".plaid-laid", "laid", [
      [0, FOLDED],
      [THROWS - 0.1, LOOP],
    ]),
    ...shown(".bundle", "bundle", [[FOLDED - 0.01, THROWS - 0.09]]),
    frames(
      "plaid",
      LOOP,
      follow(
        spansOf(LOOP, [GATHERS, FOLDED, THROWS - 0.1, SPREAD]),
        (t) => [spread(t)],
        [0.01],
        0.05,
      ),
      (k) => moved(`scaleX(${round(k)})`),
    ),
    ...shown(".pincer", "pincers", [[MIMES + 0.3, GUESSED + 0.7]]),
    ...dawns(".idea", "idea", [[SHRUGS - 0.3, SHRUGS + 1.3]], 0.15),
    ...dawns(".rays", "rays", [[SUN + 0.8, NOTICED + 1.1]], 0.35),
  ];
}

/** The bulbs go on one after another, and go out the other way round. */
const lights = () => [
  ...[0, 1, 2, 3].flatMap((i) =>
    shown(`.part-${i}`, `part-${i}`, [
      [LIGHTS + i * 0.28, DARK + 0.5 + (3 - i) * 0.28],
    ]),
  ),
  // They come in one by one and stay until the lights go out.
  ...names.flatMap((who) =>
    dawns(`.in-${who}`, `in-${who}`, [[path.ARRIVE[who] - 0.2, 73.5]], 0.4),
  ),
  ...dawns(".open", "open", [[LIGHTS + 0.7, DARK + 0.6]], 0.5),
];

// ————— Crabs, in points of the picture.
const SIZE = 1.45;
const seat = (x, z) => ({ ...above({ x, z }, 0), size: (SIZE * FOCUS) / z });
const BUSH = { x: 912, y: 356, size: 1.05 };
const LOOKS = { x: 768, y: 354, size: 1.05 };
/** Where each one sits, when it comes, when it says its word. */
const TALK = {
  first: { to: seat(-207, 1108), come: 0, says: [63.4, 65.4] },
  second: { to: seat(-155, 1156), come: 0.5, says: [67.9, 69.8] },
  third: { to: seat(-98, 1156), come: 1, says: [70, 71.8] },
  fourth: { to: seat(-46, 1108), come: 1.5, says: [65.7, 67.6] },
};
function crab(who) {
  const { to, come, says } = TALK[who];
  const one = `.${who}`;
  const comes = [CRABS.come + come, CRABS.come + come + 2.4];
  const goes = [CRABS.scatter + 0.3 - come / 5, CRABS.away - come / 5];
  const peeks =
    who === "first"
      ? [
          [PEEKS, PEEKS + 1, LOOKS],
          [GUESSED + 1.1, GUESSED + 2, BUSH],
        ]
      : [];
  const runs = [...peeks, [...comes, to], [...goes, BUSH]];
  let last = BUSH;
  const way = [[0, BUSH]];
  for (const [from, till, next] of runs) {
    way.push([from, last], [till, next]);
    last = next;
  }
  way.push([LOOP, BUSH]);
  const legs = [
    [0, 0],
    ...runs.flatMap(([a, b]) => [
      [a, 0],
      [a + 0.01, 1],
      [b - 0.08, 1],
      [b - 0.07, 0],
    ]),
    [LOOP, 0],
  ];
  const spot = ({ x, y, size }) =>
    moved(
      `translate(${round(x, 1)}px, ${round(y, 1)}px) scale(${round(size)})`,
    );
  const sees = (on) => `visibility: ${on ? "visible" : "hidden"};`;
  // It sits while the others talk, and gets up a little for its own word.
  const sits = [CRABS.sit + come / 4, CRABS.scatter - 0.2];
  const low = [
    [0, 0],
    [sits[0], 0],
    [sits[0] + 0.4, 1],
    [says[0] - 0.2, 1],
    [says[0] + 0.1, 0.25],
    [says[1] - 0.2, 0.25],
    [says[1] + 0.1, 1],
    [sits[1], 1],
    [sits[1] + 0.2, 0],
    [LOOP, 0],
  ];
  const beats = (from, to, step, poses) => {
    const count = Math.round((to - from) / step);
    return Array.from({ length: count }, (_, i) => [
      from + i * step,
      poses[i % poses.length],
    ]);
  };
  const word =
    who === "second"
      ? [
          [says[0] - 0.1, 0],
          [says[0] + 0.2, 42],
          [says[0] + 0.6, 34],
          [says[0] + 1, 42],
          [says[1] - 0.3, 38],
          [says[1], 0],
        ]
      : [
          [says[0] - 0.1, 0],
          ...beats(says[0] + 0.15, says[1] - 0.2, 0.3, [-22, 4]),
          [says[1], 0],
        ];
  const claws = [
    [0, 0],
    ...(who === "first"
      ? [
          [PEEKS + 1, 0],
          ...beats(PEEKS + 1.3, GUESSED + 0.9, 0.3, [-26, 2]),
          [GUESSED + 1, 0],
        ]
      : []),
    ...word,
    [72, 0],
    ...beats(72.25, CRABS.scatter - 0.5, 0.25, [-20, 4]),
    [CRABS.scatter - 0.4, 0],
    [CRABS.scatter - 0.1, -34],
    [CRABS.scatter + 0.6, 0],
    [LOOP, 0],
  ].sort(([a], [b]) => a - b);
  play(one, who, LOOP, EASE);
  play(`${one} .runs`, `${who}-runs`, LOOP);
  play(`${one} .rests`, `${who}-rests`, LOOP);
  play(`${one} .dips`, `${who}-dips`, LOOP, EASE);
  play(`${one} .bends`, `${who}-bends`, LOOP, EASE);
  play(`${one} .claw`, `${who}-claws`, LOOP, EASE);
  play(`${one} .says`, `${who}-says`, LOOP);
  return [
    `${SCENE} ${one} { ${spot(BUSH)} }`,
    `${SCENE} ${one} .says { opacity: 0; }`,
    frames(who, LOOP, way, spot),
    frames(`${who}-runs`, LOOP, legs, sees),
    frames(`${who}-rests`, LOOP, legs, (on) => sees(!on)),
    frames(`${who}-dips`, LOOP, low, (k) =>
      moved(`translateY(${round(5 * k, 1)}px)`),
    ),
    frames(`${who}-bends`, LOOP, low, (k) =>
      moved(
        `translateY(${round(1.6 * k, 1)}px) scale(${round(1 + 0.08 * k, 2)}, ${round(1 - 0.34 * k, 2)})`,
      ),
    ),
    frames(`${who}-claws`, LOOP, claws, (a) => moved(`rotate(${a}deg)`)),
    frames(
      `${who}-says`,
      LOOP,
      [
        [0, 0, 0.4],
        [says[0], 0, 0.4],
        [says[0] + 0.14, 1, 1.08],
        [says[0] + 0.24, 1, 1],
        [says[1] - 0.12, 1, 1],
        [says[1], 0, 0.8],
        [LOOP, 0, 0.4],
      ],
      (o, s) => `${faded(o)} ${moved(`scale(${s})`)}`,
    ),
  ];
}

export const motion = () =>
  write("charades-motion.mjs", LOOP, START, () => [
    ...names.flatMap(member),
    ...things(),
    ...lights(),
    ...crabs.flatMap(crab),
  ]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion());
