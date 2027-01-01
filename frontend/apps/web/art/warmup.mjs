/**
 * The training before dawn, counted before art/warmup-motion.mjs writes it down:
 * what four friends do and how four crabs repeat it. Units and sides of people are
 * those of art/troupe.mjs, the poses of crabs are those of art/crossfit.mjs.
 */
import { SITS as DOWNS, smooth } from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/predawn-path.ts";
import { REST as CLAW } from "./crossfit.mjs";
import {
  CALM,
  FLOOR,
  REST,
  UP,
  apart,
  aside,
  at,
  beats,
  bent,
  pumps,
  troupe,
} from "./troupe.mjs";

const { LOOP, SQUATS, STARS, SINK, RAISE, JUMPS, ends, PEEKS } = path;
const { NOTICES, AGREES, FALLS, HELPS, TURNED, SITS, WALKS } = path;
const { LAUGHS, RISES, FIVES, LEAVE, PLACES, ROW, SIZES, names } = path;

/** Nobody is a machine: the others are a moment later than she is. */
const LATE = { tea: 0, she: 0.05, five: 0.1, hero: 0.16 };
/** When each repetition begins; the first one she shows alone. */
const times = (who, { from, beat, count }, alone = false) =>
  Array.from({ length: count }, (_, i) => from + i * beat + LATE[who]).slice(
    alone && who !== "tea" ? 1 : 0,
  );

// ————— Bodies: [second, sink, lean, two feet, two knees].
const OUT = [-1, -0.1, 0.5, 1, -0.1, 0.5];
const READY = [1.2, 0, ...apart(9)];
const DOWN = [15, 0, ...apart(9)];
const high = (sink, feet, air) => [
  -sink,
  0,
  ...[-feet, FLOOR - air, 0, feet, FLOOR - air, 0],
];
/** One leg goes aside, the body leans the other way. */
const raised = (s) =>
  s > 0
    ? [0.2, -7, -4.2, FLOOR, 0, 29, -17, 0]
    : [0.2, 7, -29, -17, 0, 4.2, FLOOR, 0];
/** Hands and feet on the sand, the knees up. */
const walks = (sink = 38.5) => [sink, 0, -7.5, -0.6, 18, 7.5, -0.6, 18];
const KNEES = [-0.2, -1, 0.5, 0.2, -1, 0.5];
/** He laughs so much that he sits down and holds his belly. */
const FALLEN = [40, -13, -7.5, -0.6, 18, 9.5, -0.6, 18];

const stances = new Map();
export function stance(who) {
  if (stances.has(who)) return stances.get(who);
  const keys = [];
  const add = (t, pose, knees = OUT) => keys.push([t, ...pose, ...knees]);
  const bow = (s, [from, down, up, to], deep, lean) => {
    add(from, CALM, aside(s));
    add(down, bent(s, deep, lean), aside(s));
    add(up, bent(s, deep, lean), aside(s));
    add(to, CALM, aside(s));
  };
  add(0, CALM);
  for (const set of [SQUATS, SINK]) {
    add(set.from - 0.5, CALM);
    for (const t of times(who, set, set === SQUATS)) {
      add(t, READY);
      add(t + 0.65, DOWN);
      add(t + 0.95, DOWN);
      add(t + 1.5, READY);
    }
    add(ends(set) + 0.5, CALM);
  }
  for (const t of times(who, STARS, true)) {
    add(t, CALM);
    add(t + 0.24, high(5, 8, 6));
    add(t + 0.46, [3, 0, ...apart(13)]);
    add(t + 0.7, [3, 0, ...apart(13)]);
    add(t + 0.94, high(5, 8, 6));
    add(t + 1.16, CALM);
  }
  times(who, RAISE).forEach((t, i) => {
    add(t, CALM);
    add(t + 0.75, raised(i % 2 ? -1 : 1));
    add(t + 1.1, raised(i % 2 ? -1 : 1));
    add(t + 1.8, CALM);
  });
  add(JUMPS.from - 0.5, CALM);
  for (const t of times(who, JUMPS)) {
    add(t, READY);
    add(t + 0.5, DOWN);
    add(t + 0.78, high(12, 6, 13));
    add(t + 1.06, [11, 0, ...apart(9)]);
    add(t + 1.55, READY);
  }
  add(ends(JUMPS) + 0.2, CALM);
  if (who === "hero")
    bow(1, [HELPS - 0.9, HELPS, TURNED + 0.1, TURNED + 1.1], 27, 64);
  const late = LATE[who];
  add(SITS + late, CALM);
  add(SITS + late + DOWNS * 0.55, [24, 0, ...apart(10)]);
  add(SITS + late + DOWNS, walks(), KNEES);
  // The body goes up and down with every step of the hands.
  for (const from of WALKS)
    for (const k of [0.3, 0.9, 1.5]) {
      add(from + k, walks(36.5), KNEES);
      add(from + k + 0.3, walks(), KNEES);
    }
  if (who === "five") {
    add(LAUGHS, walks(), KNEES);
    add(LAUGHS + 0.5, FALLEN, KNEES);
    add(RISES - 0.8, FALLEN, KNEES);
    add(RISES - 0.2, walks(), KNEES);
  }
  add(RISES + late, walks(), KNEES);
  add(RISES + late + DOWNS * 0.45, [24, 0, ...apart(10)]);
  add(RISES + late + DOWNS, CALM);
  const five = [FIVES - 0.8, FIVES, FIVES + 0.15, FIVES + 1];
  if (who === "tea") bow(1, five, 13, 42);
  if (who === "five") bow(1, five, 18, 50);
  add(LOOP, CALM);
  keys.sort((a, b) => a[0] - b[0]);
  stances.set(who, keys);
  return keys;
}

