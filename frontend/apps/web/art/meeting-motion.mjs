/**
 * Writes the movement of those who meet the sunset in Nha Trang as keyframes.
 *
 * Run: node art/meeting-motion.mjs > features/city/nha-trang/golden-motion.css
 */
import { pathToFileURL } from "node:url";
import * as camera from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/golden-path.ts";
import {
  casts,
  faded,
  follow,
  fore,
  frames,
  moved,
  placed,
  round,
  spansOf,
  still,
  stillCast,
  stood,
  switched,
  unwound,
  upper,
} from "./keyframes.mjs";
import * as meeting from "./meeting.mjs";
import { EASE, hands, limb, posing, writer } from "./writer.mjs";

const { LOOP, START, SIT, RISE, LAID, PUSH, PUSHES, FLAT, ROLLS } = path;
const { ROLLED, LIFTS, PUTS, TAKES, POURS, CHEERS, CRAB, MAT } = path;
const { names, place, moves, shadow, low, climbs, unrolled } = path;
const { SCENE, play, write } = writer("nha-trang", "golden");
/** The still picture: four on one mat, the cups are up. */
const STILL = CHEERS + 1.6;

/** Seen only in these windows; without movement it is as in the still picture. */
function shown(selector, name, windows) {
  const rows = [[0, +windows.some(([a]) => a <= 0)]];
  for (const [a, b] of windows) {
    if (a > 0) rows.push([a, 0], [a + 0.01, 1]);
    if (b < LOOP) rows.push([b, 1], [b + 0.01, 0]);
  }
  rows.push([LOOP, rows.at(-1)[1]]);
  play(selector, name, LOOP);
  const now = windows.some(([a, b]) => a <= STILL && STILL <= b);
  return [
    ...(now ? [] : [`${SCENE} ${selector} { opacity: 0; }`]),
    frames(name, LOOP, rows, faded),
  ];
}
const lowered = (sink, text) =>
  text.replace("transform:", `transform: translateY(${round(sink, 1)}px)`);
const leaned = (sink, lean) =>
  moved(`translateY(${round(sink, 1)}px) rotate(${round(lean, 1)}deg)`);

function legs(who) {
  const cuts = meeting.stance(who).map(([t]) => t);
  return [
    ["a", -1],
    ["b", 1],
  ].flatMap(([side, k]) => {
    const row = (t) => {
      const { angles, sink } = meeting.leg(who, k, t);
      return [...angles, sink];
    };
    const rows = unwound(
      follow(spansOf(LOOP, cuts), row, [2.2, 0.03, 3, 0.03, 0.35], 0.08),
    );
    const of = (part) => `.${who} .${side} .${part}`;
    play(of("thigh"), `${who}-thigh-${side}`, LOOP);
    play(of("shin"), `${who}-shin-${side}`, LOOP);
    const [u, a, f, b, sink] = row(STILL);
    return [
      `${SCENE} ${of("thigh")} { ${lowered(sink, upper(u, a))} }`,
      `${SCENE} ${of("shin")} { ${fore(a, f, b)} }`,
      frames(
        `${who}-thigh-${side}`,
        LOOP,
        rows,
        (u, a, _f, _b, sink) => lowered(sink, upper(u, a)),
        2,
      ),
      frames(
        `${who}-shin-${side}`,
        LOOP,
        rows,
        (_, a, f, b) => fore(a, f, b),
        2,
      ),
    ];
  });
}

/** What is in the hand keeps upright, however the arm turns and shortens. */
const evened = ([u, , f, b], lean, tilt) =>
  moved(
    `scaleY(${round(1 / b, 2)}) rotate(${round(tilt - u - f - lean, 1)}deg)`,
  );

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

