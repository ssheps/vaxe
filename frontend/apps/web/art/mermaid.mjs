/**
 * The arms of those who make a mermaid of sand, counted before
 * art/mermaid-motion.mjs writes them down. They squat as at sunset: art/castle.mjs.
 */
import {
  CALL,
  FLAPS,
  GOES,
  JOIN,
  LEAVE,
  LOOP,
  READY,
  SLUMPS,
  STOP,
  TOUR,
  WORKS,
} from "../features/city/nha-trang/day-path.ts";
import { SITS, smooth } from "../features/city/scene/camera.ts";
import { DOWN, HANGS, KNEES, posed, work } from "./castle.mjs";
import { poses, reach } from "./limbs.mjs";

/** What the hands do on the ground, over a squatting body. */
const lifted = ([x, y, z]) => [x, y + DOWN, z];
const after = (from, keys) => keys.map(([t, ...at]) => [from + t, ...at]);
const tour = (from, kind, to, s) => after(from, work(kind, to, s));
const waves = (from, to, s, rest, body = lifted) => {
  const beats = 2 * Math.round((to - from - 1.8) / 0.96);
  return [
    [from, ...rest],
    ...Array.from({ length: beats + 1 }, (_, i) => [
      from + 0.9 + ((to - from - 1.8) * i) / beats,
      ...body(i % 2 ? [s * 12, -92, 5] : [s * 21, -88, 5]),
    ]),
    [to, ...rest],
  ];
};
/** Both arms up for joy, three times. */
const cheers = (from, s) => [
  [from, ...KNEES(s)],
  ...[0.9, 1.5, 2.1, 2.7, 3.3, 3.9].map((t, i) => [
    from + t,
    ...lifted(i % 2 ? [s * 20, -85, 6] : [s * 16, -94, 4]),
  ]),
  [from + 4.9, ...KNEES(s)],
];
/** Oh! The hands go aside and come back. */
const shrugs = (from, s) => [
  [from, ...KNEES(s)],
  [from + 0.8, ...lifted([s * 24, -62, 8])],
  [from + 1.7, ...lifted([s * 23, -60, 9])],
  [from + 2.7, ...KNEES(s)],
];
/** One after another; the same moment twice is one key. */
const joined = (keys) =>
  keys.filter(([t], i) => !i || t > keys[i - 1][0] + 1e-6);

const LATE = { girl: 0, man: 0.4 };
const KIND = { girl: "heaps", man: "builds" };
export function friend(who, s) {
  const late = LATE[who];
  const does = (from) => tour(from + late, KIND[who], 1, s);
  // He shows with his left hand where the other half must be, she waves.
  const calls =
    who === "girl"
      ? s < 0
        ? waves(CALL, STOP + 1.2, s, KNEES(s))
        : []
      : s > 0
        ? [
            [STOP - 0.6, ...KNEES(s)],
            [STOP + 0.4, 34, -37, 6],
            [STOP + 1, 31, -30, 8],
            [STOP + 1.6, 34, -38, 6],
            [STOP + 2.8, ...KNEES(s)],
          ]
        : [];
  const bye =
    (who === "girl") === s < 0
      ? waves(LEAVE + 0.4, GOES + 1.6, s, KNEES(s))
      : [];
  const free = GOES + 2.4;
  const rest = Math.floor((SLUMPS - 0.4 - free) / TOUR);
  return posed(
    s,
    joined([
      [0, ...KNEES(s)],
      ...calls,
      ...does(JOIN - 0.8),
      ...does(JOIN - 0.8 + TOUR),
      ...cheers(FLAPS[0] + late / 2, s),
      ...bye,
      ...Array.from({ length: rest }, (_, i) => does(free + i * TOUR)).flat(),
      ...shrugs(SLUMPS + 0.3 + late, s),
      [LOOP, ...KNEES(s)],
    ]),
  );
}

/** The arms of the newcomer while he squats: two tours and joy. */
export function builds(s) {
  const moments = Array.from({ length: 9 }, (_, i) => (i / 8) * SITS);
  const sinks = (from, up) =>
    moments.map((d) => {
      const k = smooth(0, SITS, up ? SITS - d : d);
      const at = HANGS(s).map((v, i) => v + (KNEES(s)[i] - v) * k);
      return [from + d, reach(s, at, DOWN * k)];
    });
  const middle = posed(
    s,
    joined([
      ...tour(WORKS, "builds", -1, s),
      ...tour(WORKS + TOUR, "builds", -1, s),
      ...cheers(READY + 0.1, s),
    ]),
  );
  return poses([
    [0, reach(s, HANGS(s))],
    ...sinks(JOIN, false),
    ...middle.slice(1),
    ...sinks(LEAVE - SITS, true),
    [LOOP, reach(s, HANGS(s))],
  ]);
}
/** The arms of the newcomer while he stands: hello, I? and good-bye. */
export function walks(s) {
  const up = (v) => v;
  const keys = [[0, ...HANGS(s)]];
  if (s < 0) keys.push(...waves(STOP - 1.4, STOP + 1.8, s, HANGS(s), up));
  else
    keys.push(
      [STOP + 0.6, ...HANGS(s)],
      [STOP + 1.4, 20, -72, 10],
      // The hand goes to the head: how shall I do it?
      [STOP + 2.2, 7, -95, 7],
      [STOP + 2.5, 9, -93, 7],
      [STOP + 3.2, 21, -70, 9],
      [JOIN, ...HANGS(s)],
      ...waves(LEAVE + 0.1, GOES + 1.2, s, HANGS(s), up),
    );
  keys.push([LOOP, ...HANGS(s)]);
  return poses(keys.map(([t, ...at]) => [t, reach(s, at)]));
}

/** The right half of the fin: a share of its size. */
export const fin = () => [
  [0, 0],
  [WORKS + 1.7, 0],
  [WORKS + 5.6, 0.55],
  [WORKS + TOUR + 1.7, 0.55],
  [WORKS + TOUR + 5.6, 1],
  [SLUMPS, 1],
  [SLUMPS + 0.9, 0.3],
  [SLUMPS + 1.6, 0],
  [LOOP, 0],
];
/** When sand is in the hand. */
export const carries = [0, TOUR].map((t) => [WORKS + t + 1.7, WORKS + t + 3.4]);
/** The fin goes from side to side, then stirs once more and slumps. */
export function flaps() {
  const [from, to] = FLAPS;
  const beats = 8;
  return [
    [0, 0],
    [from, 0],
    ...Array.from({ length: beats - 1 }, (_, i) => [
      from + ((to - from) * (i + 1)) / beats,
      i % 2 ? -13 : 13,
    ]),
    [to, 0],
    [SLUMPS - 0.6, 0],
    [SLUMPS - 0.2, 5],
    [SLUMPS + 0.3, -5],
    [SLUMPS + 0.8, 0],
    [LOOP, 0],
  ];
}
/** The free arm of the mermaid: lies on the chest or waves. */
export function calls() {
  const LIES = 82;
  const swings = (from, to) => {
    const beats = 2 * Math.round((to - from - 1.4) / 0.9);
    return [
      [from, LIES],
      ...Array.from({ length: beats + 1 }, (_, i) => [
        from + 0.7 + ((to - from - 1.4) * i) / beats,
        i % 2 ? 26 : -14,
      ]),
      [to, LIES],
    ];
  };
  return [
    [0, LIES],
    ...swings(CALL - 0.5, STOP + 2),
    ...swings(FLAPS[0], FLAPS[1] + 0.4),
    ...swings(LEAVE + 0.2, GOES + 2),
    [LOOP, LIES],
  ];
}
