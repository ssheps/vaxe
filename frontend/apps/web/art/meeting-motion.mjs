/**
 * Writes the movement of those who meet the sunset in Nha Trang as keyframes.
 *
 * Run: node art/meeting-motion.mjs > features/city/nha-trang/golden-motion.css
 */
import { pathToFileURL } from "node:url";
import * as camera from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/golden-path.ts";
import { acting } from "./acting.mjs";
import { follow, frames, moved, round, spansOf } from "./keyframes.mjs";
import * as meeting from "./meeting.mjs";
import { EASE, hands, writer } from "./writer.mjs";

const { LOOP, START, LAID, PUSH, PUSHES, FLAT, ROLLS } = path;
const { ROLLED, LIFTS, PUTS, TAKES, POURS, CHEERS, CRAB, MAT } = path;
const { names, unrolled } = path;
const { SCENE, play, write } = writer("nha-trang", "golden");
/** The still picture: four on one mat, the cups are up. */
const STILL = CHEERS + 1.6;

const { shown, person } = acting({
  scene: { SCENE, play },
  city: ".nha-trang",
  path,
  play: meeting,
  STILL,
  full,
});

/** When something is in this hand. An empty one has nothing to keep upright. */
function full(who, k) {
  const { DOWN, TAKEN, SHOWS, cups } = meeting;
  const spans = [...cups(who, k)];
  if (k > 0 && SHOWS[who]) spans.push([SHOWS[who].out, path.HIDES + 0.1]);
  if (who === "tea" && k < 0)
    spans.push([0, DOWN[0]], [TAKEN[0], DOWN[1]], [TAKEN[1], LOOP]);
  if (who === "hero")
    spans.push(
      ...(k < 0
        ? [
            [0, LAID],
            [LOOP - 0.5, LOOP],
          ]
        : [[LIFTS, LOOP]]),
    );
  if (who === "he" && k > 0) spans.push([0, PUTS + 0.05], [TAKES, LOOP]);
  return spans;
}

/** With the back to the viewer the arms are behind the body. */
function member(who) {
  const away = meeting.turnsAway(who);
  return [
    ...person(who),
    ...shown(`.${who} :is(.under, .lap)`, `${who}-under`, [away]),
    ...shown(`.${who} .over`, `${who}-over`, [
      [0, away[0]],
      [away[1], LOOP],
    ]),
  ];
}

function things() {
  const { DOWN, TAKEN, UNCAPS, CAPPED, SHOWS, cups } = meeting;
  const flips = ({ up }) => [
    [0, 1],
    [up - 0.5, 1],
    [up - 0.34, 0.05],
    [up - 0.18, 1],
    [path.HIDES - 0.5, 1],
    [path.HIDES - 0.34, 0.05],
    [path.HIDES - 0.18, 1],
    [LOOP, 1],
  ];
  return [
    ...Object.entries(SHOWS).flatMap(([who, one]) => {
      play(`.${who} .phone`, `${who}-flips`, LOOP);
      return [
        frames(`${who}-flips`, LOOP, flips(one), (k) => moved(`scaleX(${k})`)),
        ...shown(`.${who} .phone-held`, `${who}-phone`, [
          [one.out, path.HIDES + 0.1],
        ]),
        ...shown(`.${who} .screen`, `${who}-screen`, [
          [one.up - 0.34, path.HIDES - 0.34],
        ]),
      ];
    }),
    ...names.flatMap((who) =>
      hands.flatMap(([hand, k]) => {
        const spans = cups(who, k);
        return spans.length
          ? shown(`.${who} .${hand} .cup`, `${who}-${hand}-cup`, spans)
          : [];
      }),
    ),
    ...shown(".steam", "warm", [[POURS + 0.6, CHEERS + 3.2]]),
    ...shown(".stream", "stream", [[POURS + 0.3, POURS + 1.75]]),
    // The flask: in her hand, on the sand, in front of her and back.
    ...shown(".tea .flask", "flask", [
      [0, DOWN[0] + 0.08],
      [TAKEN[0], DOWN[1] + 0.08],
      [TAKEN[1], LOOP],
    ]),
    ...shown(".at-flask", "flask-down", [
      [DOWN[0] + 0.07, TAKEN[0] + 0.01],
      [DOWN[1] + 0.07, TAKEN[1] + 0.01],
    ]),
    ...shown(".tea .cap", "cap", [
      [0, UNCAPS + 0.08],
      [CAPPED, LOOP],
    ]),
    ...shown(".he .box", "box", [
      [0, PUTS + 0.05],
      [TAKES + 0.02, LOOP],
    ]),
    ...shown(".at-box", "box-down", [[PUTS + 0.04, TAKES + 0.03]]),
  ];
}

