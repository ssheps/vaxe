/**
 * A game with a feather shuttlecock (đá cầu), counted before art/motion.mjs
 * writes it down: who touches it and when, how it flies, how everybody kicks.
 * Bodies are in units of a drawn person, the feet are at 0, 0, the third number
 * is how far forward. The flight is in the units of the ground.
 */
import {
  PERSON,
  UNIT,
  above,
  onPicture,
  smooth,
} from "../features/city/da-nang/camera.ts";
import {
  CATCH,
  FALLS,
  LEAVE,
  LOOP,
  SERVES,
  STRAY,
  TAKES,
  place,
} from "../features/city/da-nang/late-path.ts";
import { bend, between, poses, reach } from "./limbs.mjs";

export const METRE = PERSON / 1.65;
const G = 9.8;
/** It falls no faster than that, metres a second: an estimate, see the document. */
const FALL = 8;

/** The leg that kicks: the one that is nearer to the others. */
export const KICKS = { west: 1, east: -1, far: -1, guest: -1 };

// ————— Who touches it, and when.
const TOSS = 0.78;
const SELF = 1.04;
const PASS = 1.22;
const ACROSS = 1.32; // from the west one to the east one
const lasts = (a, b) =>
  a === b ? SELF : [a, b].every((w) => /west|east/.test(w)) ? ACROSS : PASS;
/** One tosses it up with a hand and kicks, the last one catches it. */
function rally(from, order, end = "catch") {
  let t = from + TOSS;
  const touches = [{ t: from, who: order[0], how: "toss" }];
  order.forEach((who, i) => {
    if (i) t += lasts(order[i - 1], who);
    const last = i === order.length - 1;
    touches.push({ t, who, how: last ? end : "kick" });
  });
  return touches;
}
const [L, R, F, N] = ["west", "east", "far", "guest"];
const FIRST = [F, L, R, F, F, L, R];
const long = (order) =>
  TOSS + order.slice(1).reduce((s, w, i) => s + lasts(order[i], w), 0);
/** The last kick of the first game goes too far. */
const AWAY = STRAY - 1.42;
const second = rally(LEAVE + 5.4, [F, L, R, R, F, L, F]);
const after = (game, pause) => game.at(-1).t + pause;
const third = rally(after(second, 6.4), [F, R, L, L, F, R, F]);
const fourth = rally(after(third, 7), [F, L, R, F, F, L, F]);
export const touches = [
  ...rally(AWAY - long(FIRST), FIRST, "kick"),
  { t: STRAY, who: N, how: "kick" },
  { t: FALLS, how: "falls" },
  { t: TAKES, who: N, how: "takes" },
  ...rally(SERVES, [N, L, F, F, R, N, R, L, N, N, L, F]),
  ...second,
  ...third,
  ...fourth,
];
const games = [...touches, { ...touches[0], t: touches[0].t + LOOP }];

// ————— Bodies.
export const kicksOf = (who) =>
  touches.filter((one) => one.who === who && one.how === "kick");
/** 0 on both feet, 1 on one foot, with the other one at the shuttlecock. */
const UP = [-0.42, -0.1, 0.14, 0.5];
const up = (T, t) =>
  smooth(T + UP[0], T + UP[1], t) * (1 - smooth(T + UP[2], T + UP[3], t));
const lifted = (who, t) =>
  kicksOf(who).reduce((most, { t: T }) => Math.max(most, up(T, t)), 0);
/** The body goes over the foot that stands. */
const LEAN = 4;
export const leanings = (who) =>
  kicksOf(who).flatMap(({ t }) =>
    UP.map((d, i) => [t + d, i % 3 ? -KICKS[who] * LEAN : 0]),
  );
export const leans = (who, t) => -KICKS[who] * LEAN * lifted(who, t);

/** She sits down a little and bends aside to the bench. */
const picks = (t) =>
  smooth(TAKES - 1.5, TAKES - 0.05, t) *
  (1 - smooth(TAKES + 0.15, TAKES + 1.7, t));
export const sunk = (who, t) => (who === N ? 14 * picks(t) : 0);
export const bends = (who, t) => (who === N ? 24 * picks(t) : 0);

