/**
 * Four strangers meet the sunset, counted before art/meeting-motion.mjs writes it
 * down: what the legs, the backs, the hands and the heads do and who holds what.
 * Bodies are in units of a drawn person, the feet are at 0, 0, the third number is
 * how far towards the viewer. k is the hand: -1 on the left of the picture.
 */
import { SITS, UNIT } from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/golden-path.ts";
import { bend, between, keyed, poses, reach } from "./limbs.mjs";

const { LOOP, SIGN, SAME, LAUGHS, HIDES, LAID, PUSH, PUSHES, POURS } = path;
const { SIT, PUTS, CHEERS, RISE, TAKES, ROLLS, LIFTS } = path;
const { FLASK, BOX, MAT, MIDDLE, place, unrolled, walks } = path;

// ————— The body: how low, how far it leans, where the feet and the knees are.
const FLOOR = -2.6;
const apart = (w) => [-w, FLOOR, 0, w, FLOOR, 0];
const CALM = [0, 0, ...apart(4.2)];
/** Down to the sand on the side `s`. */
const bent = (s, deep = 25, lean = 64) => [deep, lean * s, ...apart(9)];
const aside = (s) => [s * 0.9 - 0.15, -0.3, 0.5, s * 0.9 + 0.15, -0.3, 0.5];
/** With the back to the viewer the knees go away from him and aside. */
const SQUAT = [24, 0, ...apart(4.4)];
const AWAY = [-0.5, -0.15, -1, 0.5, -0.15, -1];
/** On the mat: the legs are crossed in front of the body. */
export const LOW = 36;
const CROSSED = [LOW, 0, 1, -2.4, -13, -1, -2.4, -13];
const WIDE = [-0.75, -0.25, -0.6, 0.75, -0.25, -0.6];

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
  const sit = () => {
    const [a, b] = [SIT[who], RISE[who]];
    add(a, CALM, AWAY);
    add(a + SITS * 0.55, SQUAT, AWAY);
    add(a + SITS, CROSSED, WIDE);
    add(b, CROSSED, WIDE);
    add(b + SITS * 0.45, SQUAT, AWAY);
    add(b + SITS, CALM, AWAY);
  };
  if (who === "hero") {
    bow(-1, LAID - 1.1, LAID, PUSH + PUSHES + 0.1, 33.2);
    sit();
    bow(1, ROLLS - 1, ROLLS - 0.15, LIFTS, LIFTS + 1.15);
  } else if (who === "he") {
    bow(1, PUTS - 0.9, PUTS, PUTS + 0.15, PUTS + 1.15);
    sit();
    bow(1, TAKES - 1, TAKES - 0.05, TAKES + 0.1, TAKES + 1);
  } else sit();
  const first = keys[0].slice(1);
  const all = [[0, ...first], ...keys, [LOOP, ...first]];
  stances.set(who, all);
  return all;
}
/** Down and up in one go: a squat on the way is not a stop. */
export function body(who, t) {
  const now = keyed(stance(who), t);
  const passes = (from, mid) => {
    const k = (t - from) / SITS;
    if (k <= 0 || k >= 1) return;
    const s = k * k * (3 - 2 * k);
    now[0] = LOW * (mid < 0.5 ? 1 - s : s);
  };
  passes(SIT[who], 0.55);
  passes(RISE[who], 0.45);
  return now;
}
export const SHINS = [18, 20.4];
export function leg(who, k, t) {
  const now = body(who, t);
  const n = k < 0 ? 0 : 3;
  const foot = now.slice(2 + n, 5 + n);
  const knee = now.slice(8 + n, 11 + n);
  const hip = [k * 4.2, -41 + now[0], 0];
  return { ...bend(hip, foot, knee, SHINS), sink: now[0] };
}

const rad = Math.PI / 180;
/** From a point of the sand to a point of the upper body, as it leans now. */
export function onBody(who, t, { x, h, z }) {
  const at = place(who, t);
  const [sink, lean] = body(who, t);
  const [dx, dy] = [(x - at.x) / UNIT, -h / UNIT - sink + 41];
  const [c, s] = [Math.cos(-lean * rad), Math.sin(-lean * rad)];
  return [dx * c - dy * s, dx * s + dy * c - 41, (at.z - z) / UNIT];
}
/** And back: where a point of the body is over the sand. */
export function onSand(who, t, [x, y, f]) {
  const at = place(who, t);
  const [sink, lean] = body(who, t);
  const [c, s] = [Math.cos(lean * rad), Math.sin(lean * rad)];
  const dy = y + 41;
  return {
    x: at.x + (x * c - dy * s) * UNIT,
    h: -(x * s + dy * c - 41 + sink) * UNIT,
    z: at.z - f * UNIT,
  };
}

