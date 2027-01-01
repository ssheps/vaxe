/**
 * The evening of five friends, counted before art/charades-motion.mjs writes it
 * down: what the legs, the backs, the hands and the heads do and who holds what.
 * Units and sides are those of art/troupe.mjs.
 */
import { SITS, UNIT } from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/evening-path.ts";
import {
  CALM,
  LOW,
  POCKET,
  READ,
  REST,
  UP,
  FLOOR,
  apart,
  aside,
  at,
  bent,
  phone,
  troupe,
} from "./troupe.mjs";

const { LOOP, COMES, ASKS, STARS, LAUGHS, HIDES, MOVES, TRIES } = path;
const { SHRUGS, OFFERS, MIMES, GUESSED, SUN, SINKS, DOWN } = path;
const { NOTICED, TURNS, LIFTS, GATHERS, FOLDED, THROWS, PUTS } = path;
const { LANTERN, names, seated } = path;

// ————— The body.
/** With the face to the viewer the knees go to him, and then aside. */
const SQUAT = [24, 0, ...apart(4.4)];
const AHEAD = [-0.5, -0.15, 1, 0.5, -0.15, 1];
/** On the plaid: the shins are crossed in front. */
const crossed = (lean = 0) => [LOW, lean, 3, FLOOR, 13, -3, FLOOR, 15];
const KNEES = [-1, -0.1, 0.3, 1, -0.1, 0.3];
/** Legs wide apart: a crab, and the sun near the water. */
const wide = (deep, lean = 0) => [deep, lean, ...apart(14)];
const OUT = [-1, -0.1, 0.5, 1, -0.1, 0.5];

const stances = new Map();
/** [second, sink, lean, two feet, two knees] */
export function stance(who) {
  if (stances.has(who)) return stances.get(who);
  const keys = [];
  const add = (t, pose, knees) => keys.push([t, ...pose, ...knees]);
  const bow = (s, from, down, up, to) => {
    add(from, CALM, aside(s));
    add(down, bent(s), aside(s));
    add(up, bent(s), aside(s));
    add(to, CALM, aside(s));
  };
  for (const [down, up] of seated(who)) {
    if (down > 0) {
      add(down, CALM, AHEAD);
      add(down + SITS * 0.55, SQUAT, AHEAD);
      add(down + SITS, crossed(), KNEES);
    } else add(0, crossed(), KNEES);
    // Closer to the neighbour on the left.
    const t = MOVES[who];
    if (t > down && t < up) {
      add(t, crossed(), KNEES);
      add(t + 0.4, crossed(-7), KNEES);
      add(t + 0.9, crossed(), KNEES);
    }
    if (up < LOOP) {
      add(up, crossed(), KNEES);
      add(up + SITS * 0.45, SQUAT, AHEAD);
      add(up + SITS, CALM, AHEAD);
    } else add(LOOP, crossed(), KNEES);
  }
  if (who === "he") {
    bow(-1, LIFTS - 0.9, LIFTS, LIFTS + 0.12, LIFTS + 1.1);
    bow(-1, PUTS - 1, PUTS, PUTS + 0.1, PUTS + 1);
  }
  if (who === "tea") {
    bow(1, GATHERS - 0.85, GATHERS, FOLDED, FOLDED + 0.9);
    bow(1, THROWS - 0.75, THROWS, THROWS + 0.6, THROWS + 1.5);
  }
  if (who === "hero") {
    add(MIMES - 0.3, CALM, OUT);
    add(MIMES + 0.5, wide(13), OUT);
    // Aside, like a crab, and a little up and down with every step.
    for (const t of [25.4, 26.8, 28.2]) {
      add(t, wide(13), OUT);
      add(t + 0.3, wide(9, 4), OUT);
      add(t + 0.65, wide(13), OUT);
    }
    add(GUESSED + 0.5, wide(13), OUT);
    add(GUESSED + 1.4, CALM, OUT);
  }
  if (who === "five") {
    // He comes running, leans on the knees and gets his breath back.
    const runs = [2, -9, ...apart(4.2)];
    add(COMES, CALM, aside(-1));
    add(COMES + 0.4, runs, aside(-1));
    add(4.6, runs, aside(-1));
    add(5.3, [7, -25, ...apart(5)], aside(-1));
    add(5.8, [6, -22, ...apart(5)], aside(-1));
    add(6.2, [7, -25, ...apart(5)], aside(-1));
    add(6.9, CALM, aside(-1));
    // He tries to sit down, and there is nowhere to.
    add(TRIES, CALM, AHEAD);
    add(TRIES + 0.7, [15, -5, ...apart(4.4)], AHEAD);
    add(TRIES + 1, [15, -5, ...apart(4.4)], AHEAD);
    add(TRIES + 1.6, CALM, AHEAD);
    add(SUN, CALM, OUT);
    add(SUN + 0.9, wide(3), OUT);
    add(SINKS, wide(3), OUT);
    add(DOWN, wide(25), OUT);
    add(TURNS + 0.2, wide(25), OUT);
    add(TURNS + 1.3, CALM, OUT);
  }
  keys.sort((a, b) => a[0] - b[0]);
  const first = keys[0].slice(1);
  if (keys[0][0] > 0) keys.unshift([0, ...first]);
  if (keys.at(-1)[0] < LOOP) keys.push([LOOP, ...keys[0].slice(1)]);
  stances.set(who, keys);
  return keys;
}