// ————— Hands.
const OPEN = (k) => [k * 27, -74, 3];
const OVER = (k) => [k * 13, -97.5, 3];
const PROPS = (k, up = 0) => [k * (18.5 + up / 2), -44 - up, -5 + up / 2];
const claps = (k, from, to) => [
  at(from - 0.45, REST(k)),
  ...beats(from, to, 0.3, (i) => [k * (i % 2 ? 2 : 9), -64, 15]),
  at(to + 0.5, REST(k)),
];
const waves = (from, to) => [
  at(from - 0.8, REST(1)),
  ...beats(from, to, 0.32, (i) => (i % 2 ? [19, -95, 5] : UP)),
];
const trains = (who, k) => [
  ...times(who, SQUATS, true)
    .concat(times(who, SINK))
    .flatMap((t) => [
      at(t, REST(k)),
      at(t + 0.65, [k * 21, -84, 8]),
      at(t + 0.95, [k * 21, -84, 8]),
      at(t + 1.5, REST(k)),
    ]),
  ...times(who, STARS, true).flatMap((t) => [
    at(t, REST(k)),
    at(t + 0.24, OPEN(k)),
    at(t + 0.46, OVER(k)),
    at(t + 0.7, OVER(k)),
    at(t + 0.94, OPEN(k)),
    at(t + 1.16, REST(k)),
  ]),
  ...times(who, RAISE).flatMap((t) => [
    at(t, REST(k)),
    at(t + 0.75, [k * 27.4, -76, 3]),
    at(t + 1.1, [k * 27.4, -76, 3]),
    at(t + 1.8, REST(k)),
  ]),
  ...times(who, JUMPS).flatMap((t) => [
    at(t, REST(k)),
    at(t + 0.5, [k * 21, -84, 8]),
    at(t + 0.8, OVER(k)),
    at(t + 1.1, [k * 21, -84, 8]),
    at(t + 1.6, REST(k)),
  ]),
];
const crabWalks = (who, k) => {
  const [down, up] = [SITS + LATE[who], RISES + LATE[who]];
  const falls = who === "five";
  return [
    at(down, REST(k)),
    at(down + DOWNS * 0.55, [k * 16.5, -48, -3]),
    at(down + DOWNS, PROPS(k)),
    // The left hand and the right hand go in turn.
    ...WALKS.flatMap((from) =>
      [0, 0.6, 1.2].flatMap((t) => {
        const own = from + t + (k > 0 ? 0 : 0.3);
        return [
          at(own, PROPS(k)),
          at(own + 0.15, PROPS(k, 4)),
          at(own + 0.3, PROPS(k)),
        ];
      }),
    ),
    ...(falls
      ? [
          at(LAUGHS, PROPS(k)),
          at(LAUGHS + 0.6, [k * 6, -56, 12]),
          at(RISES - 0.9, [k * 6, -56, 12]),
          at(RISES - 0.2, PROPS(k)),
        ]
      : []),
    at(up, PROPS(k)),
    at(up + DOWNS * 0.45, [k * 16.5, -48, -3]),
    at(up + DOWNS, REST(k)),
  ];
};
/** Where the tip of a raised claw is over the sand. */
export const claw = (who, k) => ({
  x: PLACES[who] + k * 14.4 * SIZES[who],
  h: 26.4 * SIZES[who],
  z: ROW + 4,
});
const gives = (k, crab) => [
  at(FIVES - 1.1, REST(k)),
  at(FIVES, claw(crab, -k)),
  at(FIVES + 0.15, claw(crab, -k)),
  at(FIVES + 1, REST(k)),
];
/** He takes the little one by the edge of the shell and leads it over the top. */
const HELP = [
  at(HELPS - 0.9, REST(1)),
  at(HELPS, { x: PLACES.little - 12, h: 11, z: ROW + 2 }),
  at(HELPS + 0.3, { x: PLACES.little - 5, h: 23, z: ROW + 2 }),
  at(TURNED, { x: PLACES.little - 1, h: 19, z: ROW + 2 }),
  at(TURNED + 0.1, { x: PLACES.little - 1, h: 19, z: ROW + 2 }),
  at(TURNED + 1.1, REST(1)),
];
const comes = (who) => path.moves(who)[0];
const goes = (who) => path.moves(who).at(-1);
const all = (who, k) => [
  at(0, REST(k)),
  ...pumps(k, comes(who)),
  ...trains(who, k),
  ...crabWalks(who, k),
  ...pumps(k, goes(who)),
  at(LOOP, REST(k)),
];
const doing = {
  tea: (k) => [
    ...all("tea", k),
    ...(k > 0
      ? [
          // Look who is here!
          at(NOTICES, REST(1)),
          at(NOTICES + 0.7, [22, -61, 9]),
          at(NOTICES + 1.3, [22, -61, 9]),
        ]
      : []),
    ...claps(k, AGREES + 0.1, AGREES + 1),
    ...claps(k, TURNED + 0.7, TURNED + 1.9),
    ...(k > 0 ? gives(1, "first") : []),
  ],
  she: (k) => [
    ...all("she", k),
    ...claps(k, NOTICES + 1.3, NOTICES + 2.5),
    ...claps(k, TURNED + 0.6, TURNED + 1.8),
    ...claps(k, FIVES - 0.4, FIVES + 0.2),
    ...(k > 0 ? waves(LEAVE + 0.6, LEAVE + 1) : []),
  ],
  five: (k) => [
    ...all("five", k),
    ...claps(k, TURNED + 0.8, TURNED + 2),
    ...(k > 0 ? gives(1, "third") : []),
  ],
  hero: (k) => [
    ...all("hero", k),
    ...pumps(k, path.moves("hero")[1]),
    ...(k > 0 ? HELP : []),
    ...(k > 0 ? waves(LEAVE - 0.3, LEAVE + 0.35) : []),
  ],
};
export const { body, leg, onBody, hands, arm, palm } = troupe({
  path,
  stance,
  doing,
});

