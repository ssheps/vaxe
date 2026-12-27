/**
 * Writes the movement of the night in Nha Trang as keyframes.
 *
 * Run: node art/crossfit-motion.mjs > features/city/nha-trang/night-motion.css
 */
import { pathToFileURL } from "node:url";
import * as path from "../features/city/nha-trang/night-path.ts";
import { RUNS } from "../features/city/nha-trang/night-runs.ts";
import { CLICKS, trains } from "./crossfit.mjs";
import {
  faded,
  follow,
  frames,
  hold,
  moved,
  round,
  turned,
} from "./keyframes.mjs";
import { EASE, writer } from "./writer.mjs";

const { LOOP, START, SCATTER, CALLS, BURPEES } = path;
const { names, spots, place, pose, layer, stands, light } = path;
const { SCENE, play, write } = writer("nha-trang", "night");
/** The still picture: everybody is in the line, up in the air. */
const STILL = BURPEES.from + BURPEES.beat + 1.4;
const ALL = [[0, LOOP]];

const where = (who, t) => {
  const p = place(who, t);
  const { x, y, size } = pose(who, p);
  return [x, y, size, layer(p)];
};
const placed = (x, y, size, over) =>
  `transform: translate(${round(x, 1)}%, ${round(y, 1)}%) scale(${round(size)}); z-index: ${Math.round(over)};`;

/** Windows of time in which something is so. */
function windows(is, step = 0.02) {
  const found = [];
  let from;
  for (let t = 0; t <= LOOP + step / 2; t += step) {
    const now = t < LOOP && is(t);
    if (now && from === undefined) from = t;
    if (!now && from !== undefined) {
      found.push([+from.toFixed(2), +Math.min(t, LOOP - 0.02).toFixed(2)]);
      from = undefined;
    }
  }
  return found.filter(([a, b]) => b - a > 0.03);
}

/** What is hidden this way does not move either: the browser spares the work. */
const shown = (on) => `visibility: ${on ? "visible" : "hidden"};`;
/** On and off without a fade: the browser holds a value to the next one. */
const blinks = (name, moves, on) => {
  const at = (value) =>
    moves
      .map((span) => `${round((span[value === on ? 0 : 1] / LOOP) * 100, 2)}%`)
      .filter((one) => one !== "0%");
  const first = moves[0][0] === 0 ? on : 1 - on;
  return `@keyframes ${name} {
  0%, ${at(first).join(", ")} { ${shown(first)} }
  ${at(1 - first).join(", ")} { ${shown(1 - first)} }
  100% { ${shown(first)} }
}`;
};

/**
 * The ends of all runs: CSS itself goes slowly at both ends. Only a run over the
 * end of the loop and the runs over the heap, which is not flat, go by small steps.
 */
function stops(who) {
  const { from, beat, count } = path.SHUTTLE;
  const moments = new Map([
    [0, false],
    [LOOP, false],
  ]);
  const add = (t, even) => {
    const one = +(t > LOOP ? t - LOOP : t).toFixed(3);
    moments.set(one, even || moments.get(one) || false);
  };
  RUNS[who].forEach(([a, b]) => {
    const heap =
      who === "coach" &&
      [0, 0.25, 0.5, 0.75, 1].some(
        (k) => path.climbs(place(who, (a + k * (b - a)) % LOOP)) > 0.2,
      );
    const over = a < LOOP && b > LOOP;
    if (heap || over)
      for (let k = 0; k < 0.95; k += 0.1) add(a + k * (b - a), true);
    else add(a, false);
    if (over) moments.set(0, true);
    add(b, false);
  });
  for (let i = 0; who !== "coach" && i < count; i++) {
    const start = from + i * beat + path.LATE(who);
    add(start, false);
    add(start + 1.05, false);
  }
  return [...moments]
    .sort(([a], [b]) => a - b)
    .map(([t, even]) => [t, ...where(who, t), even]);
}
const run = (x, y, size, over, even) =>
  placed(x, y, size, over) +
  (even ? " animation-timing-function: linear;" : "");