// ————— Things. Heights are from the middle of a thing to the sand, in units.
export const ROLL = { r: 5.4, long: 34 };
export const STANDS = { flask: 13, box: 6.4 };
const HALF = 10.5; // of the box: a hand is on each side
export const rollAt = (t) => ({
  x: MAT.right + (MAT.left - MAT.right) * unrolled(t),
  h: ROLL.r * UNIT,
  z: MIDDLE,
});

// ————— Hands.
const REST = (k) => [k * 12.5, -44.5, 3];
const LAP = (k) => [k * 7.5, -48, -12];
/** In front of the body: nobody sees it from behind. */
const INSIDE = (k) => [k * 3.4, -57, -13];
/** From neighbour to neighbour, over the shoulders. */
const GIVE = (k) => [k * 14.4, -79, -13];
const HOLD = (k) => [k * 13.8, -53, -5];
const READ = [8, -60, 11];
const UP = [15.5, -97, 5];
const POCKET = [11.6, -44.5, 4];
const CARRY = [-13, -51, 5];
const BEARS = [13, -51, 5];
/** On the own knee, bent to the side `s`. */
const KNEE = (s) => [s * 7, -48, 10];
const BEAR = (k) => [k * HALF, -54, 9];

/** When a cup goes from hand to hand: [second, who gives, who takes]. */
export const PASSES = [
  [43.4, "tea", "hero"],
  [45.2, "hero", "she"],
  [47, "she", "he"],
  [47.3, "tea", "hero"],
  [49.1, "hero", "she"],
  [51, "tea", "hero"],
];
/** Empty ones go back, one into another. */
export const BACK = [
  [64, "he", "she"],
  [65.7, "she", "hero"],
  [67.4, "hero", "tea"],
];
/** She fills them in front of herself and keeps the last one. */
export const FILLED = [46.2, 49.9, 52.7];
/** The flask gets on the sand and off it. */
export const DOWN = [40.5, 54.6];
export const TAKEN = [44.4, 68.4];
export const CAPPED = 69.6;
export const UNCAPS = POURS - 0.8;
/** From the right hand to the left one or back, in front of the body. */
const SWAPS = 0.85;
const STAYS = 0.12;

const at = (t, v, tilt = 0) => [t, v, tilt];
/** The hand goes to a neighbour's one and leaves it. */
const meets = (k, t) => [
  at(t - 0.75, INSIDE(k)),
  at(t - STAYS, GIVE(k)),
  at(t + STAYS, GIVE(k)),
  at(t + SWAPS, INSIDE(k)),
];
const own = (who, k) =>
  [...PASSES, ...BACK]
    .filter(([, a, b]) => who === (k > 0 ? a : b))
    .map(([t]) => t);
const back = (who, k) =>
  BACK.filter(([, a, b]) => who === (k > 0 ? b : a)).map(([t]) => t);
const first = (who, k) =>
  PASSES.filter(([, a, b]) => who === (k > 0 ? a : b)).map(([t]) => t);