const rad = Math.PI / 180;
const turn = ([x, y, f], [cx, cy], angle) => {
  const [c, s] = [Math.cos(angle * rad), Math.sin(angle * rad)];
  const [dx, dy] = [x - cx, y - cy];
  return [cx + dx * c - dy * s, cy + dx * s + dy * c, f];
};
const HIPS = [0, -41];
const foot = (who) => [-KICKS[who] * 4.2, 0];
/** From a point of the upper body to a point of the whole figure, and back. */
const outOf = (who, t, p) => {
  const [x, y, f] = turn(p, HIPS, bends(who, t));
  return turn([x, y + sunk(who, t), f], foot(who), leans(who, t));
};
const into = (who, t, p) => {
  const [x, y, f] = turn(p, foot(who), -leans(who, t));
  return turn([x, y - sunk(who, t), f], HIPS, -bends(who, t));
};
/** Only the far one has the face to the viewer. */
const ahead = (who) => (who === F ? -1 : 1);
const onGround = (who, t, [x, y, f]) => {
  const p = place(who, t);
  return {
    x: p.x + x * UNIT,
    h: -y * UNIT,
    z: p.z + ahead(who) * f * UNIT,
  };
};
const onFigure = (who, t, { x, h, z }) => {
  const p = place(who, t);
  return [(x - p.x) / UNIT, -h / UNIT, (ahead(who) * (z - p.z)) / UNIT];
};

// The inner side of the foot goes up in front of the other knee.
const [THIGH, SHIN] = [18, 20.4];
const STAND = (s) => [s * 4.2, -2.6, 0];
const HIP = (s) => [s * 4.2, -41, 0];
const LEG = [THIGH, SHIN];
const steps = new Map();
/** The poses of the leg that kicks. */
export function legPoses(who) {
  if (steps.has(who)) return steps.get(who);
  const s = KICKS[who];
  const at = (point) => bend(HIP(s), point, [s, -0.3, 0.55], LEG);
  const keys = kicksOf(who).flatMap(({ t: T }) => [
    [T - 0.45, at(STAND(s))],
    [T - 0.15, at([s * 5, -10, 7])],
    [T + 0.1, at([s * 5, -30, 11])],
    [T + 0.52, at(STAND(s))],
  ]);
  steps.set(who, poses(keys));
  return keys;
}
export const leg = (who, t) => between(legPoses(who), HIP(KICKS[who]), LEG, t);
/** Where the shuttlecock lies on the foot. */
const onFoot = (who, t) => {
  const { end } = leg(who, t);
  return onGround(
    who,
    t,
    turn([end[0], end[1] - 4.6, end[2]], foot(who), leans(who, t)),
  );
};

// ————— Hands.
const REST = (s) => [s * 12.5, -44.5, 3];
const OUT = (s) => [s * 24, -57, 5];
/** The hand that catches and holds. */
const HOLDS = 1;
const HOLD = [14, -50, 9];
const LOW = [14, -43, 9];
const HIGH = [16, -62, 10];
const CUP = [15, -55, 9];
/** It lies in the palm. */
const PALM = -3.4;

/** On the bench: where it falls, where the cat pushes it and where it is taken. */
const SEAT = 29 + 3.4;
export const PATS = [FALLS + 1.15, FALLS + 2.05];
const lies = (t) => ({
  x: -77 - 4.5 * PATS.reduce((s, T) => s + smooth(T, T + 0.3, t), 0),
  h: SEAT,
  z: 990,
});