// ————— Things. How high a hand is when the lantern stands on the sand.
export const TALL = 17;
export const SHOWS = { out: 6.9, up: ASKS };

// ————— Hands.
const LAP = (k) => [k * 13, -46.5, 9];
const SHRUG = (k, up = 0) => [k * 25, -64 - up, 6];
/** Claws: the elbows aside, the fingers up. */
const CLAW = (k, up = 0) => [k * 22, -87 - up, 4];
/** A ring over the head. */
const RING = (k) => [k * 5, -95.5, 4];
/** Far away to the right, where the lights are. */
const THERE = [27, -89, 2];
const CLAP = (k, open) => [k * (open ? 9 : 2), -62, 15];
const KNEE = (k) => [-3 + k * 4, -47, 10];
const CARRY = [-13.4, -46, 4];
/** The plaid hangs over the right arm. */
const BUNDLE = (k) => (k > 0 ? [15, -56, 8] : REST(-1));

const beats = (from, to, step, pose) => {
  const count = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: count + 1 }, (_, i) =>
    at(from + ((to - from) * i) / count, pose(i)),
  );
};
const claps = (k, from, to) => [
  at(from - 0.5, LAP(k)),
  ...beats(from, to, 0.3, (i) => CLAP(k, i % 2 === 0)),
  at(to + 0.6, LAP(k)),
];
/** Running away the arms work from the elbows. */
const pumps = (k, [from, to]) => [
  at(from, REST(k)),
  ...beats(from + 0.5, to - 0.4, 0.5, (i) =>
    (i + (k > 0)) % 2 ? [k * 12.6, -60, 9] : [k * 13.6, -49, -3],
  ),
  at(to + 0.2, REST(k)),
];
const away = (who) => path.moves(who).find(([from]) => from > 47.2);
/** Sits down and stands up: where the free hands are. */
const lap = (who, k) =>
  seated(who).flatMap(([down, up]) => [
    ...(down > 0
      ? [at(down, REST(k)), at(down + SITS, LAP(k))]
      : [at(0, LAP(k))]),
    ...(up < LOOP ? [at(up, LAP(k)), at(up + SITS, REST(k))] : []),
    ...(up > LOOP ? [at(LOOP, LAP(k))] : []),
  ]);
/** From the lap to a place and back. */
const shows = (k, from, to, pose) => [
  at(from - 0.8, LAP(k)),
  at(from, pose),
  at(to, pose),
  at(to + 0.85, LAP(k)),
];
const onSand = (x, h, z) => ({ x, h, z });
/** She pulls the plaid to herself; the next evening she throws it open. */
const gathers = (k) => {
  const z = 1128 - k * 18;
  const hem = (x, h) => onSand(x + 5 * k, k > 0 ? h : h + 18, z);
  return [
    at(GATHERS - 0.85, REST(k)),
    at(GATHERS, hem(-186, 5)),
    at(FOLDED, hem(-203, 9)),
    at(FOLDED + 0.9, BUNDLE(k)),
    at(THROWS - 0.75, BUNDLE(k)),
    at(THROWS - 0.1, hem(-203, 10)),
    at(THROWS + 0.35, hem(-182, 11)),
    at(THROWS + 0.6, hem(-184, 6)),
    at(THROWS + 1.5, REST(k)),
  ];
};
const grip = onSand(LANTERN.x, TALL * UNIT, LANTERN.z);

