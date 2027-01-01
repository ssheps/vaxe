/**
 * Writes the movement of beach volleyball in Nha Trang as keyframes.
 *
 * Run: node art/volley-motion.mjs > features/city/nha-trang/late-motion.css
 */
import { pathToFileURL } from "node:url";
import * as camera from "../features/city/scene/camera.ts";
import * as path from "../features/city/nha-trang/late-path.ts";
import {
  casts,
  faded,
  follow,
  fore,
  frames,
  moved,
  round,
  seen,
  still,
  stillCast,
  upper,
} from "./keyframes.mjs";
import * as volley from "./volley.mjs";
import { EASE, hands, limb, posing, writer } from "./writer.mjs";

const { LOOP, START, LANDS, CRAB, JOY } = path;
const { BARE, SHOD, TURNS, names, place, moves, shadow } = path;
const { SCENE, play, write } = writer("nha-trang", "late");
/** The still picture: the score is up and everybody has turned round. */
const STILL = CRAB.flips + 1.2;

/** The whole loop cut at these moments. */
const spansOf = (cuts) => {
  const all = [...new Set([0, ...cuts, LOOP])].sort((a, b) => a - b);
  return all
    .slice(1)
    .map((t, i) => [all[i], t])
    .filter(([a, b]) => b - a > 0.02);
};
const low = (y) => moved(`translateY(${round(y, 1)}px)`);
const placed = (shift, rise, size) =>
  `transform: translate(${round(shift, 2)}%, ${round(-rise, 2)}%) scale(${round(size, 4)});`;
const where = (who, t) => {
  const p = place(who, t);
  const { shift, size } = camera.pose(p);
  return [
    shift,
    (100 * path.climbs(p) * camera.near(p.z)) / camera.WIDTH / (384 / 880),
    size,
  ];
};

/** One of several looks at a time; the loop ends with the look it begins with. */
const switched = (name, looks, look) => {
  const is = (i) => +(looks[i][1] === look);
  const rows = looks.flatMap(([t], i) =>
    i
      ? [
          [t, is(i - 1)],
          [t + 0.01, is(i)],
        ]
      : [[0, is(0)]],
  );
  return frames(name, LOOP, [...rows, [LOOP, is(looks.length - 1)]], faded);
};