// ————— Heads and faces.
export const looks = {
  tea: [
    [0, "left"],
    [3.5, "right"],
    [5.6, "front"],
    [12, "right"],
    [13.4, "front"],
    [NOTICES - 0.4, "front"],
    [NOTICES + 0.8, "right"],
    [AGREES - 0.2, "front"],
    [44.9, "right"],
    [45.7, "front"],
    [FALLS + 0.5, "right"],
    [57.8, "front"],
    [LAUGHS + 0.2, "right"],
    [RISES + 1.4, "right"],
    [FIVES + 1, "right"],
  ],
  she: [
    [0, "left"],
    [5.9, "left"],
    [8, "front"],
    [12.6, "left"],
    [14.6, "left"],
    [15.7, "front"],
    [NOTICES + 0.3, "front"],
    [AGREES + 0.3, "front"],
    [FALLS + 0.3, "right"],
    [58.4, "left"],
    [61, "front"],
    [LAUGHS + 0.3, "right"],
    [RISES + 1.5, "left"],
    [LEAVE, "front"],
    [76.5, "right"],
  ],
  five: [
    [0, "left"],
    [8.1, "front"],
    [12.8, "left"],
    [15.8, "front"],
    [FALLS + 0.4, "front"],
    [56.2, "right"],
    [58.3, "left"],
    [61, "front"],
    [RISES + 1.5, "right"],
    [FIVES + 1.1, "front"],
    [76.6, "right"],
  ],
  hero: [
    [0, "left"],
    [8.2, "front"],
    [12.5, "left"],
    [15.9, "front"],
    [FALLS + 0.2, "left"],
    [HELPS - 1, "right"],
    [TURNED + 1.3, "right"],
    [58.2, "left"],
    [61, "front"],
    [LAUGHS + 0.2, "left"],
    [LEAVE - 0.2, "front"],
    [75.9, "right"],
  ],
};
export const look = (who, t) =>
  looks[who].filter(([from]) => from <= t + 1e-6).at(-1)[1];