const doing = {
  tea: (k) => [
    ...lap("tea", k),
    ...(k > 0
      ? // No sun any more: look at the stars.
        shows(1, STARS, STARS + 1.5, [12.5, -98, 3])
      : shows(-1, 85, 86.2, [-19, -58, 9])),
    ...claps(k, GUESSED + 0.3, GUESSED + 1.2),
    ...gathers(k),
  ],
  hero: (k) => [
    ...lap("hero", k),
    ...(k > 0 ? shows(1, 1, 2, [18, -58, 10]) : []),
    at(SHRUGS, REST(k)),
    at(SHRUGS + 0.5, SHRUG(k)),
    at(SHRUGS + 0.75, SHRUG(k, 4)),
    at(SHRUGS + 1, SHRUG(k)),
    ...(k > 0
      ? [
          // Sit down here, the place is free.
          at(OFFERS + 0.2, [21, -60, 10]),
          at(OFFERS + 0.6, [13, -46, 13]),
        ]
      : []),
    at(21.5, REST(k)),
    at(MIMES - 0.3, REST(k)),
    ...beats(MIMES + 0.5, GUESSED + 0.3, 0.47, (i) => CLAW(k, i % 2 ? 5 : 0)),
    // You have guessed!
    at(GUESSED + 1, SHRUG(k, 2)),
    at(GUESSED + 1.6, SHRUG(k)),
    at(32.1, REST(k)),
    ...pumps(k, away("hero")),
  ],
  she: (k) => [
    ...lap("she", k),
    ...claps(k, GUESSED + 0.4, GUESSED + 1.6),
    // The hands on the cheeks: how beautiful.
    ...shows(k, NOTICED + 0.7, NOTICED + 2, [k * 7.4, -82, 9]),
    ...pumps(k, away("she")),
  ],
  he: (k) => [
    ...lap("he", k),
    ...(k > 0
      ? [
          at(2.9, LAP(1)),
          ...beats(3.8, 5, 0.4, (i) => (i % 2 ? [19, -95, 5] : UP)),
          at(5.95, LAP(1)),
          // Here is a place. Is it?
          at(14.7, LAP(1)),
          ...beats(15.1, 15.9, 0.27, (i) => [23, i % 2 ? -51 : -56, 8]),
          at(16.6, LAP(1)),
          ...shows(1, NOTICED, NOTICED + 2, THERE),
          at(LIFTS, REST(1)),
          ...pumps(1, away("he")),
        ]
      : [
          at(LIFTS - 0.9, REST(-1)),
          at(LIFTS, grip),
          at(LIFTS + 0.12, grip),
          at(LIFTS + 1.1, CARRY),
          ...beats(51.3, 60, 0.5, () => CARRY).map(([t, v], i) => [
            t,
            v,
            i % 2 ? 9 : -9,
          ]),
          at(61, CARRY),
          at(PUTS - 1, CARRY),
          at(PUTS, grip),
          at(PUTS + 0.1, grip),
          at(PUTS + 1, REST(-1)),
        ]),
  ],
  five: (k) => [
    ...lap("five", k),
    at(COMES, REST(k)),
    ...(k < 0
      ? beats(COMES + 0.85, 4.3, 0.36, (i) =>
          i % 2 ? [-20, -93, 5] : [-15, -97, 5],
        )
      : beats(COMES + 0.5, 4.5, 0.5, (i) =>
          i % 2 ? [12.6, -58, 9] : [13.6, -48, -3],
        )),
    at(5.5, KNEE(k)),
    at(6.3, KNEE(k)),
    at(6.9, k > 0 ? POCKET : REST(-1)),
    ...(k > 0
      ? [
          ...phone(SHOWS.out - 0.05, SHOWS.up),
          at(STARS + 1.3, UP, 5),
          at(STARS + 2.15, READ, -14),
          at(HIDES + 0.1, POCKET),
          at(HIDES + 0.6, REST(1)),
        ]
      : [
          at(10.6, REST(-1)),
          at(11.1, SHRUG(-1)),
          at(11.9, SHRUG(-1)),
          at(12.6, REST(-1)),
        ]),
    at(TRIES, REST(k)),
    at(TRIES + 0.7, [k * 20, -56, 8]),
    at(TRIES + 1, [k * 20, -56, 8]),
    at(TRIES + 1.6, REST(k)),
    ...(k < 0
      ? [
          // He scratches his head.
          at(17.1, REST(-1)),
          ...beats(18, 19.1, 0.3, (i) => [i % 2 ? -9.5 : -7, -93.5, 4]),
          at(20, REST(-1)),
        ]
      : [
          // Who, me?
          at(20.9, REST(1)),
          at(21.4, [3, -62, 12]),
          at(21.9, [3, -62, 12]),
          at(22.4, REST(1)),
          at(GUESSED - 0.85, LAP(1)),
          ...beats(GUESSED, GUESSED + 1.2, 0.3, (i) => [
            14,
            i % 2 ? -90 : -98,
            4,
          ]),
          at(GUESSED + 2.1, LAP(1)),
        ]),
    at(SUN - 0.3, REST(k)),
    at(SUN + 0.3, [k * 25, -80, 4]),
    at(SUN + 0.9, RING(k)),
    at(TURNS, RING(k)),
    ...(k > 0
      ? [at(TURNS + 0.8, THERE), at(TURNS + 2.2, THERE), at(TURNS + 3, REST(1))]
      : [
          at(TURNS + 0.9, REST(-1)),
          // Come on, all of you!
          at(45.1, REST(-1)),
          ...beats(46, 46.6, 0.3, (i) =>
            i % 2 ? [-19, -88, 6] : [-13, -95, 6],
          ),
        ]),
    ...pumps(k, away("five")),
    at(LOOP, REST(k)),
  ],
};
export const { body, leg, onBody, hands, arm, palm } = troupe({
  path,
  stance,
  doing,
});