const waves = (side, from, to) => {
  const beats = Math.round((to - from - 2) / 0.44);
  return [
    [from, ...REST(side)],
    ...Array.from({ length: beats + 1 }, (_, i) => [
      from + 1 + ((to - from - 2) * i) / beats,
      side * (i % 2 ? 12 : 21),
      i % 2 ? -91 : -87,
      5,
    ]),
    [to, ...REST(side)],
  ];
};
/** What the hands do besides the game. */
const extras = {
  far: {
    "-1": [
      ...waves(-1, FALLS + 0.9, TAKES + 0.9),
      ...waves(-1, CATCH + 1.1, LEAVE + 1.6),
    ],
  },
  west: { "-1": waves(-1, CATCH + 1.5, LEAVE + 1.4) },
  east: Object.fromEntries(
    [-1, 1].map((s) => [
      s,
      [
        [AWAY + 0.75, ...REST(s)],
        [AWAY + 1.5, s * 23, -68, 7],
        [STRAY + 0.9, s * 23, -68, 7],
        [STRAY + 1.8, ...REST(s)],
      ],
    ]),
  ),
  guest: { 1: waves(1, CATCH + 0.6, LEAVE + 2.4) },
};
const played = new Map();
function hands(who, side) {
  const key = who + side;
  if (played.has(key)) return played.get(key);
  const mine = touches.filter((one) => one.who === who);
  const keys = [];
  // A later movement begins from wherever the hand is.
  const add = (t, v) => {
    while (keys.length && keys.at(-1)[0] >= t - 0.04) keys.pop();
    keys.push([t, ...v]);
  };
  mine.forEach(({ t, how }, i) => {
    const next = mine[i + 1];
    const soon = next && next.t - t < 1.15;
    const holds = side === HOLDS;
    if (how === "kick") {
      if (!(mine[i - 1] && t - mine[i - 1].t < 1.15)) add(t - 0.45, REST(side));
      add(t - 0.05, OUT(side));
      add(t + 0.16, OUT(side));
      if (!soon) add(t + 0.75, REST(side));
    } else if (how === "toss") {
      if (holds) {
        add(t - 0.75, HOLD);
        add(t - 0.3, LOW);
        add(t + 0.12, HIGH);
      } else add(t + 0.2, REST(side));
    } else if (how === "catch") {
      if (holds) {
        add(t - 0.6, REST(side));
        add(t - 0.08, CUP);
        add(t + 0.02, CUP);
        add(t + 0.3, [14, -47, 9]);
        add(t + 0.9, HOLD);
      }
    } else if (how === "takes" && holds) {
      const at = [...onFigure(who, t, lies(t))];
      at[1] -= PALM - 1;
      const target = into(who, t, at);
      add(t - 1.5, REST(side));
      add(t - 0.05, target);
      add(t + 0.15, target);
      add(t + 1.6, HOLD);
    }
  });
  // The one who holds it when the loop ends holds it when the loop begins.
  const first = mine[0];
  if (side === HOLDS && first?.how === "toss") keys.unshift([0, ...HOLD]);
  const all = [...keys, ...(extras[who]?.[side] ?? [])]
    .sort(([a], [b]) => a - b)
    .filter(([t], i, sorted) => !i || t - sorted[i - 1][0] > 0.03);
  if (!all.length) all.push([0, ...REST(side)]);
  played.set(key, poses(all.map(([t, ...at]) => [t, reach(side, at)])));
  return played.get(key);
}
export { hands as armPoses };
export const arm = (who, side, t) =>
  between(hands(who, side), [side * 9.6, -71, 0], [12, 16.5], t);
const inPalm = (who, t) => {
  const [x, y, f] = arm(who, HOLDS, t).end;
  return onGround(who, t, outOf(who, t, [x, y + PALM, f]));
};
export { inPalm };

// ————— The flight.
const DT = 0.005;
/** Through the air from one point to another in the given time. */
function flight(a, b, time) {
  const n = Math.round(time / DT);
  const h = time / n;
  const to = ["x", "h", "z"].map((k) => (b[k] - a[k]) / METRE);
  let v = to.map((d, i) => d / time + (i === 1 ? (G * time) / 2 : 0));
  let track;
  for (let round = 0; round < 60; round++) {
    let [p, u] = [[0, 0, 0], [...v]];
    track = [[...p, ...u]];
    for (let i = 0; i < n; i++) {
      const drag = (G * Math.hypot(...u)) / FALL ** 2;
      const w = u.map((x, k) => x - h * (drag * x + (k === 1 ? G : 0)));
      p = p.map((x, k) => x + (h * (u[k] + w[k])) / 2);
      u = w;
      track.push([...p, ...u]);
    }
    v = v.map((x, k) => x + (to[k] - p[k]) / time);
  }
  return (t) => {
    const k = Math.min(n, Math.max(0, t / h));
    const i = Math.min(n - 1, Math.floor(k));
    const [x, y, z, ...u] = track[i].map(
      (q, j) => q + (track[i + 1][j] - q) * (k - i),
    );
    return {
      x: a.x + x * METRE,
      h: a.h + y * METRE,
      z: a.z + z * METRE,
      v: u,
    };
  };
}