/** Everybody with a cup: up to the sun, and then a sip. */
const toast = (late) => [
  at(CHEERS - 0.3 + late, HOLD(1)),
  at(CHEERS + 0.7 + late, [13, -96.5, -6]),
  at(CHEERS + 1.3 + late, [14.4, -94.5, -6]),
  at(CHEERS + 1.9 + late, [13, -96.5, -6]),
  at(CHEERS + 2.6 + late, [13, -96.5, -6]),
  at(CHEERS + 3.2 + late, [11.8, -88, -14]),
  at(CHEERS + 3.8 + late, [5, -82, -10], -18),
  at(CHEERS + 4.5 + late, [5, -82, -10], -26),
  at(CHEERS + 5.1 + late, [11, -70, -12], -6),
  at(CHEERS + 5.8 + late, HOLD(1)),
];
const LATE = { tea: 0, hero: 0.16, she: 0.34, he: 0.5 };
/** What the hands do while they sit. */
function sitting(who, k) {
  const begins = SIT[who];
  const ends = RISE[who];
  const out = back(who, k);
  const go = first(who, k).flatMap((t) => meets(k, t));
  const come = out.flatMap((t) => meets(k, t));
  if (who === "tea") {
    if (k > 0)
      return [
        at(begins, [13, -53, 8]),
        at(begins + 0.9, HOLD(1)),
        at(42.4, HOLD(1)),
        ...go,
        at(FILLED[2] + 0.2, INSIDE(1)),
        at(FILLED[2] + 1, HOLD(1)),
        ...toast(LATE.tea),
        at(66.4, LAP(1)),
        ...come,
        at(CAPPED + 0.2, INSIDE(1)),
        at(ends + SITS, REST(1)),
      ];
    const on = (t) => at(t, { ...FLASK, h: STANDS.flask * UNIT });
    return [
      at(begins, CARRY),
      at(begins + SITS, [-14, -50, -3]),
      on(DOWN[0]),
      on(DOWN[0] + 0.15),
      at(DOWN[0] + 1, LAP(-1)),
      at(TAKEN[0] - 0.8, LAP(-1)),
      on(TAKEN[0] - 0.05),
      on(TAKEN[0] + 0.1),
      at(TAKEN[0] + 1, INSIDE(-1)),
      at(DOWN[1] - 0.95, INSIDE(-1)),
      on(DOWN[1]),
      on(DOWN[1] + 0.15),
      at(DOWN[1] + 1, LAP(-1)),
      at(TAKEN[1] - 0.8, LAP(-1)),
      on(TAKEN[1] - 0.05),
      on(TAKEN[1] + 0.1),
      at(TAKEN[1] + 1, INSIDE(-1)),
      at(CAPPED + 0.1, INSIDE(-1)),
      at(ends + SITS, CARRY),
    ];
  }
  if (k < 0)
    return [
      at(begins, REST(-1)),
      at(begins + SITS, LAP(-1)),
      ...go,
      at(go.at(-1)[0] + 0.5, LAP(-1)),
      ...come.slice(0, 0),
      ...(out.length
        ? [at(out[0] - 1.3, LAP(-1)), ...come, at(out[0] + 1.4, LAP(-1))]
        : []),
      at(ends, LAP(-1)),
      at(ends + SITS, REST(-1)),
    ];
  const last = own(who, -1)
    .filter((t) => t < CHEERS)
    .at(-1);
  return [
    at(begins, REST(1)),
    at(begins + SITS, LAP(1)),
    ...go,
    at(last + SWAPS, INSIDE(1)),
    at(last + SWAPS + 0.8, HOLD(1)),
    ...toast(LATE[who]),
    ...(out.length
      ? [at(out[0] - 1.5, HOLD(1)), ...come]
      : [at(BACK[0][0] - 1.6, HOLD(1)), at(BACK[0][0] - 0.8, INSIDE(1))]),
    at((out[0] ?? BACK[0][0]) + 1.9, LAP(1)),
    at(ends, LAP(1)),
    at(ends + SITS, REST(1)),
  ];
}
/** A phone: out of the pocket, read, shown and back. */
const phone = (out, shown) => [
  at(out, POCKET),
  at(out + 0.8, READ, -14),
  at(shown - 0.75, READ, -14),
  at(shown + 0.1, UP, 5),
];
/** The sign goes from side to side, so that it is seen. */
const waves = (from, to) => {
  const beats = 2 * Math.round((to - from) / 1.3);
  return Array.from({ length: beats }, (_, i) =>
    at(
      from + ((to - from) * (i + 1)) / beats,
      i % 2 ? UP : [20.5, -94, 5],
      i % 2 ? 5 : 13,
    ),
  );
};
const hides = (late = 0) => [
  at(HIDES + late - 0.75, UP, 5),
  at(HIDES + late + 0.1, POCKET),
  at(HIDES + late + 0.5, REST(1)),
];
export const SHOWS = {
  hero: { out: 10.3, up: SIGN + 0.1 },
  tea: { out: 6.6, up: SAME.tea + 0.1 },
  she: { out: 7.2, up: SAME.she + 0.1 },
};
const roll = (t) => at(t, rollAt(t));
/** The other hand helps from the side of the body. */
const helps = (t, s) => {
  const { x, h, z } = rollAt(t);
  return at(t, { x: x - s * 6, h: h + 8, z: z - 6 });
};
/** One hand keeps its side of the box, the other one goes on the lid. */
const boxed = (k, t) => {
  const [x, h] = k > 0 ? [HALF, STANDS.box] : [-2, 2 * STANDS.box];
  return at(t, { x: BOX.x + x * UNIT, h: h * UNIT, z: BOX.z });
};