function player(who) {
  const spans = spansOf(moves(who).flat());
  // Up slower and slower, down faster and faster: two halves of a parabola.
  const jumps = [
    [0, 0, 1],
    ...volley.jumps[who].flatMap(({ t, long }) => [
      [t, 0, 1],
      [t + long / 2, volley.up(who, t + long / 2), 0],
      [t + long, 0, 1],
    ]),
    [LOOP, 0, 1],
  ];
  const thrown = (up) =>
    `animation-timing-function: cubic-bezier(${up ? "0.333, 0.667, 0.667, 1" : "0.333, 0, 0.667, 0.333"});`;
  const stance = volley.stance(who).map(([t, sink, lean]) => [t, sink, lean]);
  const bent = (sink, lean) =>
    moved(`translateY(${round(sink, 1)}px) rotate(${round(lean, 1)}deg)`);
  const one = (name) => `.${who} .${name}`;
  play(`.${who}`, who, LOOP);
  play(one("casts"), `dark-${who}`, LOOP);
  play(one("cast"), `cast-${who}`, LOOP);
  play(one("parts"), `${who}-parts`, LOOP);
  play(one("leaps"), `${who}-leaps`, LOOP);
  play(one("torso"), `${who}-torso`, LOOP, EASE);
  play(one("nods"), `${who}-nods`, LOOP);
  const p = place(who, STILL);
  const torso = stance.find(([t]) => t >= STILL);
  const looks = volley.looks[who];
  const heads = [...new Set(looks.map(([, name]) => name))];
  const classes = { left: "to-left", right: "to-right" };
  return [
    still(`.nha-trang${SCENE} .${who}`, camera.pose(p), 1),
    stillCast(`${SCENE} .${who} .casts`, shadow(p)),
    `${SCENE} .${who} .torso { ${bent(torso[1], torso[2])} }`,
    frames(
      who,
      LOOP,
      follow(spans, (t) => where(who, t), [0.05, 0.1, 0.002], 0.05),
      placed,
    ),
    ...casts(who, LOOP, spans, (t) => shadow(place(who, t)), 1.5),
    frames(`${who}-leaps`, LOOP, jumps, (y, up) => `${low(-y)} ${thrown(up)}`),
    // The shadow leaves the feet, the same way as it lies.
    frames(
      `${who}-parts`,
      LOOP,
      jumps,
      (y, up) =>
        `${moved(`translate(${round(-1.1 * y, 1)}px, ${round(0.16 * y, 1)}px)`)} ${thrown(up)}`,
    ),
    frames(`${who}-torso`, LOOP, stance, bent),
    frames(
      `${who}-nods`,
      LOOP,
      follow(
        spansOf(volley.pieces().map(({ to }) => to)),
        (t) => [volley.nods(who, t)],
        [4],
        0.1,
      ),
      (a) => moved(`rotate(${round(a, 0)}deg)`),
    ),
    ...heads.flatMap((look) => {
      const name = classes[look] ?? look;
      play(one(name), `${who}-${name}`, LOOP);
      return [switched(`${who}-${name}`, looks, look)];
    }),
    ...["a", "b"].flatMap((side, i) => {
      const keys = volley.legs(who, i ? 1 : -1);
      const lowered = (sink, text) =>
        text.replace(
          "transform:",
          `transform: translateY(${round(sink, 1)}px)`,
        );
      const rows = keys.map(([t, { angles, sink }]) => [t, ...angles, sink]);
      play(`.${who} .${side} .thigh`, `${who}-thigh-${side}`, LOOP, EASE);
      play(`.${who} .${side} .shin`, `${who}-shin-${side}`, LOOP, EASE);
      const [, u, a, f, b, sink] = rows.find(([t]) => t >= STILL);
      return [
        `${SCENE} .${who} .${side} .thigh { ${lowered(sink, upper(u, a))} }`,
        `${SCENE} .${who} .${side} .shin { ${fore(a, f, b)} }`,
        frames(`${who}-thigh-${side}`, LOOP, rows, (u, a, _f, _b, sink) =>
          lowered(sink, upper(u, a)),
        ),
        frames(`${who}-shin-${side}`, LOOP, rows, (_, a, f, b) =>
          fore(a, f, b),
        ),
      ];
    }),
    ...hands.flatMap(([hand, k]) => {
      const keys = volley.hands(who, k);
      play(one(hand), `${who}-${hand}`, LOOP, EASE);
      play(`${one(hand)} .hand`, `${who}-${hand}-end`, LOOP, EASE);
      const now = keys.find(([t]) => t >= STILL);
      return [
        ...posing(`${SCENE} .${who} .${hand}`, now[1]),
        ...limb(`${who}-${hand}`, LOOP, keys),
      ];
    }),
  ];
}

function rest() {
  play(".falls", "falls", LOOP, EASE);
  play(".sandals", "sandals", LOOP);
  play(".worn", "worn", LOOP);
  play(".wow", "wow", LOOP);
  play(".glee", "glee", LOOP);
  play(".burst", "burst", LOOP);
  const burst = [
    [0, 0.3, 0],
    [LANDS.t - 0.01, 0.3, 0],
    [LANDS.t + 0.05, 0.6, 1],
    [LANDS.t + 0.25, 1.05, 0.9],
    [LANDS.t + 0.6, 1.2, 0],
    [LOOP, 1.2, 0],
  ];
  return [
    frames("falls", LOOP, volley.dives, (a, y) =>
      moved(`translateY(${round(y, 1)}px) rotate(${round(a, 1)}deg)`),
    ),
    seen("sandals", LOOP, [[BARE, SHOD]]),
    seen("worn", LOOP, [[BARE, SHOD]], false),
    seen("wow", LOOP, [[TURNS.lone - 1, JOY - 0.25]]),
    seen("glee", LOOP, [[JOY - 0.24, LOOP - 1]]),
    frames(
      "burst",
      LOOP,
      burst,
      (k, v) => `${faded(v)} ${moved(`scale(${k})`)}`,
    ),
  ];
}