function arms(who) {
  return hands.flatMap(([hand, k]) => {
    const keys = meeting.hands(who, k);
    const one = `.${who} .${hand}`;
    play(one, `${who}-${hand}`, LOOP, EASE);
    play(`${one} .hand`, `${who}-${hand}-end`, LOOP, EASE);
    play(`${one} .evens`, `${who}-${hand}-evens`, LOOP, EASE);
    const now = meeting.arm(who, k, STILL);
    const lean = (t) => meeting.body(who, t)[1];
    return [
      ...posing(`${SCENE} ${one}`, now),
      `${SCENE} ${one} .evens { ${evened(now.angles, 0, 0)} }`,
      ...limb(`${who}-${hand}`, LOOP, keys),
      frames(
        `${who}-${hand}-evens`,
        LOOP,
        keys
          .filter(([t], i) => {
            const [a, b] = [keys[i - 1]?.[0] ?? 0, keys[i + 1]?.[0] ?? LOOP];
            const needed = ([from, to]) => from < b && to > a;
            return t === 0 || t === LOOP || full(who, k).some(needed);
          })
          .map(([t, { angles }, tilt]) => [t, angles, lean(t), tilt]),
        evened,
        2,
      ),
    ];
  });
}

function head(who) {
  const looks = meeting.looks[who];
  const classes = { left: "to-left", right: "to-right" };
  const nods = [
    [0, 0],
    ...meeting.bows[who],
    ...meeting.laughs(who),
    [LOOP, 0],
  ].sort(([a], [b]) => a - b);
  const now = meeting.look(who, STILL);
  play(`.${who} .nods`, `${who}-nods`, LOOP, EASE);
  const sides = ["left", "right", "ahead", "front"].flatMap((look) => {
    const name = classes[look] ?? look;
    play(`.${who} .${name}`, `${who}-${name}`, LOOP);
    return [
      ...(look === now ? [] : [`${SCENE} .${who} .${name} { opacity: 0; }`]),
      switched(`${who}-${name}`, LOOP, looks, look),
    ];
  });
  return [
    ...sides,
    frames(`${who}-nods`, LOOP, nods, (a) => moved(`rotate(${a}deg)`)),
    ...(who === "hero"
      ? []
      : shown(`.${who} .wow`, `${who}-wow`, [meeting.wonders(who)])),
    ...shown(`.${who} .glee`, `${who}-glee`, [
      [meeting.rejoices(who), path.HIDES + 1],
    ]),
    ...shown(`.${who} .calm`, `${who}-calm`, [
      [0, who === "hero" ? meeting.rejoices(who) : meeting.wonders(who)[0]],
    ]),
  ];
}

function person(who) {
  const at = (t) => place(who, t);
  const spans = spansOf(LOOP, moves(who).flat());
  const sits = [SIT[who], SIT[who] + 1.6, RISE[who], RISE[who] + 1.6];
  const shade = (t) => shadow(at(t), low(who, t));
  // A squat on the way down is a moment of the legs, not a stop of the body.
  const torso = meeting
    .stance(who)
    .filter(([t]) => !(t > sits[0] && t < sits[1]))
    .filter(([t]) => !(t > sits[2] && t < sits[3]));
  play(`.${who}`, who, LOOP);
  play(`.${who} .casts`, `dark-${who}`, LOOP);
  play(`.${who} .cast`, `cast-${who}`, LOOP);
  play(`.${who} .torso`, `${who}-torso`, LOOP, EASE);
  const [sink, lean] = meeting.body(who, STILL);
  const away = meeting.turnsAway(who);
  return [
    still(`.nha-trang${SCENE} .${who}`, camera.pose(at(STILL)), 1),
    stillCast(`${SCENE} .${who} .casts`, shade(STILL)),
    `${SCENE} .${who} .torso { ${leaned(sink, lean)} }`,
    frames(
      who,
      LOOP,
      follow(
        spans,
        (t) => stood(at(t), climbs(at(t))),
        [0.09, 0.12, 0.003],
        0.05,
      ),
      placed,
    ),
    ...casts(
      who,
      LOOP,
      spansOf(LOOP, [...moves(who).flat(), ...sits]),
      shade,
      3,
    ),
    frames(`${who}-torso`, LOOP, torso, leaned),
    ...legs(who),
    ...arms(who),
    ...head(who),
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
    ...names.flatMap(person),
    ...things(),
    ...mat(),
    ...crab(),
  ]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion());
