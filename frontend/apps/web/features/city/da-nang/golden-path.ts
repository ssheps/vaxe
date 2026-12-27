/**
 * The last half an hour before sunset: people dance by a speaker on the bench.
 * The scene goes by the real clock. At first one dances alone, then three, then
 * the ring is full and the dragon is alight. In every part one more comes up.
 * How they dance is counted in art/dance.mjs.
 */
import {
  PERSON,
  along,
  cast,
  journey,
  smooth,
  type Spot,
} from "../scene/camera.ts";

/** Seconds: a hundred beats a minute, a phrase is sixteen of them. */
export const BEAT = 0.6;
export const PHRASE = 16 * BEAT;
/** The one who comes watches for a moment and begins with the next phrase. */
export const JOIN = 5 * PHRASE;
export const LEAVE = JOIN + 4 * PHRASE;
const WATCHES = 3.4;
const WAVES = 2.8;
/** The guest opens the page when somebody is about to come up. */
export const START = JOIN - 13;

export type Who = "lead" | "copies" | "granny" | "mate" | "back";
/** Who faces us, who is seen from behind. */
export const spots: Record<Who, Spot> = {
  lead: { x: -112, z: 1545 },
  copies: { x: -172, z: 1235 },
  granny: { x: -8, z: 1600 },
  mate: { x: -262, z: 1440 },
  back: { x: 44, z: 1262 },
};
export const names = Object.keys(spots) as Who[];

/** Who dances all the time and who comes up, by minutes left before sunset. */
export const crowds: { stay: Who[]; comes: Who }[] = [
  { stay: ["lead"], comes: "copies" },
  { stay: ["lead", "copies"], comes: "granny" },
  { stay: ["lead", "copies", "granny", "mate"], comes: "back" },
];
export const crowd = (left: number) => (left > 20 ? 0 : left > 10 ? 1 : 2);
/** How much of the dragon is alight: the tail first, the head at sunset. */
export const alight = (left: number) =>
  Math.min(1, Math.max(0.12, 1 - 0.88 * ((left - 2) / 28)));

const PACE = 76;
const FAR: [number, number][] = [
  [8, 3900],
  [216, 5700],
];
const BUSH: [number, number] = [175, 700];
type Way = [number, number][];
const spot = (who: Who): [number, number] => [spots[who].x, spots[who].z];
const ways: Partial<Record<Who, [Way, Way]>> = {
  // Round the left end of the bench, later away between the others.
  copies: [
    [BUSH, [80, 750], [-40, 840], [-122, 925], [-168, 1080], spot("copies")],
    [spot("copies"), [-196, 1500], [-190, 1900], [-60, 2700], ...FAR],
  ],
  // From afar towards us, and past the right end of the bench.
  granny: [
    [[185, 4900], [8, 3900], [-10, 2700], [-8, 1900], spot("granny")],
    [spot("granny"), [30, 1300], [82, 1060], [110, 900], BUSH],
  ],
  back: [
    [BUSH, [112, 880], [82, 1060], spot("back")],
    [spot("back"), [66, 1560], [60, 1900], [20, 2700], ...FAR],
  ],
};
const walks = Object.fromEntries(
  Object.entries(ways).map(([who, [comes, goes]]) => {
    const [a, b] = [journey(comes, PACE), journey(goes, PACE)];
    const [come, go] = [a.times.at(-1) ?? 0, b.times.at(-1) ?? 0];
    const enter = JOIN - WATCHES - come;
    return [who, { a, b, enter, come, go }];
  }),
);
export const STOP = JOIN - WATCHES;
export const GOES = LEAVE + WAVES;
export const gone = (who: Who) => GOES + (walks[who]?.go ?? 0);
export const enters = (who: Who) => walks[who]?.enter ?? 0;
export const LOOP =
  PHRASE *
  Math.ceil(
    (Math.max(gone("copies"), gone("granny"), gone("back")) + 1) / PHRASE,
  );

/** The way of the one who comes up: there, the dance, and away. */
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

const shade = (z: number) =>
  smooth(3560, 3760, z) * (1 - smooth(6200, 6600, z));
export const light = (p: Spot) => 1 - 0.3 * shade(p.z);
/** The same sun as in art/da-nang.mjs; a longer shadow would leave the picture. */
export const SUN = { x: 5.4, z: 2.9 };
export function shadow(p: Spot) {
  const top = { x: p.x + SUN.x * PERSON, z: p.z + SUN.z * PERSON };
  return { ...cast(p, along(p, top)), dark: 0.32 * (1 - shade(p.z)) };
}

export const casts = crowds.map(({ stay, comes }) => [
  ...stay.map((who) => ({
    selector: `.${who}`,
    loop: LOOP,
    light: () => light(spots[who]),
    stands: () => true,
  })),
  {
    selector: `.${comes}`,
    loop: LOOP,
    light: (t: number) => light(place(comes, t)),
    stands: (t: number) => stands(comes, t),
  },
]);