// ————— The mat. Everything on the sand is in points of the picture.
const on = (x, z, h = 0) => camera.above({ x, z }, h);
function mat() {
  const { ROLL } = meeting;
  const radius = (t) => ROLL.r * Math.sqrt(1 - 0.93 * unrolled(t));
  /** The two ends of the roll and the line between them. */
  const ends = (t) => {
    const r = radius(t);
    const x = MAT.right + (MAT.left - MAT.right) * unrolled(t);
    const [a, b] = [MAT.near, MAT.far].map((z) => ({
      ...on(x, z, r * camera.UNIT),
      size: (r * camera.UNIT * camera.near(z)) / ROLL.r,
    }));
    const line = [b.x - a.x, b.y - a.y];
    return {
      a,
      b,
      turn: (Math.atan2(line[1], line[0]) * 180) / Math.PI,
      long: Math.hypot(...line),
    };
  };
  const spans = spansOf(LOOP, [PUSH, PUSH + PUSHES, FLAT, ROLLS, ROLLED]);
  const spot = (p) => `translate(${round(p.x, 1)}px, ${round(p.y, 1)}px)`;
  const end = (of) => (t) => {
    const p = ends(t)[of];
    return [p.x, p.y, p.size];
  };
  const sized = (x, y, size) =>
    moved(`${spot({ x, y })} scale(${round(size, 3)})`);
  const slack = [0.4, 0.2, 0.012];
  play(".mat", "mat", LOOP);
  play(".roll .end", "roll-end", LOOP);
  play(".roll .lid", "roll-lid", LOOP);
  play(".roll .tube", "roll-tube", LOOP);
  play(".roll .curl", "roll-curl", LOOP);
  // In the hands it lies across, on the sand it lies away from the viewer.
  const turns = [
    [0, 1],
    [LAID - 0.55, 1],
    [LAID, 0],
    [LIFTS, 0],
    [LIFTS + 0.6, 1],
    [LOOP, 1],
  ];
  play(".carried .tube", "carried", LOOP, EASE);
  play(".carried .lid", "carried-lid", LOOP, EASE);
  return [
    `${SCENE} .mat { ${moved("scaleX(1)")} }`,
    frames(
      "mat",
      LOOP,
      follow(spans, (t) => [unrolled(t)], [0.004], 0.04),
      (k) => moved(`scaleX(${round(k)})`),
    ),
    frames("roll-lid", LOOP, follow(spans, end("a"), slack, 0.04), sized),
    frames("roll-end", LOOP, follow(spans, end("b"), slack, 0.04), sized),
    frames(
      "roll-tube",
      LOOP,
      follow(
        spans,
        (t) => {
          const { a, turn, long } = ends(t);
          return [a.x, a.y, turn, long, a.size];
        },
        [0.4, 0.2, 2, 0.2, 0.012],
        0.04,
      ),
      (x, y, turn, long, size) =>
        moved(
          `${spot({ x, y })} rotate(${round(turn, 1)}deg) scale(${round(long, 2)}, ${round(size, 3)})`,
        ),
    ),
    // To the left against the clock, and back with it.
    frames(
      "roll-curl",
      LOOP,
      follow(spans, (t) => [-1400 * unrolled(t)], [12], 0.04),
      (a) => moved(`rotate(${round(a, 0)}deg)`),
    ),
    ...shown(".mat-laid", "laid", [[PUSH, ROLLED]]),
    ...shown(".roll", "roll", [
      [LAID, FLAT],
      [ROLLS, LIFTS],
    ]),
    ...shown(".hero .left .carried", "roll-left", [
      [0, LAID + 0.01],
      [LOOP - 0.5, LOOP],
    ]),
    ...shown(".hero .right .carried", "roll-right", [
      [LIFTS - 0.01, LOOP - 0.9],
    ]),
    frames("carried", LOOP, turns, (k) =>
      moved(`scaleX(${round(0.12 + 0.88 * k, 2)})`),
    ),
    frames("carried-lid", LOOP, turns, (k) =>
      moved(
        `translateX(${round(15 * k, 1)}px) scaleX(${round(1 - 0.37 * k, 2)})`,
      ),
    ),
  ];
}

