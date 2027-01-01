/**
 * Beach volleyball, counted before art/volley-motion.mjs writes it down: how the
 * ball flies and how everybody meets it. Bodies are in units of a drawn person, the
 * feet are at 0, 0, the third number is how far forward. The flight is in the units
 * of the ground.
 */
import {
  PERSON,
  UNIT,
  above,
  near,
  smooth,
} from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/late-path.ts";
import { bend, between, keyed, poses, reach } from "./limbs.mjs";

const { LOOP, SIDE, MISS, RESTS, LANDS, LIES, SPIKE, DIVES, RISES, UP } = path;
const { CALLS, COMES, FIVE, TAKES, SERVE, TURNS, JOY, CALMS } = path;
const { GOES, BACK, SHOD, LEAVES, GONE, PICKS, CRAB } = path;
const { touches, place } = path;
export const METRE = PERSON / 1.65;
const G = 9.8 * METRE;
/** A little bigger than in life, or it is lost on a phone. */
export const BALL = 9.4;
const R = BALL / UNIT;

// ————— The body: how low, how far it leans, how high it jumps, where the feet are.
const FLOOR = -2.6;
const apart = (w) => [
  [-w, FLOOR],
  [w, FLOOR],
];
/** [second, sink, lean, left foot, right foot] */
const row = (t, sink, lean, feet) => [t, sink, lean, ...feet.flat()];
const EASY = apart(4.2);
const READY = [7, 8, apart(9)];
const LOW = [11, 20, apart(11)];
const TALL = [1, 2, apart(7)];

/** Jumps: when the feet leave the sand and how high, in metres. */
const hop = (t, high) => ({ t, high, long: 2 * Math.sqrt((2 * high) / 9.8) });
const cheers = (from, count, every, high) =>
  Array.from({ length: count }, (_, i) => hop(from + i * every, high));
export const jumps = {
  girl: [hop(TURNS.girl - 0.05, 0.06)],
  mate: [hop(SPIKE - 0.3, 0.46), hop(TURNS.mate - 0.12, 0.07)],
  lone: [hop(TURNS.lone - 0.12, 0.07), ...cheers(JOY + 0.2, 4, 0.86, 0.25)],
  hero: [
    hop(SPIKE - 0.34, 0.58),
    hop(TURNS.hero - 0.12, 0.07),
    ...cheers(JOY, 4, 0.9, 0.3),
  ],
};
export function up(who, t) {
  for (const { t: from, high, long } of jumps[who]) {
    const k = (t - from) / long;
    if (k > 0 && k < 1) return (4 * k * (1 - k) * high * METRE) / UNIT;
  }
  return 0;
}