// ————— Heads: where they look and how low.
const friends = (who) => who !== "five";
export const looks = {
  tea: [
    [0, "right"],
    [STARS - 0.2, "front"],
    [12.3, "right"],
    [22, "left"],
    [GUESSED + 0.1, "front"],
    [31.3, "left"],
    [32.8, "right"],
    [34.6, "left"],
    [NOTICED + 0.2, "front"],
    [NOTICED + 0.9, "right"],
    [43.7, "front"],
    [44.5, "right"],
    [FOLDED + 0.9, "ahead"],
    [66, "left"],
    [THROWS - 0.9, "right"],
  ],
  hero: [
    [0, "left"],
    [3, "right"],
    [LAUGHS, "front"],
    [12.2, "right"],
    [13.2, "left"],
    [14.4, "right"],
    [16, "front"],
    [16.7, "left"],
    [17.2, "front"],
    [OFFERS, "right"],
    [21.5, "left"],
    [23.6, "front"],
    [31.6, "right"],
    [34.3, "left"],
    [NOTICED + 0.35, "front"],
    [NOTICED + 1.1, "right"],
    [44, "left"],
    [44.9, "right"],
    [47.2, "ahead"],
    [66, "left"],
    [79.6, "right"],
    [81, "left"],
  ],
  she: [
    [0, "right"],
    [1.5, "left"],
    [3.3, "right"],
    [LAUGHS + 0.1, "front"],
    [12.5, "right"],
    [13.5, "left"],
    [14.6, "right"],
    [16.3, "left"],
    [17, "front"],
    [17.9, "left"],
    [20.9, "right"],
    [22.2, "left"],
    [GUESSED + 0.2, "front"],
    [31.5, "left"],
    [NOTICED + 0.45, "front"],
    [43.8, "right"],
    [44.7, "left"],
    [45.8, "right"],
    [47.4, "ahead"],
    [66, "left"],
    [80.2, "right"],
    [81, "left"],
    [84.2, "right"],
  ],
  he: [
    [0, "left"],
    [2.7, "right"],
    [LAUGHS + 0.15, "front"],
    [12.3, "right"],
    [16.8, "left"],
    [20.8, "right"],
    [22.6, "left"],
    [GUESSED + 0.25, "front"],
    [31.2, "left"],
    [NOTICED - 0.3, "right"],
    [43.9, "left"],
    [45.2, "right"],
    [48.2, "left"],
    [50.7, "ahead"],
    [66, "left"],
  ],
  five: [
    [0, "left"],
    [SHOWS.out - 0.1, "right"],
    [SHOWS.up - 0.2, "front"],
    [12.8, "left"],
    [TRIES + 0.3, "front"],
    [TRIES + 1.7, "left"],
    [21.2, "front"],
    [22.1, "left"],
    [GUESSED, "front"],
    [31.6, "left"],
    [35.5, "front"],
    [TURNS, "right"],
    [44.2, "front"],
    [45.2, "right"],
    [46, "front"],
    [47.3, "ahead"],
    [66, "left"],
  ],
};
export const look = (who, t) =>
  looks[who].filter(([from]) => from <= t + 1e-6).at(-1)[1];