function goes(who) {
  play(`.${who}`, who, LOOP, EASE);
  play(`.${who} .runs`, `runs-${who}`, LOOP, "step-end");
  play(`.${who} .rests`, `rests-${who}`, LOOP, "step-end");
  const moves = windows((t) => !stands(who, t));
  return [
    `${SCENE} .${who} { --light: ${round(light(spots[who]), 2)}; ${placed(...where(who, STILL))} }`,
    frames(who, LOOP, stops(who), run, 2),
    blinks(`runs-${who}`, moves, 1),
    blinks(`rests-${who}`, moves, 0),
  ];
}

/** Three ways to train: the coach, everybody else and the one who is late. */
const GROUPS = { coach: ".coach", crew: ".crew", little: ".little" };
function exercises(group) {
  const own = (t) => trains(group, t);
  const parts = {
    // The body rolls over the feet of one side, so they stay on the sand.
    hops: [
      (p) => [
        p.hop + 13 * Math.sin((Math.abs(p.lean) * Math.PI) / 180),
        p.lean,
      ],
      [0.15, 0.4],
      (hop, lean) =>
        moved(`translateY(${round(-hop, 1)}px) rotate(${round(lean, 1)}deg)`),
    ],
    dips: [
      (p) => [p.dip],
      [0.05],
      (dip) => moved(`translateY(${round(6 * dip, 2)}px)`),
    ],
    bends: [
      (p) => [p.dip],
      [0.05],
      (dip) =>
        moved(`scale(${round(1 + 0.12 * dip)}, ${round(1 - 0.6 * dip)})`),
    ],
    "left .claw": [(p) => [p.left], [4], (v) => turned(round(v, 0))],
    "right .claw": [(p) => [p.right], [4], (v) => turned(round(v, 0))],
    "left .lifts": [(p) => [p.liftLeft], [1], (v) => turned(round(-v, 0))],
    "right .lifts": [(p) => [p.liftRight], [1], (v) => turned(round(-v, 0))],
  };
  return Object.entries(parts).flatMap(([part, [take, slack, print]]) => {
    const name = `${group}-${part.replace(" .", "-")}`;
    play(`${GROUPS[group]} .${part}`, name, LOOP);
    return [
      `${SCENE} ${GROUPS[group]} .${part} { ${print(...take(own(STILL)))} }`,
      frames(
        name,
        LOOP,
        follow(ALL, (t) => take(own(t)), slack, 0.05),
        print,
        2,
      ),
    ];
  });
}

/** They turn: get narrow, change the look, get wide again. */
function turns() {
  const spans = {
    coach: [CALLS - 0.75, SCATTER + 0.35],
    others: [18.9, SCATTER - 0.05],
    little: [20.3, SCATTER + 0.2],
  };
  return Object.entries(spans).flatMap(([who, [from, to]]) => {
    const own = who === "others" ? ".turner" : `.${who}`;
    play(`${own} .turns`, `turns-${who}`, LOOP);
    play(`${own} .faces`, `faces-${who}`, LOOP);
    play(`${own} .other`, `other-${who}`, LOOP);
    const rows = [from, to].flatMap((t) => [
      [t - 0.16, 1],
      [t, 0.35],
      [t + 0.16, 1],
    ]);
    return [
      `${SCENE} ${own} .faces { opacity: 0; }`,
      frames(`turns-${who}`, LOOP, [[0, 1], ...rows, [LOOP, 1]], (v) =>
        moved(`scaleX(${v})`),
      ),
      hold(`faces-${who}`, LOOP, [[from, to]], 0, 1, 0.01, faded),
      hold(`other-${who}`, LOOP, [[from, to]], 1, 0, 0.01, faded),
    ];
  });
}

function clicks() {
  play(".coach .finger", "clicks", LOOP);
  const rows = CLICKS.coach.flatMap((t) => [
    [t - 0.14, 0],
    [t, 30],
    [t + 0.14, 0],
  ]);
  return [frames("clicks", LOOP, [[0, 0], ...rows, [LOOP, 0]], turned)];
}

export const motion = () =>
  write("crossfit-motion.mjs", LOOP, START, () => [
    ...names.flatMap(goes),
    ...Object.keys(GROUPS).flatMap(exercises),
    ...turns(),
    ...clicks(),
  ]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion());