const stances = new Map();
/** What the legs and the back do, moment by moment. */
export function stance(who) {
  if (stances.has(who)) return stances.get(who);
  const s = SIDE[who];
  const keys = [];
  const add = (t, [sink, lean, feet]) => {
    while (keys.length && keys.at(-1)[0] >= t - 0.05) keys.pop();
    keys.push(row(t, sink, lean * s, feet));
  };
  const calm = [0, 0, EASY];
  const plays = (from, to, mine) => {
    add(from, calm);
    add(from + 0.5, READY);
    for (const { t, how } of mine) {
      if (how === "bump") {
        add(t - 0.5, READY);
        add(t - 0.16, LOW);
        add(t, [9, 16, apart(11)]);
        add(t + 0.24, [3, 8, apart(9)]);
        add(t + 0.7, READY);
      } else if (how === "set") {
        add(t - 0.5, READY);
        add(t - 0.16, [6, 0, apart(8)]);
        add(t + 0.1, [0, 0, apart(7)]);
        add(t + 0.4, TALL);
        add(t + 0.9, READY);
      } else if (how === "serve") {
        add(t - 0.9, calm);
        add(t - 0.3, [5, 10, apart(9)]);
        add(t + 0.1, [1, 6, apart(8)]);
        add(t + 0.7, READY);
      }
    }
    add(to, READY);
    add(to + 0.6, calm);
  };
  const jump = ({ t, long, high }, deep, lean) => {
    const bent = high > 0.2 ? 13 : 6;
    const air = [
      [-6, FLOOR - bent],
      [5, FLOOR - bent * 0.6],
    ];
    add(t - 0.24, [deep, lean * 1.6, apart(7)]);
    add(t, [0, lean, apart(5)]);
    add(t + long * 0.45, [0, -lean * 0.4, air]);
    add(t + long, [1, lean, apart(7)]);
    if (high > 0.1) add(t + long + 0.16, [deep * 0.7, lean, apart(8)]);
  };
  const [firsts, seconds] = path.rallies.map((one) =>
    one.filter((touch) => touch.who === who),
  );
  add(0, calm);
  if (who !== "hero") {
    plays(firsts[0].t - 1.3 > 0.05 ? firsts[0].t - 1.3 : 0.06, MISS.t, firsts);
  }
  if (who === "lone") {
    // Too far: he stretches after the ball, and then there it lies.
    add(MISS.t - 0.5, LOW);
    add(MISS.t + 0.1, [13, 32, apart(12)]);
    add(MISS.t + 0.9, calm);
    add(TAKES - 1.05, calm);
    add(TAKES - 0.1, [22, 58, apart(9)]);
    add(TAKES + 0.12, [22, 58, apart(9)]);
    add(TAKES + 0.95, calm);
  }
  plays(
    SERVE - 0.9,
    SPIKE - 0.9,
    seconds.filter(({ how }) => how !== "spike"),
  );
  if (who === "hero" || who === "mate") {
    const [first] = jumps[who];
    add(SPIKE - 0.95, READY);
    jump(first, 12, who === "hero" ? 7 : 0);
    add(first.t + first.long + 0.5, READY);
    add(first.t + first.long + 1.2, calm);
  }
  if (who === "girl") {
    add(SPIKE - 0.8, READY);
    add(DIVES - 0.06, [12, 8, apart(11)]);
    // From here on dives() turns the whole body.
    add(LANDS.t, [
      0,
      0,
      [
        [-7, -4],
        [6, -5],
      ],
    ]);
    add(RISES, [
      0,
      0,
      [
        [-6, -6],
        [6, -3],
      ],
    ]);
    add(RISES + 0.75, [
      12,
      10,
      [
        [-12, -10],
        [8, -6],
      ],
    ]);
    add(UP, calm);
  }
  for (const one of jumps[who]) {
    if (one.t < CRAB.comes) continue;
    const big = one.high > 0.1;
    if (one.t <= TURNS[who] || one.t <= JOY + 0.21) add(one.t - 0.42, calm);
    jump(one, big ? 9 : 2, 0);
  }
  add(keys.at(-1)[0] + 0.6, calm);
  if (who === "girl") {
    add(PICKS - 1.1, calm);
    add(PICKS - 0.1, [22, -58, apart(9)]);
    add(PICKS + 0.12, [22, -58, apart(9)]);
    add(PICKS + 1.05, calm);
  }
  keys.sort(([a], [b]) => a - b);
  keys.push([LOOP, ...keys[0].slice(1)]);
  stances.set(who, keys);
  return keys;
}
const body = (who, t) => {
  const [sink, lean] = keyed(stance(who), t);
  return { sink, lean };
};
export const SHINS = [18, 20.4];
/** The legs of a stance: the knee goes where the player looks. */
export const legs = (who, k) =>
  poses(
    stance(who).map(([t, sink, , ...feet]) => {
      const [x, y] = k < 0 ? feet.slice(0, 2) : feet.slice(2);
      const pole = [SIDE[who] * 0.9 + k * 0.15, -0.3, 0.5];
      const hip = [k * 4.2, -41 + sink, 0];
      return [t, { ...bend(hip, [x, y, 0], pole, SHINS), sink }];
    }),
  );

/** She throws herself to the left: the body turns at the hips and comes down. */
const LAID = [-80, 31];
export const dives = [
  [0, 0, 0],
  [DIVES - 0.1, 0, 0],
  [LANDS.t + 0.05, ...LAID],
  [RISES, ...LAID],
  [RISES + 0.75, -42, 17],
  [UP, 0, 0],
  [LOOP, 0, 0],
];