/** The hand that helps turns the roll a little at a time. */
const pats = () =>
  [0.6, 1.2, 1.8, 2.4, 3, 3.6].map((d, i) => {
    const [t, to] = helps(ROLLS + d, 1);
    return at(t, { ...to, x: to.x + (i % 2 ? -3 : 3), h: to.h + 2 });
  });

const doing = {
  hero: (k) => [
    ...(k < 0
      ? [at(0, CARRY, 6), at(LAID - 1, CARRY, 6), roll(LAID)]
      : [
          ...phone(SHOWS.hero.out, SHOWS.hero.up),
          ...waves(SIGN + 0.3, SAME.tea + 0.6),
          ...waves(LAUGHS, HIDES - 0.8),
          ...hides(),
          at(LAID - 1, REST(1)),
          helps(LAID, -1),
        ]),
    k < 0 ? roll(PUSH) : helps(PUSH, -1),
    k < 0 ? roll(PUSH + PUSHES) : at(PUSH + PUSHES + 0.2, KNEE(-1)),
    at(33.2, REST(k)),
    ...sitting("hero", k),
    at(ROLLS - 1, REST(k)),
    k > 0 ? roll(ROLLS - 0.1) : helps(ROLLS - 0.1, 1),
    ...(k > 0 ? [roll(LIFTS)] : pats()),
    ...(k > 0
      ? [
          at(LIFTS + 1.15, BEARS, -6),
          at(LOOP - 1, BEARS, -6),
          at(LOOP - 0.4, REST(1)),
        ]
      : [
          helps(LIFTS, 1),
          at(LIFTS + 1.15, REST(-1)),
          at(LOOP - 1, REST(-1)),
          at(LOOP, CARRY, 6),
        ]),
  ],
  tea: (k) =>
    k < 0
      ? [
          at(0, CARRY),
          at(UNCAPS - 0.9, CARRY),
          at(UNCAPS, [-4, -55, 9]),
          at(UNCAPS + 0.2, [-4, -55, 9]),
          at(POURS + 0.1, [1, -66, 9], 102),
          at(POURS + 1.7, [1, -66, 9], 112),
          at(POURS + 2.6, CARRY),
          ...sitting("tea", k),
          at(LOOP, CARRY),
        ]
      : [
          ...phone(SHOWS.tea.out, SHOWS.tea.up),
          ...waves(LAUGHS, HIDES - 0.6),
          ...hides(0.2),
          at(UNCAPS - 0.9, REST(1)),
          at(UNCAPS, [-3, -69, 10]),
          at(UNCAPS + 0.15, [-3, -69, 10]),
          at(POURS, [13, -53, 8]),
          ...sitting("tea", k),
        ],
  she: (k) => [
    ...(k > 0
      ? [
          ...phone(SHOWS.she.out, 11.9).slice(0, 3),
          // Is it here? She shows it to the friend.
          at(12, [16.5, -62, 10], -4),
          at(14, [16.5, -62, 10], -4),
          at(14.8, READ, -14),
          ...phone(0, SHOWS.she.up).slice(2),
          ...waves(LAUGHS, HIDES - 0.7),
          ...hides(0.1),
        ]
      : [
          at(9, REST(-1)),
          // The hand over the eyes: who are they?
          at(9.9, [-8, -92, 8]),
          at(11.1, [-8, -92, 8]),
          at(12, REST(-1)),
        ]),
    ...sitting("she", k),
  ],
  he: (k) => [
    at(0, BEAR(k)),
    at(SAME.he - 0.6, BEAR(k)),
    at(SAME.he + 0.3, [k * HALF, -98, 5]),
    ...[0, 1, 2, 3].map((i) =>
      at(SAME.he + 0.85 + i * 0.55, [k * HALF, i % 2 ? -98 : -93, 5]),
    ),
    at(26.2, BEAR(k)),
    at(PUTS - 0.9, BEAR(k)),
    boxed(k, PUTS),
    boxed(k, PUTS + 0.1),
    at(PUTS + 1.15, REST(k)),
    ...sitting("he", k),
    at(TAKES - 1, REST(k)),
    boxed(k, TAKES - 0.05),
    boxed(k, TAKES + 0.1),
    at(TAKES + 1, BEAR(k)),
    at(LOOP, BEAR(k)),
  ],
};
/** A free hand swings with the steps. */
const STEP = 0.56;
function swings(who, k, keys) {
  const calm = (v) =>
    v === undefined || (v[0] === REST(k)[0] && v[1] === -44.5);
  return walks(who).flatMap(({ from, to, side }) => {
    if (to - from < 1.2) return [];
    const before = keys.filter(([t]) => t <= from + 0.01).at(-1)?.[1];
    const after = keys.find(([t]) => t >= to - 0.01)?.[1];
    const busy = keys.some(([t]) => t > from + 0.01 && t < to - 0.01);
    if (busy || !calm(before) || !calm(after)) return [];
    const count = Math.max(2, Math.round((to - from) / STEP));
    return Array.from({ length: count + 1 }, (_, i) => {
      const edge = i === 0 || i === count;
      const way = edge ? 0 : (i % 2 ? 1 : -1) * side * 5.5 * (k * side);
      return at(from + ((to - from) * i) / count, [
        k * 11.6 + way,
        -44.9 - Math.abs(way) * 0.12,
        3,
      ]);
    });
  });
}