/** Points of the picture: out of the bush, then to the box. */
const HOME = { x: 910, y: 352, size: 1.15 };
const LOOKS = { x: 768, y: 354, size: 1.15 };
const SITS_AT = { x: 809, y: 334, size: 1 };
/** Both claws are at the sides of the shell. */
const holding = (y) => moved(`translateY(${y}px) rotate(-24deg)`);
function crab() {
  const { comes, there, hides, hidden, back, settles, leaves, away } = CRAB;
  play(".crab-there", "crab", LOOP, EASE);
  play(".crab-there .runs", "runs", LOOP);
  play(".crab-there .rests", "rests", LOOP);
  play(".lifts-shell", "shell", LOOP, EASE);
  play(".crab-there .claw", "claws", LOOP, EASE);
  const spot = ({ x, y, size }) =>
    moved(`translate(${x}px, ${y}px) scale(${size})`);
  const way = [
    [0, HOME],
    [comes, HOME],
    [there, LOOKS],
    [hides, LOOKS],
    [hidden, HOME],
    [back, HOME],
    [settles, SITS_AT],
    [leaves, SITS_AT],
    [away, HOME],
    [LOOP, HOME],
  ];
  const runs = [
    [comes, there],
    [hides, hidden],
    [back, settles],
    [leaves, away],
  ];
  const bounds = (on) => `visibility: ${on ? "visible" : "hidden"};`;
  const rows = [
    [0, 0],
    ...runs.flatMap(([a, b]) => [
      [a, 0],
      [a + 0.01, 1],
      [b - 0.08, 1],
      [b - 0.07, 0],
    ]),
    [LOOP, 0],
  ];
  // It holds the shell up like a phone, and lifts it with the cups.
  const nods = (from, count) =>
    Array.from({ length: count }, (_, i) => [from + i * 0.45, i % 2 ? 0 : -3]);
  const ups = [
    [0, 0],
    [there, 0],
    ...nods(there + 0.4, 6),
    [CHEERS + 0.4, 0],
    ...nods(CHEERS + 0.9, 4),
    [LOOP, 0],
  ];
  return [
    `${SCENE} .crab-there { --light: 1; ${spot(SITS_AT)} }`,
    `${SCENE} .lifts-shell { ${moved("translateY(-3px)")} }`,
    `${SCENE} .crab-there .claw { ${holding(-3)} }`,
    frames("crab", LOOP, way, spot),
    frames("runs", LOOP, rows, bounds),
    frames("rests", LOOP, rows, (on) => bounds(!on)),
    frames("shell", LOOP, ups, (y) => moved(`translateY(${y}px)`)),
    frames("claws", LOOP, ups, holding),
  ];
}

export const motion = () =>
  write("meeting-motion.mjs", LOOP, START, () => [
    ...names.flatMap(member),
    ...things(),
    ...mat(),
    ...crab(),
  ]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion());