const rad = Math.PI / 180;
const turn = ([x, y, f = 0], [cx, cy], angle) => {
  const [c, s] = [Math.cos(angle * rad), Math.sin(angle * rad)];
  const [dx, dy] = [x - cx, y - cy];
  return [cx + dx * c - dy * s, cy + dx * s + dy * c, f];
};
const HIPS = [0, -41];
/** From a point of the upper body to a point of the whole figure, and back. */
const outOf = (who, t, p) => {
  const { sink, lean } = body(who, t);
  const [x, y, f] = turn(p, HIPS, lean);
  return [x, y + sink - up(who, t), f];
};
const into = (who, t, [x, y, f]) => {
  const { sink, lean } = body(who, t);
  return turn([x, y - sink + up(who, t), f], HIPS, -lean);
};
/** Players look along the net, so forward is towards the viewer. */
const onGround = (who, t, p) => {
  const [x, y, f] = outOf(who, t, p);
  const at = place(who, t);
  return { x: at.x + x * UNIT, h: -y * UNIT, z: at.z - f * UNIT };
};
const onFigure = (who, t, { x, h, z }) => {
  const at = place(who, t);
  return into(who, t, [(x - at.x) / UNIT, -h / UNIT, (at.z - z) / UNIT]);
};

// ————— Hands. k is the hand, s is where the player looks.
const REST = (k) => [k * 12.5, -44.5, 3];
const SET_TO = (s, k) => [s * 13 + k * 4, -55, 10];
const HOLD = (s, k) => [s * 13 + k * (R - 0.6), -56, 9];
const HELD = (s) => [s * 13, -57.4, 9];
/** Where the ball is when the hands meet it. */
const MEETS = {
  serve: (s) => [s * 17, -57, 7],
  bump: (s) => [s * 15, -56.5 - R, 6],
  set: (s) => [s * 4, -97 - R, 7],
  spike: (s) => [s * 17, -98 - R * 0.55, 3],
};
const moved = {
  serve: (t, s) => ({
    [s]: [
      [t - 1, HOLD(s, s)],
      [t - 0.32, [s * 3, -45, 2]],
      [t, [s * 15, -51, 6]],
      [t + 0.22, [s * 25, -76, 6]],
      [t + 0.8, SET_TO(s, s)],
    ],
    [-s]: [
      [t - 1, HOLD(s, -s)],
      [t - 0.3, [s * 8, -51, 8]],
      [t - 0.02, [s * 8, -51, 8]],
      [t + 0.3, [-s * 13, -50, 6]],
      [t + 0.8, SET_TO(s, -s)],
    ],
  }),
  bump: (t, s) =>
    both((k) => [
      [t - 0.5, SET_TO(s, k)],
      [t - 0.18, [s * 11 + k, -52.5, 6]],
      [t, [s * 12 + k, -55, 6]],
      [t + 0.2, [s * 13 + k, -61, 7]],
      [t + 0.75, SET_TO(s, k)],
    ]),
  set: (t, s) =>
    both((k) => [
      [t - 0.65, SET_TO(s, k)],
      [t - 0.2, [s * 3 + k * 6, -91, 9]],
      [t, [s * 3 + k * 5.4, -96, 7]],
      [t + 0.22, [s * 4 + k * 6, -98, 6]],
      [t + 0.85, SET_TO(s, k)],
    ]),
  spike: (t, s) => ({
    [s]: [
      [t - 1, SET_TO(s, s)],
      [t - 0.42, [s * 14, -50, -4]],
      [t - 0.14, [s * 4, -93, -9]],
      [t, [s * 14, -98, 2]],
      [t + 0.22, [s * 22, -58, 8]],
      [t + 0.8, REST(s)],
    ],
    [-s]: [
      [t - 1, SET_TO(s, -s)],
      [t - 0.42, [-s * 14, -50, -2]],
      [t - 0.14, [-s * 5, -96, 6]],
      [t + 0.06, [-s * 15, -60, 8]],
      [t + 0.8, REST(-s)],
    ],
  }),
};
function both(keys) {
  return { [-1]: keys(-1), 1: keys(1) };
}
const IN_HEAD = (k) => [k * 9.5, -93, 5];
const claps = (k, from, to, every = 0.3) => {
  const count = 2 * Math.round((to - from) / every / 2);
  return Array.from({ length: count + 1 }, (_, i) => [
    from + ((to - from) * i) / count,
    i % 2 ? [k * 2.6, -60, 12] : [k * 10, -58, 12],
  ]);
};
const waves = (k, from, to) => {
  const beats = 2 * Math.round((to - from) / 0.5 / 2);
  return Array.from({ length: beats + 1 }, (_, i) => [
    from + ((to - from) * i) / beats,
    [k * (i % 2 ? 13 : 23), i % 2 ? -92 : -88, 5],
  ]);
};
const cheering = (who, k) =>
  jumps[who]
    .filter(({ t }) => t >= JOY)
    .flatMap(({ t, long }) => [
      [t + 0.06, [k * 15, -96, 4]],
      [t + long + 0.04, [k * 17, -93, 5]],
    ]);
