/**
 * Before sunset people build Tram Huong Tower of sand. The scene goes by the real
 * clock: the closer the sunset, the more builders and the higher the tower. In
 * every part one more comes up. How they squat and work is in art/castle.mjs.
 */
import {
  EYE,
  FAR as POINT,
  PERSON,
  SITS,
  along,
  cast,
  journey,
  near,
  smooth,
  type Spot,
} from "../scene/camera.ts";

/** Seconds: take sand, press it, pat it, look. */
export const TOUR = 8;
/** The one who comes watches for a moment and squats down. */
export const JOIN = 4 * TOUR;
export const LEAVE = JOIN + 5 * TOUR;
const WATCHES = 3;
const WAVES = 2.8;
/** The guest opens the page when somebody is about to come up. */
export const START = JOIN - 12;
export const STOP = JOIN - WATCHES;
export const GOES = LEAVE + WAVES;

export type Who = "first" | "hero" | "mate" | "aunt" | "last";
export const CASTLE: Spot = { x: -154, z: 1330 };
export const spots: Record<Who, Spot> = {
  aunt: { x: -37, z: 1560 },
  first: { x: -224, z: 1400 },
  hero: { x: -84, z: 1300 },
  last: { x: -236, z: 1120 },
  mate: { x: -268, z: 1010 },
};
export const names = Object.keys(spots) as Who[];
/** On which side of the body the work is. */
export const side: Record<Who, 1 | -1> = {
  aunt: 1,
  first: 1,
  hero: -1,
  last: 1,
  mate: 1,
};

/** Who builds all the time and who comes up, by minutes left before sunset. */
export const crowds: { stay: Who[]; comes: Who }[] = [
  { stay: ["first"], comes: "hero" },
  { stay: ["first", "hero"], comes: "mate" },
  { stay: ["first", "hero", "mate", "aunt"], comes: "last" },
];
export const crowd = (left: number) => (left > 20 ? 0 : left > 10 ? 1 : 2);
/** How high the tower is in units of a drawn person. */
export const FLOORS = [54, 76, 97];
/** Inside one part it still grows a little. */
export const grown = (left: number) => {
  // Every part has ten minutes, the first one ends 20 minutes before sunset.
  const over = left - 10 * (2 - crowd(left));
  return 0.86 + 0.14 * (1 - Math.min(1, Math.max(0, over / 10)));
};

const PACE = 76;
type Way = [number, number][];
const BUSH: Way = [
  [175, 700],
  [64, 830],
];
const spot = (who: Who): [number, number] => [spots[who].x, spots[who].z];
/** Up the step into the park and behind the edge of the picture. */
const PARK: Way = [
  [150, 2200],
  [310, 2500],
];
const ways: Partial<Record<Who, [Way, Way]>> = {
  hero: [
    [...BUSH, [-20, 1080], spot("hero")],
    [spot("hero"), [40, 1620], ...PARK],
  ],
  mate: [
    [...BUSH, [-120, 960], spot("mate")],
    [spot("mate"), [-286, 1420], [-262, 1680], [-60, 1980], ...PARK],
  ],
  last: [
    [...BUSH, [-120, 960], spot("last")],
    [spot("last"), [-150, 1070], [30, 1150], [62, 1500], ...PARK],
  ],
};
const walks = Object.fromEntries(
  Object.entries(ways).map(([who, [comes, goes]]) => {
    const [a, b] = [journey(comes, PACE), journey(goes, PACE)];
    const [come, go] = [a.times.at(-1) ?? 0, b.times.at(-1) ?? 0];
    return [who, { a, b, enter: STOP - come, come, go }];
  }),
);
export const gone = (who: Who) => GOES + (walks[who]?.go ?? 0);
export const enters = (who: Who) => walks[who]?.enter ?? 0;
export const LOOP =
  TOUR *
  Math.ceil((Math.max(...crowds.map(({ comes }) => gone(comes))) + 1) / TOUR);

/** The way of the one who comes up: there, the work, and away. */
export function place(who: Who, t: number): Spot {
  const w = walks[who];
  if (!w || (t >= STOP && t <= GOES)) return spots[who];
  if (t < STOP)
    return w.a.place(Math.min(w.come - 0.001, Math.max(0, t - w.enter)));
  return w.b.place(Math.min(w.go - 0.001, t - GOES));
}
export function stands(who: Who, t: number) {
  const [a, b] = [place(who, t - 0.05), place(who, t + 0.05)];
  return Math.hypot(a.x - b.x, a.z - b.z) < 0.5;
}
/** The grass is a step higher than the sand. */
export const climbs = (p: Spot) => 12 * smooth(138, 158, p.x);

/** 0 stands, 1 squats: only the one who came gets up again. */
export const low = (t: number) =>
  smooth(JOIN, JOIN + SITS, t) - smooth(LEAVE - SITS, LEAVE, t);

/** Who is nearer covers who is farther. The tower has a layer between them. */
const ORDER = [
  spots.aunt,
  spots.first,
  CASTLE,
  spots.hero,
  spots.last,
  spots.mate,
];
export const layer = (p: Spot) => 2 * ORDER.filter(({ z }) => z >= p.z).length;

/** Where a thing drawn like a person, with the foot at 0, 0, stands. */
export const stand = ({ x, z }: Spot, unit: number) =>
  `translate(${(POINT.x + x * near(z)).toFixed(1)} ${(POINT.y + EYE * near(z)).toFixed(1)}) scale(${(near(z) * unit).toFixed(4)})`;

/** The crab: beside the tower, up its right side, on the top, down on the left. */
export const CRAB = { climbs: JOIN - 7, top: JOIN - 1, leaves: LEAVE - 26 };

/** The sun is over the city: shadows lie towards the sea. */
export function shadow(p: Spot, sits = 0) {
  const top = { x: p.x - 5.4 * PERSON, z: p.z - 0.9 * PERSON };
  const { turn, wide, long } = cast(p, along(p, top));
  return { turn, wide, long: long * (1 - 0.36 * sits), dark: 0.3 };
}

const light = () => 1;
export const casts = crowds.map(({ stay, comes }) => [
  ...stay.map((who) => ({
    selector: `.${who}`,
    loop: LOOP,
    light,
    stands: () => true,
  })),
  {
    selector: `.${comes}`,
    loop: LOOP,
    light,
    stands: (t: number) => stands(comes, t),
  },
]);