const made = new Map();
/** [second, arm, tilt of what is in the hand] */
export function hands(who, k) {
  const key = who + k;
  if (made.has(key)) return made.get(key);
  const mine = doing[who](k).sort((a, b) => a[0] - b[0]);
  const keys = [];
  for (const one of [...mine, ...swings(who, k, mine)].sort(
    (a, b) => a[0] - b[0],
  )) {
    const [t, v, tilt] = one;
    const to = Array.isArray(v) ? v : onBody(who, t, v);
    if (keys.length && t - keys.at(-1)[0] < 0.03) keys.pop();
    keys.push([t, to, tilt]);
  }
  if (keys[0][0] > 0) keys.unshift([0, ...keys.at(-1).slice(1)]);
  if (keys.at(-1)[0] < LOOP) keys.push([LOOP, ...keys[0].slice(1)]);
  const all = poses(keys.map(([t, to]) => [t, reach(k, to)])).map(
    ([t, pose], i) => [t, pose, keys[i][2]],
  );
  made.set(key, all);
  return all;
}
export const arm = (who, k, t) =>
  between(hands(who, k), [k * 9.6, -71, 0], [12, 16.5], t);
/** Where a palm is over the sand. */
export const palm = (who, k, t) => onSand(who, t, arm(who, k, t).end);

// ————— Who has a cup in which hand, from when till when.
export function cups(who, k) {
  const spans = [];
  const gets = [...PASSES].filter(([, , b]) => b === who).map(([t]) => t);
  const gives = [...PASSES].filter(([, a]) => a === who).map(([t]) => t);
  const from = BACK.find(([, a]) => a === who)?.[0];
  const swap = (t) => t + SWAPS;
  if (who === "tea") {
    if (k < 0) return [];
    return [
      [UNCAPS + 0.08, gives[0]],
      [FILLED[0], gives[1]],
      [FILLED[1], gives[2]],
      [FILLED[2], CAPPED],
    ];
  }
  gets.forEach((t, i) => {
    if (k < 0) spans.push([t, swap(t)]);
    else spans.push([swap(t), gives[i] ?? from - 0.75]);
  });
  if (k < 0) spans.push([from - 0.75, from]);
  return spans;
}