/** What the hands do besides the game. */
function extras(who, k) {
  const rest = (t) => [t, REST(k)];
  const turned = TURNS[who];
  if (who === "girl") {
    const ahead = [-4 + k * 4, -97, 3];
    const props = [-19 + k * 3, -80, 4];
    return [
      rest(MISS.t + 1.2),
      rest(SERVE - 1),
      [SERVE - 0.2, SET_TO(1, k)],
      [DIVES - 0.1, SET_TO(-1, k)],
      [LANDS.t - 0.02, ahead],
      [LANDS.t + 0.35, ahead],
      [LANDS.t + 1, props],
      [RISES + 0.4, props],
      rest(UP),
      rest(turned),
      [turned + 0.8, [k * 8.6, -84, 8]],
      [JOY + 0.2, [k * 8.6, -84, 8]],
      ...claps(k, JOY + 1, CALMS - 0.2),
      rest(CALMS + 0.5),
      rest(PICKS - 1.2),
      [PICKS, "ball"],
      [PICKS + 0.14, "ball"],
      [PICKS + 1, HOLD(SIDE[who], k)],
      [LOOP, HOLD(SIDE[who], k)],
    ];
  }
  if (who === "mate") {
    return [
      rest(0.2),
      [0.9, SET_TO(1, k)],
      rest(MISS.t + 1.2),
      rest(SERVE - 0.9),
      [SERVE - 0.1, SET_TO(1, k)],
      [SPIKE - 0.75, SET_TO(1, k)],
      [SPIKE - 0.12, [4 + k * 5, -97, 5]],
      [SPIKE + 0.14, [6 + k * 5, -97, 5]],
      rest(SPIKE + 0.9),
      // Out! It was out, over there.
      ...(k < 0
        ? [
            rest(LANDS.t + 1),
            [LANDS.t + 1.5, [-35, -70, 6]],
            [LANDS.t + 1.9, [-34, -77, 6]],
            [LANDS.t + 2.3, [-35, -69, 6]],
            [LANDS.t + 2.7, [-34, -77, 6]],
            [LANDS.t + 3.1, [-35, -70, 6]],
          ]
        : [rest(LANDS.t + 1.5)]),
      rest(turned + 0.25),
      rest(CRAB.flips + 0.3),
      [CRAB.flips + 1.2, IN_HEAD(k)],
      [JOY + 1.5, IN_HEAD(k)],
      ...claps(k, JOY + 2.3, CALMS + 0.3),
      rest(CALMS + 1),
    ];
  }
  if (who === "lone") {
    const out = k < 0 ? [] : waves(1, CALLS + 0.5, COMES + 0.6);
    return [
      [MISS.t - 0.5, SET_TO(-1, k)],
      [MISS.t + 0.04, [-13 + k * 4, -52, 6]],
      // One against two: what can he do?
      [MISS.t + 0.75, [k * 22, -57, 8]],
      [MISS.t + 1, [k * 22, -57, 8]],
      ...(k < 0 ? [rest(CALLS + 0.7)] : out),
      rest(COMES + 1.3),
      ...(k > 0
        ? [
            rest(FIVE - 1.05),
            [FIVE - 0.35, [18, -80, 4]],
            [FIVE, "five"],
            [FIVE + 0.16, "five"],
          ]
        : []),
      rest(FIVE + 1),
      rest(TAKES - 0.85),
      [TAKES, "ball"],
      [TAKES + 0.14, "ball"],
      [TAKES + 0.95, HOLD(-1, k)],
      // In! Right at the line!
      rest(LANDS.t + 0.2),
      ...(k < 0
        ? [
            [LANDS.t + 1, [-35, -66, 6]],
            [LANDS.t + 1.35, [-33, -58, 6]],
            [LANDS.t + 1.7, [-35, -66, 6]],
            [LANDS.t + 2.05, [-33, -58, 6]],
            [LANDS.t + 2.4, [-35, -66, 6]],
            [LANDS.t + 3.2, [-35, -66, 6]],
          ]
        : [rest(LANDS.t + 2)]),
      rest(turned + 0.3),
      [JOY - 0.7, [k * 15, -52, 9]],
      ...cheering(who, k),
      rest(CALMS + 0.7),
      ...(k > 0 ? [rest(BACK + 0.3), ...waves(1, BACK + 1, LEAVES + 0.4)] : []),
      rest(LEAVES + 1.2),
    ];
  }
  return [
    rest(0),
    ...(k < 0
      ? [
          rest(CALLS + 0.6),
          ...waves(-1, CALLS + 1.35, COMES + 0.4),
          rest(COMES + 1.2),
          rest(FIVE - 1.05),
          [FIVE - 0.35, [-18, -80, 4]],
          [FIVE, "five"],
          [FIVE + 0.16, "five"],
        ]
      : []),
    rest(FIVE + 1),
    rest(SERVE - 0.3),
    [SERVE + 0.3, SET_TO(-1, k)],
    rest(LANDS.t + 0.6),
    // In or out?
    [LANDS.t + 1.3, [k * 20, -58, 9]],
    [LANDS.t + 2.5, [k * 20, -58, 9]],
    rest(turned + 0.2),
    [JOY - 0.85, [k * 15, -52, 9]],
    ...cheering(who, k),
    rest(CALMS + 0.45),
    ...(k < 0 ? [rest(SHOD - 0.9), ...waves(-1, SHOD, LEAVES - 0.3)] : []),
    rest(LEAVES + 0.5),
  ];
}
/** They meet in the middle, over the heads. */
const five = (who) => {
  const [a, b] = ["lone", "hero"].map((one) => place(one, FIVE));
  return onFigure(who, FIVE, {
    x: (a.x + b.x) / 2 + (who === "hero" ? 1 : -1) * 2,
    h: 88 * UNIT,
    z: place(who, FIVE).z - 4,
  });
};
/** Both hands take the ball from its sides. */
const grips = (who, t, k) => {
  const at = onFigure(who, t, { ...lying(t), h: BALL });
  return [at[0] + k * (R - 0.6), at[1] + 1.4, at[2]];
};