const BOUNCE = 0.24;
const pointOf = ({ t, who, how }) => {
  if (how === "kick") return onFoot(who, t);
  if (how === "falls") return { ...lies(t), h: SEAT + 1, x: -73 };
  return inPalm(who, t % LOOP);
};
/** Everything the shuttlecock does, piece by piece. */
export const pieces = games.slice(0, -1).flatMap((one, i) => {
  const next = games[i + 1];
  const span = { from: one.t, to: next.t };
  if (one.how === "falls") {
    const hop = flight(pointOf(one), lies(one.t), BOUNCE);
    return [
      {
        from: one.t,
        to: one.t + BOUNCE,
        flies: true,
        hops: true,
        at: (t) => hop(t - one.t),
      },
      { from: one.t + BOUNCE, to: next.t, lies: true, at: lies },
    ];
  }
  if (one.how === "catch" || one.how === "takes")
    return [{ ...span, held: one.who, at: (t) => inPalm(one.who, t % LOOP) }];
  const way = flight(pointOf(one), pointOf(next), next.t - one.t);
  return [{ ...span, flies: true, kicked: one, at: (t) => way(t - one.t) }];
});

export function shuttle(t) {
  const s = t < pieces[0].from ? t + LOOP : t;
  const piece = pieces.find(({ to }) => s < to) ?? pieces.at(-1);
  const p = piece.at(s);
  return { ...p, piece, spot: above(p, p.h), size: onPicture(p, 0, 0).size };
}

/** The heavy end goes first; on the bench it falls on its side. */
export function tilt(t) {
  const { piece } = shuttle(t);
  if (piece.lies) return 82;
  if (piece.hops) return 82 * smooth(piece.from, piece.to, t);
  if (piece.held)
    return piece.held === N
      ? 82 * (1 - smooth(TAKES + 0.2, TAKES + 1.1, t)) * (t < SERVES ? 1 : 0)
      : 0;
  const [a, b] = [0, 0.02].map((d) => {
    const p = piece.at(Math.min(piece.to, Math.max(piece.from, t - 0.01 + d)));
    return above(p, p.h);
  });
  const way = Math.atan2(-(b.x - a.x), b.y - a.y) / rad;
  // It needs a moment to turn over after a touch.
  const turned = smooth(piece.from, piece.from + 0.11, t);
  return way * turned;
}

// ————— Who looks where.
const eyes = (who, t) => {
  const p = onFigure(who, t, shuttle(t));
  const [x, y, f] = [p[0], p[1] + 87, p[2]];
  return { x, up: Math.atan2(-y, Math.hypot(x, f)) / rad };
};
/** The head is a little late and does not shake. */
const calm = (f, t, wide = 0.34) => {
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += f(t - wide * (i / 8));
  return sum / 9;
};
const wrap = (t) => ((t % LOOP) + LOOP) % LOOP;
/** Degrees up or down, and how far aside from −1 to 1. */
export const nods = (who, t) =>
  Math.max(-14, Math.min(14, 0.26 * calm((s) => eyes(who, wrap(s)).up, t)));
export const aside = (who, t) =>
  calm((s) => Math.max(-1, Math.min(1, eyes(who, wrap(s)).x / 60)), t);

/** The cat on the bench: x and y of the head and how it leans, −1 to 1. */
export const CAT = { x: -45, z: 986, high: 29 };
export function watches(t) {
  const at = above(CAT, CAT.high + 24);
  const look = (k) =>
    calm(
      (s) => {
        const { spot } = shuttle(wrap(s));
        return k === "x"
          ? Math.max(-1, Math.min(1, (spot.x - at.x) / 46))
          : Math.max(-1, Math.min(1, (spot.y - at.y + 34) / 40));
      },
      t,
      0.28,
    );
  return { x: look("x"), y: look("y") };
}