// ————— Heads: where they look and how low.
export const looks = {
  hero: [
    [0, "left"],
    [9.9, "right"],
    [10.7, "left"],
    [11.3, "right"],
    [12.7, "left"],
    [14, "ahead"],
    [15.2, "right"],
    [SIGN - 0.3, "front"],
    [HIDES + 0.5, "right"],
    [LAID - 1.2, "left"],
    [37.7, "ahead"],
    [42.9, "left"],
    [44.6, "right"],
    [45.9, "ahead"],
    [46.7, "left"],
    [48.5, "right"],
    [49.7, "left"],
    [52, "ahead"],
    [CHEERS - 0.5, "right"],
    [CHEERS + 1.5, "ahead"],
    [61.4, "left"],
    [64.4, "right"],
    [66.6, "left"],
    [68.1, "ahead"],
    [70.5, "left"],
    [ROLLS - 1, "right"],
  ],
  tea: [
    [0, "left"],
    [7.2, "right"],
    [10.6, "left"],
    [11.5, "right"],
    [13.9, "left"],
    [16.2, "right"],
    [SAME.tea - 0.5, "front"],
    [HIDES - 0.3, "right"],
    [37, "ahead"],
    [42.8, "right"],
    [44, "left"],
    [45, "ahead"],
    [46.7, "right"],
    [48, "ahead"],
    [50.4, "right"],
    [51.7, "ahead"],
    [54, "left"],
    [55.1, "ahead"],
    [CHEERS - 0.3, "right"],
    [CHEERS + 1.7, "ahead"],
    [61, "right"],
    [63, "ahead"],
    [66.8, "right"],
    [67.9, "left"],
    [69.1, "ahead"],
    [71.7, "right"],
  ],
  she: [
    [0, "left"],
    [7.6, "right"],
    [9.3, "left"],
    [11.4, "right"],
    [14.6, "left"],
    [15.6, "right"],
    [17.9, "left"],
    [19.4, "right"],
    [20.5, "left"],
    [SAME.she - 0.5, "front"],
    [HIDES - 0.4, "left"],
    [38.5, "ahead"],
    [44.7, "left"],
    [46.3, "right"],
    [47.6, "left"],
    [50, "ahead"],
    [CHEERS - 0.2, "left"],
    [CHEERS + 1.8, "ahead"],
    [60.6, "right"],
    [65, "left"],
    [66.5, "ahead"],
    [70.9, "right"],
    [72.5, "left"],
    [74, "right"],
    [75.5, "left"],
    [LIFTS + 0.9, "right"],
  ],
  he: [
    [0, "left"],
    [7.9, "right"],
    [9.6, "left"],
    [10.5, "right"],
    [11.8, "left"],
    [16.4, "right"],
    [18.2, "left"],
    [SAME.he - 0.5, "front"],
    [HIDES - 0.5, "left"],
    [PUTS - 0.9, "right"],
    [39.1, "left"],
    [40, "ahead"],
    [46.5, "left"],
    [48.1, "ahead"],
    [CHEERS, "left"],
    [CHEERS + 2, "ahead"],
    [60.8, "left"],
    [64.9, "ahead"],
    [70.1, "right"],
    [TAKES + 1.9, "left"],
    [LIFTS + 0.7, "right"],
  ],
};
export const look = (who, t) =>
  looks[who].filter(([from]) => from <= t + 1e-6).at(-1)[1];
/** When the back is to the viewer, the arms are behind the body. */
export const turnsAway = (who) => [
  looks[who].find(([t, v]) => v === "ahead" && t > SIT[who] - 1)[0],
  RISE[who] + SITS - 0.15,
];
/** Down to a phone, to the mat, to the cup: [second, degrees]. */
export const bows = {
  hero: [
    [11.3, 0],
    [11.7, 17],
    [12.5, 17],
    [12.9, 0],
    [15.9, 0],
    [16.2, 17],
    [16.7, 17],
    [17, 0],
    [LAID - 0.6, 0],
    [LAID, 14],
    [PUSH + 0.5, 20],
    [33.2, 0],
    [ROLLS - 0.7, 0],
    [ROLLS, -12],
    [LIFTS, -12],
    [LIFTS + 1, 0],
  ],
  tea: [
    [7.3, 0],
    [7.7, 17],
    [9.3, 17],
    [9.7, 0],
    [11.6, 0],
    [11.9, 17],
    [12.6, 17],
    [13, 0],
    [19.2, 0],
    [19.5, 17],
    [20.2, 17],
    [20.5, 0],
    [POURS - 0.5, 0],
    [POURS, 13],
    [POURS + 1.7, 13],
    [POURS + 2.2, 0],
  ],
  she: [
    [7.8, 0],
    [8.1, 17],
    [8.9, 17],
    [9.2, 0],
    [11.6, 0],
    [11.9, 12],
    [14, 12],
    [14.4, 0],
    [19.5, 0],
    [19.8, 17],
    [20.3, 17],
    [20.6, 0],
  ],
  he: [
    [12, 0],
    [12.3, -14],
    [13.9, -14],
    [14.3, 0],
    [PUTS - 0.5, 0],
    [PUTS, -14],
    [PUTS + 0.3, -14],
    [PUTS + 1, 0],
    [TAKES - 0.6, 0],
    [TAKES, -14],
    [TAKES + 0.9, 0],
  ],
};
/** They laugh: the head goes a little to and fro. */
export const laughs = (who) => {
  const from = who === "hero" ? LAUGHS : SAME[who] + 0.3;
  const count = 2 * Math.round((HIDES - 1 - from) / 0.8);
  return Array.from({ length: count + 1 }, (_, i) => [
    from + ((HIDES - 1 - from) * i) / count,
    i === 0 || i === count ? 0 : i % 2 ? 6 : -5,
  ]);
};
/** The round mouth, and then they believe it. */
export const wonders = (who) => [SAME[who] - 0.5, SAME[who] + 0.3];
export const rejoices = (who) =>
  who === "hero" ? LAUGHS - 0.3 : SAME[who] + 0.3;