const played = new Map();
export function hands(who, k) {
  const key = who + k;
  if (played.has(key)) return played.get(key);
  const s = SIDE[who];
  const keys = [];
  const add = ([t, v]) => {
    while (keys.length && keys.at(-1)[0] >= t - 0.04) keys.pop();
    const at = v === "five" ? five(who) : v === "ball" ? grips(who, t, k) : v;
    keys.push([t, at]);
  };
  const game = touches
    .filter((one) => one.who === who)
    .map(({ t, how }) => moved[how](t, s)[k]);
  // What is earlier goes first; a later movement begins from wherever the hand is.
  const mine = extras(who, k);
  const groups = [...game];
  let open = [];
  mine.forEach((one, i) => {
    open.push(one);
    const next = mine[i + 1];
    const parted =
      !next || game.some((g) => g[0][0] > one[0] && g[0][0] < next[0]);
    if (!parted) return;
    groups.push(open);
    open = [];
  });
  groups.sort((a, b) => a[0][0] - b[0][0]).forEach((g) => g.forEach(add));
  // A browser throws away a moment before the beginning of the loop.
  if (keys[0][0] < 0) keys[0][0] = 0;
  if (keys[0][0] > 0) keys.unshift([0, keys.at(-1)[1]]);
  if (keys.at(-1)[0] < LOOP - 0.04) keys.push([LOOP, keys[0][1]]);
  else keys.at(-1)[0] = LOOP;
  const made = poses(keys.map(([t, at]) => [t, reach(k, at)]));
  played.set(key, made);
  return made;
}
export const arm = (who, k, t) =>
  between(hands(who, k), [k * 9.6, -71, 0], [12, 16.5], t);
/** Where a palm is over the sand. */
export const palm = (who, k, t) => onGround(who, t, arm(who, k, t).end);
const held = (who, t) => {
  const [l, r] = [-1, 1].map((k) => arm(who, k, t).end);
  const s = SIDE[who];
  const serve = touches.find((one) => one.who === who && one.how === "serve");
  // For the serve one hand leaves it, the other one still carries.
  const k = smooth(serve.t - 0.95, serve.t - 0.5, t) * (t < serve.t + 0.1);
  const two = [0, 1, 2].map((i) => (l[i] + r[i]) / 2);
  const one = s > 0 ? l : r;
  const on = HELD(s);
  const mid = [0, 1, 2].map((i) => (HOLD(s, 1)[i] + HOLD(s, -1)[i]) / 2);
  const from = [s * 8, -51, 8];
  const to = MEETS.serve(s);
  const a = two.map((v, i) => v + on[i] - mid[i]);
  const b = one.map((v, i) => v + to[i] - from[i]);
  return onGround(
    who,
    t,
    a.map((v, i) => v + (b[i] - v) * k),
  );
};

