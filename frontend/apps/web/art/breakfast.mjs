/**
 * Bread goes from hand to hand, counted before art/motion.mjs writes it down.
 * Lengths are units of a drawn person, the feet are at 0, 0 and the third number
 * is how far towards the viewer. Angles are those of CSS: 0 hangs down.
 */
import { onPicture, smooth } from "../features/city/da-nang/camera.ts";
import {
  FIRST,
  HERE,
  LEAVE,
  RUN,
  SECOND,
  STOP,
} from "../features/city/da-nang/sunrise-path.ts";
import { keyed, reach } from "./limbs.mjs";

/** Someone on the bench is that much lower. */
export const SITS = 17;
/** Where everybody is in the picture. */
const PLACE = onPicture(HERE, 0, 0);
export const SCALE = PLACE.size;
export const SEATS = { first: 752, second: 782.5 };
export const FLOOR = PLACE.y;
const at = { neighbour: PLACE.x, ...SEATS };
export const toPicture = (who, x, y) => ({
  x: at[who] + x * SCALE,
  y: FLOOR + y * SCALE,
});

// The bread is 14.5 long. A hand holds it near one end or near the other.
const [NEAR, OTHER] = [1, 9.5];
const [TOP, LONG] = [-2.5, 14.5];
const GAP = OTHER - NEAR;

/** The hands meet between the two, over the cat. */
const MEET = { x: 721, y: 290 };
const give = [
  (MEET.x - at.neighbour) / SCALE - GAP,
  (MEET.y - FLOOR) / SCALE,
  4,
];
const take = [(MEET.x - at.first) / SCALE, give[1], 4];
const pass = [10, -36, 9];
const gets = [pass[0] + GAP + (at.first - at.second) / SCALE, pass[1], pass[2]];
const CHEST = { left: [0, -61, 9], right: [0, -61 + GAP, 9] };
const LAP = { left: [-5, -33, 13], right: [5, -33, 13] };
const MIDDLE = { left: [-2, -42, 12], right: [-2, -42 + GAP, 12] };
const REST = [-6, -42, 13];
const HANDLE = [-17, -46, 0];
const BAG = [-17, -39.5, 0];
const SIDE = [12.5, -44.5, 3];

/** When someone takes a bite: the last one finishes the bread. */
export const BITES = {
  first: [13.6, 17.7, 21.8, 32.2, 36.1, 39.8].map((t) => STOP + t),
  second: [11.3, 15.4, 19.7, 23.8, 33.4, 37.3].map((t) => STOP + t),
};
export const WAVES = [RUN + 1.2, RUN + 5.2];
const YAWN = STOP - 8.6;
const left = (bites, t) => {
  const done = bites.reduce((sum, b) => sum + smooth(b + 0.95, b + 1.1, t), 0);
  return 1 - (0.97 * done) / bites.length;
};
/** The end of the bread is between the teeth, the hand is behind it. */
const mouth = (bites, i) => [
  Math.min(-0.5, 1.5 - (LONG * (1 - i / bites.length) + TOP - NEAR)),
  -82.6 + SITS,
  10,
];
const eats = (bites) =>
  bites.flatMap((b, i) => {
    const rest = i + 1 < bites.length ? REST : LAP.left;
    return [
      [b, ...REST],
      [b + 0.9, ...mouth(bites, i)],
      [b + 1.35, ...mouth(bites, i)],
      [b + 2.3, ...rest],
    ];
  });

/** The neighbour takes a bread out with one hand and gives it with the other. */
const offers = (T) => ({
  left: [
    [T, ...(T === FIRST ? HANDLE : [-8, -46, 6])],
    [T + 0.8, ...BAG],
    [T + 1.1, ...BAG],
    [T + 2.1, ...CHEST.left],
    [T + 2.5, ...CHEST.left],
    [T + 3.4, ...[-8, -46, 6]],
  ],
  right: [
    [T + 0.9, ...SIDE],
    [T + 2.1, ...CHEST.right],
    [T + 2.4, ...CHEST.right],
    [T + 3.6, ...give],
    [T + 4.1, ...give],
    [T + 5.1, ...SIDE],
  ],
});
const [one, two] = [offers(FIRST), offers(SECOND)];

