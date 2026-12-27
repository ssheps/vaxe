/**
 * The arms of the sunrise scene, counted before art/bathing-motion.mjs writes them
 * down. Lengths are units of a drawn person, the third number is how far to the
 * front of the body. To the right is plus, `s` is the side of the arm.
 */
import {
  BOTH,
  DARES,
  DEPTHS,
  DIVES,
  GOES,
  JOINS,
  LEAVES,
  LOOP,
  SEES,
  SWELLS,
  WET,
} from "../features/city/nha-trang/sunrise-path.ts";
import { poses, reach } from "./limbs.mjs";

const REST = [12.5, -44.5, 3];
const row = (s, keys) =>
  poses(
    keys.map(([t, x, y, z]) => [
      Math.round(t * 100) / 100,
      reach(s, [s * x, y, z]),
    ]),
  );
/** Up, from side to side and down: the hand is beside the head. */
const waves = (from, to, rest) => {
  const beats = 2 * Math.round((to - from - 1.8) / 0.96);
  return [
    [from, ...rest],
    ...Array.from({ length: beats + 1 }, (_, i) => [
      from + 0.9 + ((to - from - 1.8) * i) / beats,
      ...(i % 2 ? [12, -92, 5] : [21, -88, 5]),
    ]),
    [to, ...rest],
  ];
};
/** Both arms up for joy, twice. */
const cheers = (from, rest) => [
  [from, ...rest],
  [from + 0.9, 17, -94, 4],
  [from + 1.5, 20, -84, 6],
  [from + 2.1, 16, -95, 4],
  [from + 2.7, 20, -84, 6],
  [from + 3.3, 17, -94, 4],
  [from + 4.4, ...rest],
];
/** Both hands stay out of the water, and with every swell they go higher. */
const DRY = [20, -61, 9];
const swells = SWELLS.flatMap((t) => [
  [t - 0.6, ...DRY],
  [t, 24, -81, 7],
  [t + 0.5, 23, -79, 8],
  [t + 1.15, ...DRY],
]);

export function hero(s) {
  const wet = [23, -61, 9];
  // Hey, crab! With the hand that is nearer to it.
  const calls =
    s > 0
      ? [
          [SEES - 0.1, ...wet],
          [SEES + 0.7, 20, -90, 5],
          [SEES + 1.2, 25, -76, 6],
          [SEES + 1.7, 20, -90, 5],
          [SEES + 2.2, 25, -76, 6],
        ]
      : [[SEES + 0.4, ...wet]];
  return row(s, [
    [0, ...REST],
    [WET - 1.3, ...REST],
    ...swells,
    // A deep breath, and in.
    [DARES - 0.1, 17, -88, 6],
    [DIVES - 0.2, 25, -66, 8],
    [DIVES + 0.5, 25, -66, 8],
    ...cheers(JOINS + 0.1, wet),
    ...calls,
    [LEAVES + 1.4, ...REST],
    [BOTH - 0.2, ...REST],
    // Good-bye with the hand that is nearer to the sea.
    ...(s < 0 ? waves(BOTH + 0.1, GOES + 1.2, REST) : []),
    [LOOP, ...REST],
  ]);
}

/** Hands go over the water there and back. */
function paddles(from, to, wet) {
  const count = Math.max(1, Math.round((to - from) / 3));
  const step = (to - from) / count;
  const [, y] = wet;
  return Array.from({ length: count }, (_, i) => [
    [from + i * step, ...wet],
    [from + (i + 0.5) * step, 15, y - 1, 17],
  ])
    .flat()
    .concat([[to, ...wet]]);
}

/** Who waves with which hand and when. */
const [one, two, three, four, five] = SWELLS;
const CALLS = {
  near: [
    [one + 0.2, two + 1.2, 1],
    [three + 0.8, four + 1.6, 1],
    [BOTH + 0.3, GOES + 1.6, 1],
  ],
  aunt: [
    [two - 0.6, three + 0.6, 1],
    [four + 0.3, five + 1.4, 1],
  ],
  far: [
    [one + 1, two + 1.6, -1],
    [four - 0.4, five + 0.6, -1],
    [BOTH, GOES + 2.2, -1],
  ],
};
/** The nearest neighbour is the first to see the crab. */
const shows = (wet) => [
  [SEES - 1.5, ...wet],
  [SEES - 0.9, 25, -72, 6],
  [SEES + 0.6, 26, -74, 5],
  [SEES + 1.6, ...wet],
];
const LATE = { near: 0.1, aunt: 0.5, far: 0.3 };
export function neighbour(who, s) {
  // The hands lie on the water, whatever its depth.
  const wet = [22, -DEPTHS[who] - 2, 9];
  const busy = [
    ...CALLS[who]
      .filter(([, , side]) => side === s)
      .map(([from, to]) => waves(from, to, wet)),
    cheers(JOINS + LATE[who], wet),
    ...(who === "near" && s > 0 ? [shows(wet)] : []),
  ].sort((a, b) => a[0][0] - b[0][0]);
  const keys = [];
  let free = 0;
  for (const one of busy) {
    keys.push(...paddles(free, one[0][0], wet).slice(0, -1), ...one);
    free = one.at(-1)[0];
    keys.pop();
  }
  return row(s, [...keys, ...paddles(free, LOOP, wet)]);
}