// ————— The ball.
const meets = ({ t, who, how }) => {
  const own = onGround(who, t, MEETS[how](SIDE[who]));
  return how === "serve" ? held(who, t) : own;
};
/** Through the air from one point to another: a parabola, the ball is heavy. */
const thrown = (from, to, a, b) => (t) => {
  const s = (t - from) / (to - from);
  const time = to - from;
  return {
    x: a.x + (b.x - a.x) * s,
    z: a.z + (b.z - a.z) * s,
    h: a.h + (b.h - a.h) * s + (G * time * time * s * (1 - s)) / 2,
  };
};
/** Sand takes the speed: a small hop, and it rolls a little and lies. */
const fallen = (drop, rest, until) => {
  const time = 0.34;
  const hops = thrown(
    drop.t,
    drop.t + time,
    { ...drop, h: BALL },
    {
      x: drop.x + (rest.x - drop.x) * 0.55,
      z: drop.z + (rest.z - drop.z) * 0.55,
      h: BALL,
    },
  );
  const mid = hops(drop.t + time);
  return [
    { from: drop.t, to: drop.t + time, flies: true, at: hops },
    {
      from: drop.t + time,
      to: until,
      at: (t) => {
        const k = 1 - (1 - smoothed((t - drop.t - time) / 0.9)) ** 2;
        return {
          x: mid.x + (rest.x - mid.x) * k,
          z: mid.z + (rest.z - mid.z) * k,
          h: BALL,
        };
      },
    },
  ];
};
const smoothed = (v) => Math.min(1, Math.max(0, v));
function lying(t) {
  return t < SERVE ? RESTS : LIES;
}
const flown = (one, drop) =>
  one.flatMap((a, i) => {
    const b = one[i + 1];
    const end = b ? meets(b) : { ...drop, h: BALL };
    const to = b?.t ?? drop.t;
    return [
      { from: a.t, to, flies: true, by: a, at: thrown(a.t, to, meets(a), end) },
    ];
  });
export const pieces = () => {
  const [first, second] = path.rallies;
  return [
    { from: 0, to: first[0].t, held: "girl", at: (t) => held("girl", t) },
    ...flown(first, MISS),
    ...fallen(MISS, RESTS, TAKES),
    { from: TAKES, to: SERVE, held: "lone", at: (t) => held("lone", t) },
    ...flown(second, LANDS),
    ...fallen(LANDS, LIES, PICKS),
    { from: PICKS, to: LOOP, held: "girl", at: (t) => held("girl", t) },
  ];
};
let all;
export function ball(t) {
  all ??= pieces();
  const piece = all.find(({ to }) => t < to) ?? all.at(-1);
  const p = piece.at(Math.min(t, piece.to));
  const spot = above(p, p.h);
  return { ...p, piece, spot, size: (BALL * near(p.z)) / 6 };
}
/** Behind the net or on this side of it. */
export const beyond = (t) => ball(t).x < path.NET.x;

/** The head follows the ball: up when it is high, down when it lies. */
export function nods(who, t) {
  const p = place(who, t);
  const b = ball(t);
  const eye = -up(who, t) - 87;
  const [dx, dy] = [(b.x - p.x) / UNIT, -b.h / UNIT - eye];
  const far = Math.max(30, Math.hypot(dx, (b.z - p.z) / UNIT));
  const angle = (Math.atan2(dy, far) / rad) * 0.62;
  return Math.max(-30, Math.min(20, angle));
}

/** Where a head is turned: a list of [second, look]. */
export const looks = {
  girl: [
    [0, "right"],
    [DIVES - 0.25, "left"],
    [TURNS.girl, "front"],
    [CALMS + 0.3, "left"],
    [PICKS + 1, "right"],
  ],
  mate: [
    [0, "right"],
    [LANDS.t - 0.3, "left"],
    [TURNS.mate, "front"],
    [CALMS + 1, "right"],
  ],
  lone: [
    [0, "left"],
    [CALLS, "right"],
    [FIVE + 0.55, "left"],
    [TURNS.lone, "front"],
    [CALMS + 0.3, "right"],
    [GONE, "left"],
  ],
  hero: [
    [0, "left"],
    [TURNS.hero, "front"],
    [GOES - 0.1, "ahead"],
    [BACK, "left"],
    [LEAVES - 0.1, "right"],
    [GONE + 0.2, "left"],
  ],
};