const HANDS = {
  neighbour: {
    left: [[0, ...HANDLE], ...one.left, ...two.left, [LEAVE - 0.4, ...HANDLE]],
    right: [[0, ...SIDE], ...one.right, ...two.right],
  },
  first: {
    left: [
      [FIRST + 2, ...LAP.left],
      [FIRST + 3.5, ...take],
      [FIRST + 4.1, ...take],
      [FIRST + 5.5, ...MIDDLE.left],
      [FIRST + 5.7, ...MIDDLE.left],
      [FIRST + 6.6, ...LAP.left],
      [SECOND + 2, ...LAP.left],
      [SECOND + 3.5, ...take],
      [SECOND + 4.1, ...take],
      [SECOND + 6, ...REST],
      ...eats(BITES.first),
    ],
    right: [
      [FIRST + 4.1, ...LAP.right],
      [FIRST + 5.5, ...MIDDLE.right],
      [FIRST + 5.7, ...MIDDLE.right],
      [FIRST + 6.8, ...pass],
      [FIRST + 7.3, ...pass],
      [FIRST + 8.2, ...LAP.right],
      [WAVES[0], ...LAP.right],
      ...[1.2, 1.7, 2.2, 2.7].map((v, i) => [
        WAVES[0] + v,
        i % 2 ? 17 : 11,
        i % 2 ? -79 : -80.5,
        5,
      ]),
      [WAVES[1], ...LAP.right],
    ],
  },
  second: {
    left: [
      [FIRST + 5.6, ...LAP.left],
      [FIRST + 6.7, ...gets],
      [FIRST + 7.3, ...gets],
      [FIRST + 8.4, ...REST],
      ...eats(BITES.second),
    ],
    right: [
      [YAWN, ...LAP.right],
      [YAWN + 0.9, 2, -65.5, 11],
      [YAWN + 2.2, 2, -65.5, 11],
      [YAWN + 3.2, ...LAP.right],
    ],
  },
};
export const YAWNS = [YAWN + 0.5, YAWN + 2.4];

/** She bends a little to the bag, the two sit. */
export function sunk(who, t) {
  if (who !== "neighbour") return SITS;
  return [FIRST, SECOND].reduce(
    (sum, T) => sum + 7 * (smooth(T, T + 0.8, t) - smooth(T + 1.1, T + 2.1, t)),
    0,
  );
}

const deg = 180 / Math.PI;
export const arm = (who, side, t) =>
  reach(side, keyed(HANDS[who][side > 0 ? "right" : "left"], t), sunk(who, t));

// Who holds the bread since when, and by which end.
const CHAIN = (T) => [
  [T, "neighbour", -1, NEAR],
  [T + 2.3, "neighbour", 1, OTHER],
  [T + 3.8, "first", -1, NEAR],
];
const EATEN = 1.15;
export const BREADS = [
  {
    from: FIRST + 0.9,
    to: BITES.second.at(-1) + EATEN,
    bites: BITES.second,
    held: [
      ...CHAIN(FIRST),
      [FIRST + 5.6, "first", 1, OTHER],
      [FIRST + 7.05, "second", -1, NEAR],
    ],
    turns: [
      [FIRST + 2.4, 0],
      [FIRST + 3.6, 90],
      [FIRST + 4.1, 90],
      [FIRST + 5.5, 0],
      [FIRST + 5.7, 0],
      [FIRST + 6.8, 90],
      [FIRST + 7.3, 90],
      [FIRST + 8.4, 205],
    ],
  },
  {
    from: SECOND + 0.9,
    to: BITES.first.at(-1) + EATEN,
    bites: BITES.first,
    held: CHAIN(SECOND),
    turns: [
      [SECOND + 2.4, 0],
      [SECOND + 3.6, 90],
      [SECOND + 4.1, 90],
      [SECOND + 6, 205],
    ],
  },
].map((one) => ({
  ...one,
  turns: [
    ...one.turns,
    ...one.bites.flatMap((b) => [
      [b, 205],
      [b + 0.9, 270],
      [b + 1.35, 270],
      [b + 2.3, 205],
    ]),
  ],
}));

/** Where a bread is in the picture, how it lies and how much of it is left. */
export function bread({ held, turns, bites }, t) {
  const [, who, side, end] = held.findLast(([since]) => t >= since) ?? held[0];
  const { palm } = arm(who, side, t);
  const [angle] = keyed(turns, t);
  const p = toPicture(who, palm.x, palm.y);
  // The middle of the bread does not depend on who holds it.
  const back = (end - 4.75) * SCALE;
  const a = angle / deg;
  return {
    x: p.x + back * Math.sin(a),
    y: p.y - back * Math.cos(a),
    angle,
    left: left(bites, t),
  };
}
/** The palms of both who touch it when it goes over. */
export const handovers = BREADS.flatMap(({ held, turns }) =>
  held.slice(1).map(([t, who, side, end], i) => ({
    t,
    angle: keyed(turns, t)[0],
    from: { who: held[i][1], side: held[i][2], end: held[i][3] },
    to: { who, side, end },
  })),
);