/** Down to the phone and to the things, up to the stars: [second, degrees]. */
const bow = (from, to, angle) => [
  [from, 0],
  [from + 0.3, angle],
  [to - 0.3, angle],
  [to, 0],
];
export const bows = {
  tea: [
    ...bow(20, 21.2, -6),
    ...bow(GATHERS - 0.6, FOLDED + 0.7, -12),
    ...bow(THROWS - 0.8, THROWS + 1.2, -12),
  ],
  hero: bow(20.7, 21.4, 12),
  she: bow(14.8, 16, 12),
  he: [
    ...bow(14.9, 16.4, 14),
    ...bow(LIFTS - 0.7, LIFTS + 0.9, 12),
    ...bow(PUTS - 0.8, PUTS + 0.8, 12),
  ],
  five: [
    ...bow(5, 6.4, 14),
    ...bow(SHOWS.out + 0.1, SHOWS.up - 0.3, 17),
    ...bow(13.2, 15, -12),
    ...bow(20, 21, -10),
  ],
};
const merry = (from, to) => {
  const count = 2 * Math.round((to - from) / 0.8);
  return Array.from({ length: count + 1 }, (_, i) => [
    from + ((to - from) * i) / count,
    i === 0 || i === count ? 0 : i % 2 ? 6 : -5,
  ]);
};
export const laughs = (who) => [
  ...(friends(who) ? merry(LAUGHS + 0.1, 12) : merry(11.2, 12.7)),
  ...merry(GUESSED + 0.3, GUESSED + 1.6),
];

// ————— Faces. What is not surprise, joy or doubt is a calm smile.
const moods = {
  tea: {
    wow: [[NOTICED + 0.2, NOTICED + 0.9]],
    glee: [
      [STARS - 0.2, 12.3],
      [GUESSED + 0.1, 31.3],
      [43.7, 44.5],
    ],
  },
  hero: {
    wow: [[NOTICED + 0.35, NOTICED + 1.1]],
    glee: [
      [LAUGHS, 12.2],
      [23.6, 31.6],
    ],
    doubt: [[16, 16.7]],
  },
  she: {
    wow: [[NOTICED + 0.45, NOTICED + 1.1]],
    glee: [
      [LAUGHS + 0.1, 12.5],
      [GUESSED + 0.2, 31.5],
      [NOTICED + 1.1, 43.8],
    ],
    doubt: [[17, 17.9]],
  },
  he: {
    wow: [],
    glee: [
      [LAUGHS + 0.15, 12.3],
      [GUESSED + 0.25, 31.2],
    ],
  },
  five: {
    wow: [[STARS + 0.3, 11]],
    glee: [
      [11, 12.8],
      [GUESSED, 31.6],
      [44.2, 47.3],
    ],
    doubt: [[TRIES + 0.3, TRIES + 1.7]],
  },
};
export const faces = (who) => {
  const { wow, glee, doubt = [] } = moods[who];
  const busy = [...wow, ...glee, ...doubt].sort(([a], [b]) => a - b);
  const calm = [];
  let from = 0;
  for (const [a, b] of busy) {
    if (a > from + 0.02) calm.push([from, a]);
    from = b;
  }
  calm.push([from, LOOP]);
  return Object.entries({ wow, glee, doubt, calm }).filter(
    ([, windows]) => windows.length,
  );
};
/** With the face to the viewer the legs of those who sit are in front. */
export const sits = (who) =>
  seated(who).map(([down, up]) => [
    Math.max(0, down + SITS * 0.3),
    Math.min(LOOP, up + SITS * 0.7),
  ]);
export { names };