const bow = (from, to, angle) => [
  [from, 0],
  [from + 0.3, angle],
  [to - 0.3, angle],
  [to, 0],
];
export const bows = {
  tea: [...bow(NOTICES + 0.9, AGREES - 0.3, 12), ...bow(50, 53, 10)],
  she: bow(50, 53, 12),
  five: bow(50.2, 53, 7),
  hero: bow(HELPS - 0.8, TURNED + 0.9, 12),
};
const merry = (from, to) => {
  const count = 2 * Math.round((to - from) / 0.8);
  return Array.from({ length: count + 1 }, (_, i) => [
    from + ((to - from) * i) / count,
    i === 0 || i === count ? 0 : i % 2 ? 6 : -5,
  ]);
};
export const laughs = (who) => [
  ...(who === "tea" ? [] : merry(NOTICES + 1.4, NOTICES + 2.6)),
  ...merry(LAUGHS + (who === "five" ? 0 : 0.5), RISES - 0.1),
];
/** The mouth is round when the crabs come and when the little one falls. */
const wows = (who) => {
  const late = { tea: -0.2, she: 0.4, five: 0.5, hero: 0.6 }[who];
  return [
    [NOTICES + late, NOTICES + late + 0.9],
    ...(who === "five" ? [[FALLS + 0.4, FALLS + 2.2]] : []),
  ];
};
export const faces = (who) => {
  const wow = wows(who);
  const met = wow[0][1];
  const glee = [
    [met, 30.4],
    [41, 43],
    [JUMPS.from, FALLS + 0.3],
    [TURNED, LOOP - 2],
  ];
  const calm = [
    [0, wow[0][0]],
    [30.4, 41],
    [43, JUMPS.from],
    [FALLS + (who === "five" ? 2.2 : 0.3), TURNED],
    [LOOP - 2, LOOP],
  ];
  return Object.entries({ wow, glee, calm });
};
/** While they sit, the legs are in front of the body. */
export const sits = (who) => [[SITS + LATE[who] + 0.6, RISES + LATE[who] + 1]];