/** The pace of a piece of a parabola that begins with this speed. */
function part(speed, time, from, to) {
  const k = ((speed * time) / 2 / (to - from)) * (2 / 3);
  return `cubic-bezier(0.333, ${round(k)}, 0.667, ${round(k + 1 / 3)})`;
}

function ball() {
  play(".game", "game", LOOP);
  play(".ball", "ball", LOOP);
  play(".spins", "spins", LOOP);
  play(".beneath", "ball", LOOP);
  play(".rises", "rises", LOOP);
  play(".under-ball", "under-ball", LOOP);
  const { ball: at } = volley;
  const pieces = volley.pieces();
  const spans = pieces.map(({ from, to }) => [from, to]);
  const spot = (x, y, size) =>
    moved(
      `translate(${round(x, 1)}px, ${round(y, 1)}px) scale(${round(size, 3)})`,
    );
  // Where it is over the sand; how high it is goes apart, in its own units: then a
  // flight is two halves of a parabola and not a long row of moments.
  const drawn = (t) => {
    const b = at(t);
    const p = camera.above(b, 0);
    return [p.x, p.y, b.size];
  };
  const own = (t) => (at(t).h * 6) / volley.BALL;
  const heights = pieces.flatMap(({ from, to, flies, held }) => {
    const start = from ? from + 0.01 : 0;
    if (!flies)
      return follow([[from, to]], (t) => [own(t)], [0.7], 0.05).map(
        ([t, h], i) => [i ? t : start, h, "linear", held ? 0 : 1],
      );
    const [a, b] = [own(from + 0.0001), own(to - 0.0001)];
    const time = to - from;
    const middle = own((from + to) / 2);
    // h = a + v t - g t t / 2 through the three heights.
    const g = (4 * (2 * middle - a - b)) / time ** 2;
    const v = (b - a) / time + (g * time) / 2;
    const top = v / g;
    const cut = top > 0.05 && top < time - 0.05;
    const high = a + (v * top) / 2;
    return [
      [start, a, cut ? part(v, top, a, high) : part(v, time, a, b), 1],
      ...(cut ? [[from + top, high, part(0, time - top, high, b), 1]] : []),
      [to, b, "linear", 1],
    ];
  });
  // It turns as it goes, and not at all in the hands.
  let angle = 0;
  const turns = pieces.flatMap(({ from, to, flies, held }) => {
    const [a, b] = [at(from + 0.001), at(to - 0.001)];
    const way = flies
      ? 190 * (to - from) * Math.sign(b.x - a.x)
      : 2 * (b.x - a.x);
    const first = [from + (from ? 0.01 : 0), angle];
    if (!held) angle += way;
    return [first, [to, angle]];
  });
  const sides = [];
  let last;
  for (let t = 0; t < LOOP; t += 0.01) {
    const now = volley.beyond(t) ? 3 : 7;
    if (now !== last) {
      if (last) sides.push([+t.toFixed(2), last]);
      sides.push([+(t + (last ? 0.01 : 0)).toFixed(2), now]);
    }
    last = now;
  }
  sides.push([LOOP, last]);
  return [
    `${SCENE} .game { z-index: ${volley.beyond(STILL) ? 3 : 7}; }`,
    `${SCENE} :is(.ball, .beneath) { ${spot(...drawn(STILL))} }`,
    `${SCENE} .rises { ${low(-own(STILL))} }`,
    frames("game", LOOP, sides, (z) => `z-index: ${z};`),
    frames("ball", LOOP, follow(spans, drawn, [0.6, 0.6, 0.03], 0.05), spot),
    frames(
      "rises",
      LOOP,
      heights,
      (h, pace) => `${low(-h)} animation-timing-function: ${pace};`,
    ),
    // The sun is on the right: the higher the ball, the farther its shadow.
    frames(
      "under-ball",
      LOOP,
      heights,
      (h, pace, alone) =>
        `${faded(alone * Math.max(0.1, 0.34 - h / 900))} ${moved(`translate(${round(-1.1 * h, 1)}px, ${round(0.16 * h, 1)}px) scale(${round(1 + h / 500, 2)})`)} animation-timing-function: ${pace};`,
    ),
    frames("spins", LOOP, turns, (a) => moved(`rotate(${round(a, 0)}deg)`), 2),
  ];
}