// ————— Crabs: they look at the people and repeat as well as they can.
const wave = (t, a, b, c, d) => smooth(a, b, t) - smooth(c, d, t);
const mix = (a, b, k) => a + (b - a) * k;
const CLAW_UP = -8;
/** Which repetition it is and the time in it. */
function turn(t, { from, beat, count }) {
  const i = Math.floor((t - from) / beat);
  return i >= 0 && i < count ? [i, t - from - i * beat] : undefined;
}
/** A crab gets it a moment later than people, and the little one much later. */
const SLOW = { first: 0.12, second: 0.2, third: 0.16, little: 0.62 };
export function copies(who, time) {
  const t = time - SLOW[who];
  const pose = { dip: 0, hop: 0, lean: 0, left: CLAW, right: CLAW };
  Object.assign(pose, { liftLeft: 0, liftRight: 0 });
  const claws = (v) => Object.assign(pose, { left: v, right: v });
  const beat = (from, to, every, a, b) => {
    const on = wave(time, from, from + 0.25, to - 0.25, to);
    const k = 0.5 - 0.5 * Math.cos(((time - from) * 2 * Math.PI) / every);
    if (on) claws(mix(CLAW, mix(a, b, k), on));
  };
  // Behind the leaves the claws already go together with the people.
  if (PEEKS[who]) beat(PEEKS[who] + 1.1, COMES(who) - 0.1, STARS.beat, 34, -12);
  let now = turn(t, SINK);
  if (now) {
    const down = wave(now[1], 0.05, 0.6, 0.85, 1.4);
    pose.dip = 0.95 * down;
    claws(mix(CLAW, 2, down));
  }
  now = turn(t, RAISE);
  if (now && t < ends(RAISE)) {
    const [i, s] = now;
    const up = wave(s, 0.05, 0.65, 1, 1.65);
    const right = i % 2 === 0;
    // A man has one leg there, a crab four: it leans too far.
    const far = who === "second" && i === 2 ? 30 : 13;
    pose.lean = (right ? -far : far) * up;
    pose[right ? "liftRight" : "liftLeft"] = 38 * up;
    pose[right ? "right" : "left"] = mix(CLAW, CLAW_UP, up);
    pose[right ? "left" : "right"] = mix(CLAW, 78, up);
  }
  now = turn(t - (who === "little" ? -0.5 : 0), JUMPS);
  if (now) {
    const [i, s] = now;
    const air = Math.min(1, Math.max(0, (s - 0.5) / 0.56));
    const top = who === "little" && i === 1 ? 22 : 13;
    pose.dip =
      0.9 * wave(s, 0, 0.4, 0.5, 0.58) + 0.6 * wave(s, 1, 1.1, 1.15, 1.5);
    pose.hop = top * 4 * air * (1 - air);
    claws(mix(CLAW, CLAW_UP, wave(s, 0.45, 0.7, 1, 1.4)));
  }
  if (who === "little") {
    // On its back it works with everything it has.
    const on = wave(time, FALLS, FALLS + 0.2, HELPS - 0.3, HELPS);
    if (on) {
      const k = Math.sin(((time - FALLS) * 2 * Math.PI) / 0.5);
      pose.liftLeft = 16 * k * on;
      pose.liftRight = -16 * k * on;
      pose.left = CLAW + 26 * k * on;
      pose.right = CLAW - 26 * k * on;
    }
    beat(TURNED + 0.7, TURNED + 2.5, 0.5, 30, -16);
  } else beat(TURNED + 0.3, TURNED + 1.9, 0.4, 14, -22);
  // Now they show how it is done: fast, low and with the claws up.
  for (const [from, to] of SHOWS) {
    const on = wave(time, from - 0.3, from, to, to + 0.3);
    if (on) {
      claws(mix(pose.left, CLAW_UP, on));
      pose.dip = 0.35 * on;
    }
  }
  const mine = { first: "left", third: "left" }[who];
  if (mine) {
    // The palm meets this claw, see `claw`.
    const other = mine === "left" ? "right" : "left";
    for (const one of [mine, other])
      pose[one] = mix(
        pose[one],
        one === mine ? CLAW_UP : pose[one],
        wave(time, FIVES - 0.9, FIVES - 0.4, FIVES + 0.3, FIVES + 0.7),
      );
  } else beat(FIVES - 0.3, FIVES + 1, 0.4, 14, -22);
  return pose;
}
const COMES = (who) =>
  path.COME + { first: 0, second: 0.6, third: 1.2, little: 1.9 }[who];
export const arrives = COMES;
/** While people get ready and while they try, the crabs run to and fro. */
export const SHOWS = [
  [WALKS[0] + 0.1, WALKS[0] + 1],
  [WALKS[0] + 1.3, WALKS[0] + 2.2],
  [WALKS[1] + 0.2, WALKS[1] + 1.1],
  [WALKS[1] + 1.4, WALKS[1] + 2.3],
];
export { names };