/**
 * Points of the picture: out of the bush at the right edge and back. On a phone a
 * sheet begins right under its feet.
 */
const SEAT = { x: 752, y: 356 };
const HOME = { x: 920, y: 354 };
const BIG = 1.52;
function judge() {
  const { comes, there, whistles, flips, leaves, away } = CRAB;
  play(".judge", "judge", LOOP, EASE);
  play(".judge .runs", "runs", LOOP);
  play(".judge .rests", "rests", LOOP);
  play(".judge .puffs", "puffs", LOOP, EASE);
  play(".calls", "calls", LOOP, EASE);
  play(".old", "old", LOOP);
  play(".new", "new", LOOP);
  play(".board", "board", LOOP, EASE);
  const spot = ({ x, y }) => moved(`translate(${x}px, ${y}px) scale(${BIG})`);
  const way = [
    [0, HOME],
    [comes, HOME],
    [there, SEAT],
    [leaves, SEAT],
    [away, HOME],
    [LOOP, HOME],
  ];
  // Twice, short and long: no sound, so it is seen.
  const blows = [
    [whistles, 0.3],
    [whistles + 0.64, 0.68],
  ];
  const puffs = [[0, 1, 1]];
  const calls = [[0, 0.7, 0]];
  for (const [t, long] of blows) {
    puffs.push([t - 0.16, 1.04, 0.93], [t, 0.95, 1.09]);
    puffs.push([t + long, 0.96, 1.07], [t + long + 0.14, 1, 1]);
    calls.push([t - 0.02, 0.7, 0], [t + 0.05, 0.95, 1]);
    calls.push([t + long, 1.12, 1], [t + long + 0.12, 1.2, 0]);
  }
  puffs.push([LOOP, 1, 1]);
  calls.push([LOOP, 0.7, 0]);
  const shown = (on) => `visibility: ${on ? "visible" : "hidden"};`;
  const runs = [
    [0, 0],
    [comes, 0],
    [comes + 0.01, 1],
    [there - 0.06, 1],
    [there - 0.05, 0],
    [leaves, 0],
    [leaves + 0.01, 1],
    [away, 1],
    [away + 0.01, 0],
    [LOOP, 0],
  ];
  const card = (k) => moved(`scaleY(${round(k, 2)})`);
  // Up when it shows the score, and a little with every shout.
  const lifts = [
    [0, 0],
    [there, 0],
    [flips - 0.3, 0],
    [flips, -3],
    [JOY, -3],
  ];
  for (let i = 0; i < 5; i++)
    lifts.push([JOY + 0.35 + i * 0.76, -6], [JOY + 0.7 + i * 0.76, -2]);
  lifts.push([leaves - 0.4, 0], [LOOP, 0]);
  return [
    `${SCENE} .judge { --light: 1; ${spot(SEAT)} }`,
    frames("judge", LOOP, way, spot),
    frames("runs", LOOP, runs, shown),
    frames("rests", LOOP, runs, (on) => shown(!on)),
    frames("puffs", LOOP, puffs, (x, y) => moved(`scale(${x}, ${y})`)),
    frames(
      "calls",
      LOOP,
      calls,
      (k, v) => `${faded(v)} ${moved(`scale(${k})`)}`,
    ),
    frames(
      "old",
      LOOP,
      [
        [0, 1],
        [flips, 1],
        [flips + 0.16, 0],
        [away, 0],
        [away + 0.01, 1],
        [LOOP, 1],
      ],
      (k) => `${faded(k ? 1 : 0)} ${card(Math.max(k, 0.02))}`,
    ),
    frames(
      "new",
      LOOP,
      [
        [0, 0],
        [flips + 0.15, 0],
        [flips + 0.16, 0.05],
        [flips + 0.36, 1],
        [away, 1],
        [away + 0.01, 0],
        [LOOP, 0],
      ],
      (k) => `${faded(k ? 1 : 0)} ${card(Math.max(k, 0.02))}`,
    ),
    frames("board", LOOP, lifts, low),
  ];
}

export const motion = () =>
  write("volley-motion.mjs", LOOP, START, () => [
    ...names.flatMap(player),
    ...rest(),
    ...ball(),
    ...judge(),
  ]);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion());
