/**
 * Writes the movement of a Da Nang scene as keyframes. The paths, the light and
 * the shadows are counted in features/city/da-nang/*-path.ts.
 *
 * Run: node art/motion.mjs evening > features/city/da-nang/evening-motion.css
 */
import { pathToFileURL } from "node:url";
import * as camera from "../features/city/da-nang/camera.ts";
import * as lamplight from "../features/city/da-nang/lamplight.ts";
import * as day from "../features/city/da-nang/day-path.ts";
import * as evening from "../features/city/da-nang/evening-path.ts";
import * as golden from "../features/city/da-nang/golden-path.ts";
import * as late from "../features/city/da-nang/late-path.ts";
import * as night from "../features/city/da-nang/night-path.ts";
import * as predawn from "../features/city/da-nang/predawn-path.ts";
import * as sunrise from "../features/city/da-nang/sunrise-path.ts";
import * as breakfast from "./breakfast.mjs";
import * as steps from "./cat.mjs";
import * as dance from "./dance.mjs";
import * as fans from "./fans.mjs";
import * as game from "./shuttle.mjs";
import * as sweeping from "./sweeping.mjs";

const { lamps } = lamplight;
const { smooth } = camera;
const round = (v, digits = 3) => String(+v.toFixed(digits));

/** Keeps only the moments a straight line between neighbours cannot replace. */
function thin(rows, slack) {
  if (rows.length < 3) return rows;
  const [a, b] = [rows[0], rows.at(-1)];
  let worst = 0;
  let at = 0;
  rows.forEach((row, i) => {
    const k = (row[0] - a[0]) / (b[0] - a[0]);
    slack.forEach((s, j) => {
      const off = Math.abs(row[j + 1] - a[j + 1] - k * (b[j + 1] - a[j + 1]));
      if (off / s > worst) [worst, at] = [off / s, i];
    });
  });
  if (worst <= 1) return [a, b];
  return [
    ...thin(rows.slice(0, at + 1), slack).slice(0, -1),
    ...thin(rows.slice(at), slack),
  ];
}

/** Follows row(t) through spans of time. Between two spans it jumps, unseen. */
function follow(spans, row, slack, step = 0.25) {
  return spans.flatMap(([from, to], i) => {
    const start = i ? from + 0.01 : from;
    const count = Math.max(1, Math.round((to - start) / step));
    const rows = Array.from({ length: count + 1 }, (_, k) => {
      const t = start + ((to - start) * k) / count;
      return [t, ...row(t)];
    });
    return thin(rows, slack);
  });
}

/** Angles go the short way: 170 is followed by 190 and not by -170. */
function unwound(rows) {
  rows.forEach((row, i) => {
    for (let j = 1; i && j < row.length; j++)
      row[j] += 360 * Math.round((rows[i - 1][j] - row[j]) / 360);
  });
  return rows;
}

/** Several looks of one thing: those of the same moment get into one frame. */
function together(rows) {
  const moments = new Map();
  for (const [t, text] of rows)
    moments.set(t, [...(moments.get(t) ?? []), text]);
  return [...moments]
    .sort(([a], [b]) => a - b)
    .map(([t, texts]) => [t, texts.join(" ")]);
}

const frames = (name, loop, rows, print, digits = 3) =>
  `@keyframes ${name} {\n${rows
    .map(
      ([t, ...v]) => `  ${round((t / loop) * 100, digits)}% { ${print(...v)} }`,
    )
    .join("\n")}\n}`;

const posed = (shift, size) =>
  `transform: translateX(${round(shift, 2)}%) scale(${round(size, 4)});`;
const casted = (turn, wide, long) =>
  `transform: rotate(${round(turn, 1)}deg) scale(${round(wide)}, ${round(long)});`;
const faded = (dark) => `opacity: ${round(dark)};`;
const turned = (v) => `transform: rotate(${v}deg);`;
const moved = (v) => `transform: ${v};`;

const walk = (name, loop, spans, place) =>
  frames(
    name,
    loop,
    follow(
      spans,
      (t) => {
        const { shift, size } = camera.pose(place(t));
        return [shift, size];
      },
      [0.12, 0.004],
    ),
    posed,
  );

const casts = (name, loop, spans, shadow, loose = 1) => {
  const rows = follow(
    spans,
    (t) => {
      const s = shadow(t);
      return [s.turn, s.wide, s.long, s.dark];
    },
    [1.5, 0.03, 0.04, 0.015].map((v) => v * loose),
  );
  return [
    frames(`cast-${name}`, loop, rows, casted),
    frames(`dark-${name}`, loop, rows, (...v) => faded(v[3])),
  ];
};

/** One shadow serves the first and the last lamp: the second hides the switch. */
const byLamps = (
  name,
  loop,
  spans,
  place,
  swap,
  loose,
  shadow = lamplight.shadow,
) => {
  const from = (lamp) => (t) => shadow(place(t), lamp);
  const half = spans.flatMap(([a, b]) =>
    a < swap && swap < b
      ? [
          [a, swap],
          [swap, b],
        ]
      : [[a, b]],
  );
  const other = (t) => {
    const early = place(t).z < lamps[1].z;
    return from(lamps[early ? 0 : 2])(t);
  };
  return [
    ...casts(`${name}-a`, loop, half, other, loose),
    ...casts(`${name}-b`, loop, spans, from(lamps[1]), loose),
  ];
};

/** Rests, and in every window goes through the beats one after another. */
function gesture(name, loop, windows, rest, beats, step, lead, print = turned) {
  const rows = [[0, rest]];
  for (const [from, to, own = beats] of windows) {
    rows.push([from, rest]);
    let beat = 0;
    for (let t = from + lead; t <= to - lead + 0.001; t += step)
      rows.push([t, own[beat++ % own.length]]);
    rows.push([to, rest]);
  }
  return frames(name, loop, [...rows, [loop, rest]], print);
}

/** Holds one value inside the windows and another outside them. */
function hold(name, loop, windows, inside, outside, speed, print = moved) {
  const rows = [];
  for (const [from, to] of windows) {
    if (from > 0) rows.push([from, outside], [from + speed, inside]);
    else rows.push([0, inside]);
    rows.push([to, inside], [to + speed, outside]);
  }
  if (rows[0][0] > 0) rows.unshift([0, outside]);
  return frames(name, loop, [...rows, [loop, outside]], print);
}
/** Seen only inside the windows, without a fade. */
const seen = (name, loop, windows, inside = true) =>
  hold(name, loop, windows, +inside, +!inside, 0.01, faded);

const still = (selector, { shift, size }, light) =>
  `${selector} { --light: ${round(light, 2)}; ${posed(shift, size)} }`;
const stillCast = (selector, s) =>
  `${selector} { opacity: ${round(s.dark)}; }\n${selector} .cast { ${casted(s.turn, s.wide, s.long)} }`;

const LAUGH = [
  "translateY(0px) rotate(0deg)",
  ["translateY(-1.6px) rotate(-5deg)", "translateY(0.6px) rotate(-2deg)"],
];

/** Two bones, each with its angle and its length in the picture. */
const upper = (u, a) =>
  moved(`rotate(${round(u, 1)}deg) scaleY(${round(a, 2)})`);
const fore = (a, f, b) =>
  moved(
    `scaleY(${round(1 / round(a, 2), 2)}) rotate(${round(f, 1)}deg) scaleY(${round(b, 2)})`,
  );

/** The picture has the support of the bridge, so behind it there is a hole. */
const passage = (name) => {
  const { x, width, foot } = day.PIER;
  const [x0, x1, y0, y1] = [
    x / 8.8,
    (x + width) / 8.8,
    208 / 3.84,
    foot / 3.84,
  ].map((v) => `${round(v, 2)}%`);
  return `.${name} .passage { clip-path: polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${x0} ${y0}, ${x1} ${y0}, ${x1} ${y1}, ${x0} ${y1}, ${x0} ${y0}); }`;
};

const scenes = {
  evening() {
    const { LOOP, GONE, MEET, EARLY, CAT_LOOP, RUN, RUN_TIME } = evening;
    const { place, waits, whenAt, catPlace, TROTS } = evening;
    const beside = (t) => {
      const p = waits(t);
      return { x: p.x - 33 * camera.UNIT, z: p.z };
    };
    const pair = [
      [0, GONE],
      [GONE, LOOP],
    ];
    const early = [
      [0, EARLY],
      [EARLY, LOOP],
    ];
    const start = (t) => place(t > GONE ? 0 : t);
    const swap = whenAt(lamps[1].z);
    // Near every lamp one friend talks with the hands and two laugh.
    const talks = [
      MEET + 0.6,
      whenAt(lamps[1].z) - 3.4,
      whenAt(lamps[2].z) - 3.2,
    ].map((from) => [from, from + 6.8]);
    const tell = (name, rest, beats, lead) =>
      gesture(name, LOOP, talks, rest, beats, 0.7, lead);
    // The cat laid on the ground: x and y there for a unit of her height. A very
    // flat shadow is not read as a cat, so it is never thinner than that.
    const laid = (t) => {
      const { ground } = catPlace(t);
      const drop = lamplight.fall(ground, lamps[0], camera.CAT);
      const high = camera.CAT * camera.near(ground.z);
      const { dark } = lamplight.shadow(ground, lamps[0]);
      const long = 0.95 * Math.tanh(drop.x / high / 0.95);
      return [-long, -Math.max(0.36, drop.y / high), 0.8 * dark];
    };
    const dashes = (t) => {
      const { x, y, size } = catPlace(t);
      return [x, y, size];
    };
    const dashed = (x, y, size) =>
      moved(
        `translate(${round(x, 1)}px, ${round(y, 1)}px) scale(${round(size)})`,
      );
    const castCat = (x, y, dark) =>
      `${moved(`matrix(1, 0, ${round(x, 2)}, ${round(y, 2)}, 0, 0)`)} ${faded(dark)}`;
    const { TROT, HIPS, leg, foot, bounce } = steps;
    const cycle = TROT.stride / TROTS;
    const whole = [[0, cycle]];
    const calmLeg = (name) => leg(name, { x: 0, up: 0 });
    const legs = Object.keys(HIPS).flatMap((name) => {
      const at = (t) => {
        const way = t * TROTS;
        return leg(name, foot(TROT, name, way), bounce(way));
      };
      const rows = follow(whole, at, [1.2, 1.6], cycle / 60);
      const [upper, lower] = calmLeg(name);
      return [
        `.evening .haunch.${name} { ${turned(round(upper, 1))} }`,
        `.evening .shank.${name} { ${turned(round(lower, 1))} }`,
        frames(`haunch-${name}`, cycle, rows, (a) => turned(round(a, 1)), 1),
        frames(`shank-${name}`, cycle, rows, (_, b) => turned(round(b, 1)), 1),
      ];
    });
    const run = [
      [0, RUN],
      [RUN, RUN + RUN_TIME],
      [RUN + RUN_TIME, CAT_LOOP],
    ];
    const calm = MEET + 1.4;
    const lampA = (p) => lamplight.shadow(p, lamps[0]);
    return [
      still(".da-nang .pair", camera.pose(place(calm)), 0.95),
      still(".da-nang .waits", camera.pose(waits(calm)), 0.95),
      stillCast(".pair .casts.a", lampA(place(calm))),
      stillCast(".waits .casts.a", lampA(beside(calm))),
      ".evening .casts.b { opacity: 0; }",
      walk("away", LOOP, pair, start),
      walk("wait", LOOP, early, waits),
      ...byLamps("pair", LOOP, pair, start, swap),
      ...byLamps("waits", LOOP, early, beside, swap),
      gesture("hail", LOOP, [[3.4, 8]], -4, [-150], 2.6, 1),
      gesture("hail-hand", LOOP, [[3.4, 8]], 0, [-34, 6], 0.5, 1),
      seen("alone", LOOP, [[0, MEET - 0.4]]),
      seen("together", LOOP, [[0, MEET - 0.4]], false),
      tell("tell-left", 4, [20, 10], 0.75),
      tell("tell-left-hand", 0, [142, 128], 0.75),
      tell("tell-right", -4, [-74, -48], 0.9),
      tell("tell-right-hand", 0, [-88, -38], 0.9),
      gesture("laugh", LOOP, talks, ...LAUGH, 0.4, 1.1, moved),
      `.evening { --trot: ${round(cycle, 4)}s; }`,
      `.evening .runner { --light: 0.6; ${dashed(...dashes(RUN + 2.6))} }`,
      `.evening .cat-cast { ${castCat(...laid(RUN + 2.6))} }`,
      frames(
        "dash",
        CAT_LOOP,
        follow(run, dashes, [0.5, 0.4, 0.004], 0.05),
        dashed,
      ),
      frames(
        "cat-cast",
        CAT_LOOP,
        follow(run, laid, [0.04, 0.02, 0.03], 0.05),
        castCat,
      ),
      frames(
        "trot-body",
        cycle,
        follow(whole, (t) => [bounce(t * TROTS)], [0.12], cycle / 60),
        (y) => moved(`translateY(${round(y, 2)}px)`),
        1,
      ),
      ...legs,
    ];
  },

  day() {
    const { LOOP, COME, SIT, RISE, GONE, TURNS, place, shadow } = day;
    const spans = [
      [0, GONE],
      [GONE, LOOP],
    ];
    // He turns past his friends, and later looks at them while they talk. The head
    // goes first, then the shoulders, and the feet step around under them.
    const turn = (k) => COME + TURNS * k;
    const LOOKS = turn(0.27);
    const [SIDE, AWAY] = [turn(0.46), turn(0.7)];
    const aside = [
      [LOOKS, turn(0.8)],
      [SIT + 1.6, RISE - 1.4],
    ];
    /** One foot at a time: from place to place, lifted on the way. */
    const feet = (name, start, steps) =>
      frames(
        name,
        LOOP,
        [
          [0, start, 1],
          ...steps.flatMap(([k, to], i) => {
            const from = i ? steps[i - 1][1] : start;
            return [
              [turn(k), from, 1],
              [turn(k + 0.1), (from + to) / 2, 0.87],
              [turn(k + 0.2), to, 1],
            ];
          }),
          [GONE, steps.at(-1)[1], 1],
          [GONE + 0.01, start, 1],
          [LOOP, start, 1],
        ],
        (x, tall) =>
          `transform: translate(${round(x, 1)}px, -41px) scaleY(${tall});`,
      );
    /** Bends forward in the hips, away from the viewer, to keep the balance. */
    const bows = (from) => [
      [from, 0, 1],
      [from + 0.4 * SITS, 0, 0.93],
      [from + SITS, 0, 1],
    ];
    const { SITS } = camera;
    const here = [[SIT - 0.6, RISE - 1.3]];
    const greet = [COME - 8, COME - 3.4];
    const look = [
      [COME - 9, SIT + 0.6],
      [RISE + 0.6, RISE + 9],
    ];
    // The hand rests in the lap, hidden by the back. To drink, the arm goes away
    // from the viewer: the bones look shorter, the elbow folds only one way.
    const SIPS = 1.3;
    const sip = (name, side, from) => {
      const windows = from.map((t) => [t, t + 3.4 + SIPS]);
      const bend = (part, print) =>
        hold(
          part,
          LOOP,
          windows,
          print(35.5, -208, 0.72, 0.58, 15),
          print(4, -95, 1, 1, 0),
          SIPS,
        );
      const turned = (v) => `rotate(${round(v * side, 1)}deg)`;
      const long = (v) => `scaleY(${round(v, 2)})`;
      return [
        bend(name, (upper, fore, a) => `${turned(upper)} ${long(a)}`),
        bend(
          `${name}-hand`,
          (upper, fore, a, b) => `${long(1 / a)} ${turned(fore)} ${long(b)}`,
        ),
        // The coffee stays level, the straw leans to the lips.
        bend(
          `${name}-cup`,
          (upper, fore, a, b, tilt) =>
            `translateY(16.5px) ${long(1 / b)} ${turned(tilt - upper - fore)} scaleX(${side})`,
        ),
      ];
    };
    const laughs = [
      [12, 16],
      [SIT + 5.4, SIT + 9.4],
      [SIT + 27, SIT + 31],
      [GONE - 14, GONE - 10],
    ];
    const answers = (up, talk) => [
      [greet[0] + 1.2, greet[1] + 0.6, up],
      [SIT + 3, SIT + 8.6, talk],
      [SIT + 24, SIT + 30, talk],
    ];
    const s = shadow(place(COME - 12));
    const { FLOCK, gull, gulls } = day;
    const drawn = ({ x, y, size }) => [x, y, (FLOCK.SPAN * size) / 28];
    const flown = (x, y, size) =>
      moved(
        `translate(${round(x, 1)}px, ${round(y, 1)}px) scale(${round(size)})`,
      );
    return [
      passage("day"),
      `.da-nang.day { --flock: ${FLOCK.LOOP}s; --flock-from: -${FLOCK.START}s; }`,
      ...gulls.flatMap((i) => [
        `.day .g${i} { ${flown(...drawn(gull(i, 5)))} }`,
        frames(
          `gull-${i}`,
          FLOCK.LOOP,
          [
            ...follow(
              [[0, FLOCK.GONE]],
              (t) => drawn(gull(i, t)),
              [0.6, 0.6, 0.02],
            ),
            [FLOCK.LOOP, ...drawn(gull(i, FLOCK.GONE))],
          ],
          flown,
        ),
      ]),
      still(".da-nang .guest", camera.pose(place(COME - 5)), 1),
      stillCast(".guest .casts", s),
      walk("comes-and-goes", LOOP, spans, place),
      ...casts("guest", LOOP, spans, (t) => shadow(place(t))),
      // From the face through the side to the back, then he sits down.
      ...[
        [
          "front",
          [
            [0, 1, 1],
            [LOOKS, 1, 1],
            [SIDE, 0.7, 1],
            [SIDE + 0.01, 0.7, 0],
            [GONE, 0.7, 0],
            [GONE + 0.01, 1, 1],
            [LOOP, 1, 1],
          ],
        ],
        [
          "side",
          [
            [0, 1.08, 0],
            [SIDE, 1.08, 0],
            [SIDE + 0.01, 1.08, 1],
            [(SIDE + AWAY) / 2, 1, 1],
            [AWAY, 1.08, 1],
            [AWAY + 0.01, 1.08, 0],
            [LOOP, 1.08, 0],
          ],
        ],
        [
          "back",
          [
            [0, 0.7, 0],
            [AWAY, 0.7, 0],
            [AWAY + 0.01, 0.7, 1],
            [turn(1), 1, 1],
            [GONE, 1, 1],
            [GONE + 0.01, 0.7, 0],
            [LOOP, 0.7, 0],
          ],
        ],
      ].map(([name, rows]) =>
        frames(
          name,
          LOOP,
          rows,
          (x, o) => `transform: scaleX(${x}); opacity: ${o};`,
        ),
      ),
      // The eyes slide to the friends before the head is in profile.
      frames(
        "glance",
        LOOP,
        [
          [0, 0],
          [turn(0.05), 0],
          [LOOKS, -3.4],
          [GONE, -3.4],
          [GONE + 0.01, 0],
          [LOOP, 0],
        ],
        (x) => `transform: translateX(${x}px);`,
      ),
      seen("meets", LOOP, [[LOOKS, GONE]], false),
      // The pack comes out from behind the shoulder and goes round to the back.
      frames(
        "slung",
        LOOP,
        [
          [0, -6],
          [SIDE, -6],
          [(SIDE + AWAY) / 2, 0],
          [AWAY, -6],
          [LOOP, -6],
        ],
        (x) => `transform: translateX(${x}px);`,
      ),
      // The left foot gets to the other side in front of the right one.
      feet("foot-b", 4.2, [
        [0.12, 1.4],
        [0.56, -4.2],
      ]),
      feet("foot-a", -4.2, [
        [0.34, -1.6],
        [0.78, 4.2],
      ]),
      frames(
        "bows",
        LOOP,
        [
          [0, 0, 1],
          ...[0.12, 0.34, 0.56, 0.78].flatMap((k) => [
            [turn(k), 0, 1],
            [turn(k + 0.1), -0.9, 1],
            [turn(k + 0.2), 0, 1],
          ]),
          ...bows(SIT - 0.6),
          ...bows(RISE - 1.3),
          [LOOP, 0, 1],
        ],
        (y, tall) =>
          `transform: translateY(${round(y - 39, 1)}px) scaleY(${tall}) translateY(39px);`,
      ),
      hold("sit", LOOP, here, "translateY(17px)", "translateY(0px)", SITS),
      hold("bend", LOOP, here, "scaleY(0.58)", "scaleY(1)", SITS),
      hold(
        "room-first",
        LOOP,
        [[COME - 5, RISE + 6]],
        "translateX(-15.7px)",
        "translateX(0px)",
        1,
      ),
      hold(
        "room-second",
        LOOP,
        [[COME - 4.1, RISE + 5]],
        "translateX(-16.5px)",
        "translateX(0px)",
        1,
      ),
      gesture("hail", LOOP, [greet], 4, [148], 2.6, 1),
      gesture("hail-hand", LOOP, [greet], 0, [36, 4], 0.5, 1),
      gesture(
        "tells",
        LOOP,
        answers([-142, -142], [-24, -12]),
        -4,
        [],
        0.6,
        1.2,
      ),
      gesture(
        "tells-hand",
        LOOP,
        answers([-38, -4], [-126, -98]),
        60,
        [],
        0.6,
        1.2,
      ),
      seen("ahead", LOOP, look),
      seen("aside", LOOP, look, false),
      seen("to-first", LOOP, [[COME - 9, RISE + 9]], false),
      seen("to-guest", LOOP, [[SIT + 0.6, RISE + 0.6]]),
      seen("guest-ahead", LOOP, [
        [aside[0][1], aside[1][0]],
        [aside[1][1], GONE],
      ]),
      seen("guest-aside", LOOP, aside),
      ...sip("sip-right", -1, [5, 27, SIT + 14, SIT + 36, RISE + 16]),
      ...sip("sip-left", 1, [18, RISE + 27]),
      ...sip("sip-guest", 1, [SIT + 10, SIT + 19.5, SIT + 33]),
      gesture("laugh", LOOP, laughs, ...LAUGH, 0.4, 1.1, moved),
      gesture(
        "nods",
        LOOP,
        [[SIT - 0.4, SIT + 5]],
        "rotate(0deg)",
        ["translateY(-3px) rotate(7deg)"],
        1.5,
        1,
        moved,
      ),
    ];
  },

  night() {
    const { LOOP, GONE, REST, BACK, SIT, RISE, BEAT, SWING, place } = night;
    const spans = [
      [0, REST],
      [REST, BACK],
      [BACK, GONE],
      [GONE, LOOP],
    ];
    // Coming, she passes the second lamp.
    const swap = Array.from({ length: 1000 }, (_, i) => i / 10).find(
      (t) => place(t).z < lamps[1].z,
    );
    const { SITS } = camera;
    const resting = [[REST, BACK]];
    const { CAT, PETS } = night;
    /** The cat's own time: she is on her paws from the first step on. */
    const keeper = () => {
      const { waits, lies, y, size, comes, settles, rises, sits, takes } = CAT;
      const at = steps.stay({
        comes,
        lies: settles,
        rises,
        takes,
        way: (waits - lies) / size,
      });
      const own = [
        [0, comes - 0.3],
        [comes - 0.3, sits],
        [sits, LOOP],
      ];
      const one = (name, take, slack, print, step = 0.04) =>
        frames(
          name,
          LOOP,
          follow(own, (t) => take(at(t), t), slack, step),
          print,
          3,
        );
      const still = at(0);
      const degrees = (v) => turned(round(v, 1));
      // With every stroke she pushes the head a little up against the hand.
      const nods = (_, t) => {
        const on = smooth(PETS.from, PETS.from + 0.6, t);
        const off = smooth(PETS.to, PETS.to + 0.6, t);
        const wave = Math.cos((2 * Math.PI * (t - PETS.from)) / PETS.stroke);
        return [-(on - off) * (3.5 + 3.5 * wave)];
      };
      return [
        ...Object.entries(still.legs).flatMap(([name, [upper, lower]]) => [
          `.night .haunch.${name} { ${degrees(upper)} }`,
          `.night .shank.${name} { ${degrees(lower)} }`,
          one(`haunch-${name}`, (c) => [c.legs[name][0]], [1.2], degrees),
          one(`shank-${name}`, (c) => [c.legs[name][1]], [1.6], degrees),
        ]),
        one(
          "keeper",
          (c, t) => [night.catAt(t, c.step * size)],
          [0.12],
          (x) => moved(`translate(${round(x, 2)}px, ${y}px)`),
        ),
        one(
          "cat-body",
          (c) => [c.drop],
          [0.15],
          (d) => moved(`translateY(${round(d, 2)}px)`),
        ),
        one("cat-tail", (c) => [c.tail], [1.5], degrees),
        one("cat-head", nods, [0.3], degrees, 0.1),
        hold("cat-lids", LOOP, [[PETS.from, PETS.to]], 1, 0, 0.3, faded),
        seen("cat-walks", LOOP, [own[1]]),
        seen("cat-sits", LOOP, [own[1]], false),
      ];
    };
    const calm = 50 * BEAT + SWING / 2;

    // One beat of the work, and the same parts while she rests.
    const degrees = (v) => turned(round(v, 1));
    const put = (x, y) =>
      moved(`translate(${round(x, 1)}px, ${round(y, 1)}px)`);
    const skewed = (v) => moved(`skewX(${round(v, 1)}deg)`);
    const parts = [
      ["broom", (w) => [w.head.x, w.head.y], put, [0.4, 0.4]],
      ["handle", (w) => [w.tilt], degrees, [0.8]],
      ["twigs", (w) => [w.twigs], skewed, [2.5]],
      ["left", (w) => [w.left[0]], degrees, [2.5]],
      ["left-hand", (w) => [w.left[1]], degrees, [2.5]],
      ["right", (w) => [w.right[0]], degrees, [2.5]],
      ["right-hand", (w) => [w.right[1]], degrees, [2.5]],
    ];
    /** Swings by turns from two sides, or always from one when she leaves. */
    const work = (group, beats) => {
      const at = (t) => {
        const side = beats[Math.min(beats.length - 1, Math.floor(t / BEAT))];
        const next = beats.length > 1 ? -side : side;
        return sweeping.swing(t % BEAT, side, next);
      };
      const parted = beats.flatMap((_, i) => [
        [i * BEAT, i * BEAT + SWING],
        [i * BEAT + SWING, (i + 1) * BEAT - 1e-6],
      ]);
      return parts.flatMap(([name, take, print, slack]) => [
        `.night .${group} .${name.replace("-hand", " .hand")} { ${print(...take(sweeping.swing(SWING / 2)))} }`,
        frames(
          `${group}-${name}`,
          beats.length * BEAT,
          unwound(follow(parted, (t) => take(at(t)), slack, 0.05)),
          print,
        ),
      ]);
    };
    const pause = parts.map(([name, take, print, slack]) =>
      frames(
        `rest-${name}`,
        LOOP,
        unwound([
          [0, ...take(sweeping.rest(REST))],
          ...follow([[REST, BACK]], (t) => take(sweeping.rest(t)), slack, 0.1),
          [LOOP, ...take(sweeping.rest(BACK))],
        ]),
        print,
      ),
    );
    const lifted = "translateY(-1.6px) scaleY(0.86)";
    const tread = (name, windows) =>
      gesture(
        name,
        LOOP,
        windows,
        "scaleY(1)",
        [lifted, "scaleY(1)"],
        0.3,
        0.1,
        moved,
      );
    const step = (name, at) =>
      frames(
        name,
        BEAT,
        [
          [0, "scaleY(1)"],
          [at, "scaleY(1)"],
          [at + 0.2, lifted],
          [at + 0.4, "scaleY(1)"],
          [BEAT, "scaleY(1)"],
        ],
        moved,
      );

    // The place of a leaf changes often, its turn and size do not, so they belong
    // to two elements, and each has only its own moments.
    const at = ({ x, y }) =>
      `transform: translate(${round(x, 1)}px, ${round(y, 1)}px);`;
    const look = ({ size, flat, angle }) =>
      `transform: scale(${round(size, 2)}, ${round(size * flat, 2)}) rotate(${round(angle, 0)}deg);`;
    const shine = ({ lit }) => `opacity: ${round(lit, 2)};`;
    const SLIDES = " animation-timing-function: ease-out;";

    /** With the heap a leaf leaves the picture, and falls into it again from above. */
    const litter = ({ i, fall, spot, pushes }) => {
      const places = [];
      const looks = [];
      const first = sweeping.lying(spot, pushes[0].angle);
      let { lit, size } = first;
      // Pushed by the broom, it slides and stops, and lies until the next push.
      for (const { from, to, a, b, angle, turned: after } of pushes) {
        const before = sweeping.lying(a, angle);
        const then = sweeping.lying(b, after);
        if (Math.hypot(then.x - before.x, then.y - before.y) < 0.7) continue;
        places.push([from, at(before) + SLIDES], [to, at(then)]);
        // Far away only the size can be noticed.
        if (b.z < 1700 || Math.abs(then.size - size) > 0.05) {
          looks.push(
            [from, look({ ...before, size }) + SLIDES],
            [to, look(then)],
          );
          ({ size } = then);
        }
        if (Math.abs(then.lit - lit) > 0.12) {
          places.push([from, shine({ lit })], [to, shine(then)]);
          ({ lit } = then);
        }
      }
      const { SWEPT } = sweeping;
      const top = fall.at(fall.from);
      places.push(
        [SWEPT - 0.05, shine({ lit })],
        [SWEPT, "opacity: 0;"],
        [fall.from - 0.05, `${at(top)} opacity: 0;`],
      );
      const air = (take, slack) =>
        follow([[fall.from, fall.down]], (t) => take(fall.at(t)), slack, 0.05);
      for (const [t, x, y] of air(({ x, y }) => [x, y], [1, 1]))
        places.push([t, at({ x, y })]);
      for (const [t, v] of air((leaf) => [leaf.lit], [0.12]))
        places.push([t, shine({ lit: v })]);
      for (const [t, size, flat, angle] of air(
        (leaf) => [leaf.size, leaf.flat, leaf.angle],
        [0.05, 0.12, 9],
      ))
        looks.push([t, look({ size, flat, angle })]);
      // How it is at the seam of the loop: on the ground, in the air or away.
      const seam =
        fall.down <= LOOP ? first : fall.at(Math.max(LOOP, fall.from));
      const light = fall.from > LOOP ? "opacity: 0;" : shine(seam);
      const looped = (name, rows, edge) => {
        const all = rows.map(([t, text]) => [t > LOOP ? t - LOOP : t, text]);
        const whole = together([[0, edge], ...all, [LOOP, edge]]);
        return frames(name, LOOP, whole, (text) => text, 2);
      };
      return [
        looped(`leaf-${i}`, places, `${at(seam)} ${light}`),
        looped(`turn-${i}`, looks, look(seam)),
      ];
    };
    const { BENCH } = night;
    const spot = (x, height, z) => {
      const { x: left, y } = camera.above({ x, z }, height);
      return `${round(left / 8.8, 2)}% ${round(y / 3.84, 2)}%`;
    };
    // The seat, its front side and two legs, as art/da-nang.mjs draws them.
    const { left, right, front, back, high } = BENCH;
    const foot = (x) => [
      spot(x + 16, 20, front),
      spot(x + 16, 0, front + 4),
      spot(x, 0, front + 4),
      spot(x, 20, front),
    ];
    const bench = [
      spot(left, high, back),
      spot(right, high, back),
      spot(right, high, front),
      spot(right, 20, front),
      ...foot(16),
      ...foot(-94),
      spot(left, 20, front),
      spot(left, high, front),
    ];
    return [
      `.night { --beat: ${BEAT}s; }`,
      `.night .bench { clip-path: polygon(${bench.join(", ")}); }`,
      still(
        ".da-nang :is(.sweeper, .umbra)",
        camera.pose(place(calm)),
        lamplight.light(place(calm), true),
      ),
      stillCast(".umbra .casts.a", lamplight.shadow(place(calm), lamps[0])),
      ".night .casts.b { opacity: 0; }",
      frames(
        "works",
        LOOP,
        follow(
          spans,
          (t) => {
            const { shift, size } = camera.pose(place(t));
            return [shift, size];
          },
          [0.14, 0.008],
          0.1,
        ),
        posed,
      ),
      ...byLamps("sweeper", LOOP, spans, place, swap, 2.5),
      ...work("sweeps", [1, -1]),
      ...work("away", [1]),
      ...pause,
      step("step-a", SWING - 0.05),
      step("step-b", SWING + 0.35),
      tread("walk-a", [
        [REST, REST + 0.6],
        [RISE, RISE + 0.6],
      ]),
      tread("walk-b", [
        [REST + 0.6, SIT],
        [RISE + 0.6, BACK],
      ]),
      hold(
        "sit",
        LOOP,
        [[SIT, RISE - SITS]],
        "translateY(15px)",
        "translateY(0px)",
        SITS,
      ),
      hold(
        "bend",
        LOOP,
        [[SIT, RISE - SITS]],
        "scaleY(0.63)",
        "scaleY(1)",
        SITS,
      ),
      seen("idles", LOOP, resting),
      seen("busy", LOOP, resting, false),
      seen("sweeps", LOOP, [[REST, LOOP - 0.1]], false),
      seen("away", LOOP, [[BACK, LOOP - 0.1]]),
      // The cat gets up, comes closer and lies down; later she goes back.
      ...keeper(),
      frames(
        "rest-fingers",
        LOOP,
        follow(
          [
            [0, REST],
            [REST, BACK],
            [BACK, LOOP],
          ],
          (t) => sweeping.rest(Math.min(BACK, Math.max(REST, t))).fingers,
          [2, 0.03],
          0.1,
        ),
        (a, long) =>
          moved(`rotate(${round(a, 1)}deg) scaleY(${round(long, 2)})`),
      ),
      ...sweeping.leaves.flatMap((one) => {
        const now = sweeping.leafAt(one, calm);
        return [
          `.night .l${one.i} { ${at(now)} ${shine(now)} }`,
          `.night .l${one.i} path { ${look(now)} }`,
          ...litter(one),
        ];
      }),
    ];
  },

  predawn() {
    const { LOOP, GONE, FIRST, WELCOME, JOIN, END, ROUND } = predawn;
    const { WAKES, STRETCH, names, place, light, shadow, walkers } = predawn;
    const calm = JOIN + 2 * ROUND + 3.9;
    const degrees = (v) => turned(round(v, 1));

    // The three do the same, a moment one after another; the newcomer is alone.
    const parts = [
      ["right", (b) => [b.right[0]], degrees, [1.4]],
      ["right-hand", (b) => [b.right[1]], degrees, [1.4]],
      ["left", (b) => [b.left[0]], degrees, [1.4]],
      ["left-hand", (b) => [b.left[1]], degrees, [1.4]],
      [
        "fan",
        (b) => [b.fan],
        (v) => moved(`translateY(16.5px) rotate(${round(v, 1)}deg)`),
        [2],
      ],
      [
        "torso",
        (b) => [b.weight, b.low],
        (x, y) =>
          moved(
            `translate(${round(x, 2)}px, ${round(y - 40, 2)}px) rotate(${round(x * 0.6, 2)}deg) translateY(40px)`,
          ),
        [0.2, 0.2],
      ],
      ...fans.BLADES.map((k) => [
        `blade${k + 2}`,
        (b) => [b.open],
        (v) =>
          moved(
            `rotate(${round(k * v, 1)}deg) scaleX(${round(Math.max(0.12, v / fans.BLADE), 2)})`,
          ),
        [1.5],
      ]),
    ];
    const stance = ({ x, skew, tall }) =>
      moved(
        `translateX(${round(x, 2)}px) skewX(${round(skew, 2)}deg) scaleY(${round(tall)})`,
      );
    const trains = (group, comes) => {
      const from = comes ? JOIN - 0.5 : FIRST - 1.7;
      const busy = [
        [0, from],
        [from, END + 3],
        [END + 3, LOOP],
      ];
      return [
        ...parts.map(([name, take, print, slack]) =>
          frames(
            `${group}-${name}`,
            LOOP,
            follow(busy, (t) => take(fans.pose(t, comes)), slack, 0.1),
            print,
          ),
        ),
        ...[
          ["foot-a", -1],
          ["foot-b", 1],
        ].map(([name, side]) =>
          frames(
            `${group}-${name}`,
            LOOP,
            follow(
              busy,
              (t) => Object.values(fans.foot(t, side, comes)),
              [0.15, 0.4, 0.008],
              0.1,
            ),
            (x, skew, tall) => stance({ x, skew, tall }),
          ),
        ),
      ];
    };
    const still4 = fans.pose(calm);

    // They look at each other, at the one who knows, and at the light of the dawn.
    const dawn = END + 1.4;
    const walks = END + 14;
    const heads = {
      lead: { right: [[dawn, END + 6.8]], left: [[walks + 3, walks + 7]] },
      far: {
        right: [[dawn + 0.4, END + 7.2]],
        left: [[walks + 0.4, walks + 6]],
      },
      near: {
        right: [[dawn + 0.2, END + 6.4]],
        left: [
          [WELCOME - 1.4, JOIN - 0.8],
          [walks, walks + 5.4],
        ],
      },
      guest: {
        right: [
          [WELCOME - 0.6, WELCOME + 1.9],
          [JOIN + 0.6, JOIN + 6.4],
          [JOIN + 8, JOIN + 13],
          [JOIN + ROUND + 1, JOIN + ROUND + 5],
          [dawn + 0.7, END + 5],
          [walks + 0.8, walks + 6.4],
        ],
        left: [],
      },
    };
    const nod = "translateY(0px)";
    const down = "translateY(2.2px)";
    const nods = (name, at) =>
      gesture(name, LOOP, at, nod, [down, nod], 0.45, 0.45, moved);

    const swapAt = (who) => {
      const { t } = walkers[who].find((_, i, all) => all[i].t > END + 5);
      let at = t;
      while (place(who, at).z < lamps[1].z) at += 0.1;
      return at;
    };
    const people = names.flatMap((who) => {
      const at = (t) => place(who, t);
      const spans = [
        [0, GONE],
        [GONE, LOOP],
      ];
      const start = (t) => at(t > GONE ? 0 : t);
      const { left, right } = heads[who];
      const looks = [...left, ...right].sort(([a], [b]) => a - b);
      return [
        still(`.da-nang .${who}`, camera.pose(at(calm)), light(at(calm))),
        stillCast(`.${who} .casts.a`, shadow(at(calm), lamps[0])),
        walk(who, LOOP, spans, start),
        ...byLamps(who, LOOP, spans, start, swapAt(who), 1.5, shadow),
        seen(`${who}-ahead`, LOOP, looks, false),
        seen(`${who}-right`, LOOP, right),
        ...(left.length ? [seen(`${who}-left`, LOOP, left)] : []),
      ];
    });

    // The cat: up, the fore paws far ahead one after another, the chest down.
    const [HIPS, LONG, LEG] = [12, 26, 18];
    const span = (a, b, t) => camera.smooth(WAKES + a, WAKES + b, t);
    const deep = (t) => 11.5 * span(1.4, 3, t) * (1 - span(4.6, 5.8, t));
    const chest = (t) => ({
      x: HIPS - Math.sqrt(LONG ** 2 - deep(t) ** 2),
      y: deep(t) - LEG,
    });
    const limb = (first) => (t) => {
      const { x, y } = chest(t);
      const ahead =
        span(1.1 + first, 1.8 + first, t) *
        (1 - span(4.7 + first, 5.4 + first, t));
      const paw = { x: HIPS - LONG - 13 * ahead, y: 0 };
      const long = Math.hypot(paw.x - x, paw.y - y);
      const angle = (Math.atan2(x - paw.x, paw.y - y) * 180) / Math.PI;
      return [x, y, angle, Math.min(1.06, long / LEG)];
    };
    const awake = [
      [0, WAKES],
      [WAKES, WAKES + STRETCH],
      [WAKES + STRETCH, LOOP],
    ];
    const wakes = [[WAKES, WAKES + STRETCH - 0.7]];
    const cat = [
      frames(
        "cat-back",
        LOOP,
        follow(
          awake,
          (t) => [(-Math.asin(deep(t) / LONG) * 180) / Math.PI],
          [0.8],
          0.1,
        ),
        (v) => moved(`translate(12px, -18px) rotate(${round(v, 1)}deg)`),
      ),
      ...[
        ["cat-limb-a", 0],
        ["cat-limb-b", 0.5],
      ].map(([name, first]) =>
        frames(
          name,
          LOOP,
          follow(awake, limb(first), [0.4, 0.4, 1.5, 0.03], 0.1),
          (x, y, angle, long) =>
            moved(
              `translate(${round(x, 1)}px, ${round(y, 1)}px) rotate(${round(angle, 1)}deg) scaleY(${round(long, 2)})`,
            ),
        ),
      ),
      frames(
        "cat-up",
        LOOP,
        [
          [0, 0.55, 0],
          [WAKES, 0.55, 0],
          [WAKES + 0.01, 0.55, 1],
          [WAKES + 0.9, 1, 1],
          [WAKES + STRETCH - 1.6, 1, 1],
          [WAKES + STRETCH - 0.7, 0.55, 1],
          [WAKES + STRETCH - 0.69, 0.55, 0],
          [LOOP, 0.55, 0],
        ],
        (tall, o) => `transform: scaleY(${tall}); opacity: ${o};`,
      ),
      seen("cat-sleeps", LOOP, wakes, false),
    ];
    return [
      ".predawn .casts.b { opacity: 0; }",
      ...parts.map(([name, take, print]) => {
        const at = name.startsWith("blade")
          ? `.${name}`
          : `.${name.replace("-hand", " .hand")}`;
        return `.predawn ${at} { ${print(...take(still4))} }`;
      }),
      `.predawn .foot-a { ${stance(fans.foot(calm, -1))} }`,
      `.predawn .foot-b { ${stance(fans.foot(calm, 1))} }`,
      ...people,
      ...trains("knows", false),
      ...trains("learns", true),
      nods("nods", [[WELCOME + 0.2, WELCOME + 1.1]]),
      nods("nods-back", [[WELCOME + 0.9, WELCOME + 1.8]]),
      ...cat,
    ];
  },

  late() {
    const { LOOP, STOP, TAKES, JOINS, LEAVE, GONE, FALLS } = late;
    const { names, place, light, shadow } = late;
    const { pieces, shuttle } = game;
    const calm = late.SERVES + 3.4;
    const all = [[0, LOOP]];
    const angle = (v) => `rotate(${round(v, 1)}deg)`;

    // CSS itself goes from pose to pose, slowly at both ends.
    const rest = (rows) => [
      ...(rows[0][0] > 0 ? [[0, ...rows[0].slice(1)]] : []),
      ...rows,
      ...(rows.at(-1)[0] < LOOP ? [[LOOP, ...rows.at(-1).slice(1)]] : []),
    ];
    const limb = (one, two, name, keys, [u, a, f, b]) => {
      const rows = rest(keys.map(([t, { angles }]) => [t, ...angles]));
      return [
        `.late .${one} { ${upper(u, a)} }`,
        `.late .${two} { ${fore(a, f, b)} }`,
        frames(name, LOOP, rows, (u, a) => upper(u, a), 2),
        frames(`${name}-end`, LOOP, rows, (_, a, f, b) => fore(a, f, b), 2),
      ];
    };

    /** Moments when somebody looks aside; a short look is no look. */
    const looks = (side) => {
      const found = [];
      for (let t = 0; t < LOOP; t += 0.05) {
        const { x } = { x: game.aside("guest", t) };
        const goes = t > LEAVE + 3.4 || t < STOP - 1.2;
        if (goes || side * x < 0.36) continue;
        const last = found.at(-1);
        if (last && t - last[1] < 0.35) last[1] = t;
        else found.push([t, t]);
      }
      return found.filter(([from, to]) => to - from > 0.3);
    };
    const [left, right] = [looks(-1), looks(1)];

    const people = names.flatMap((who) => {
      const at = (t) => place(who, t);
      const own = who === "guest";
      const spans = own
        ? [
            [0, LEAVE],
            [LEAVE, GONE],
            [GONE, LOOP],
          ]
        : all;
      const start = (t) => at(own && t > GONE ? 0 : t);
      const s = game.KICKS[who];
      const faces = { west: 1, east: -1 }[who];
      const head = follow(all, (t) => [game.nods(who, t)], [3], 0.05);
      const nod = (v) =>
        moved(
          faces ? angle(-faces * v) : `translateY(${round(-0.16 * v, 1)}px)`,
        );
      return [
        still(`.da-nang.late .${who}`, camera.pose(at(calm)), light(at(calm))),
        ...(own ? [] : [walk(who, LOOP, spans, start)]),
        stillCast(`.late .${who} .casts`, shadow(at(calm))),
        ...(own ? casts(who, LOOP, spans, (t) => shadow(start(t)), 1.5) : []),
        ...[
          ["left", -1],
          ["right", 1],
        ].flatMap(([hand, side]) =>
          limb(
            `${who} .${hand}`,
            `${who} .${hand} .hand`,
            `${who}-${hand}`,
            game.armPoses(who, side),
            game.arm(who, side, calm).angles,
          ),
        ),
        ...limb(
          `${who} .thigh`,
          `${who} .shin`,
          `${who}-leg`,
          game.legPoses(who),
          game.leg(who, calm).angles,
        ),
        `.late .${who} .leans { transform-origin: ${-4.2 * s}px 0; }`,
        frames(
          `${who}-leans`,
          LOOP,
          rest(game.leanings(who)),
          (v) => moved(angle(v)),
          2,
        ),
        `.late .${who} .head { ${nod(game.nods(who, calm))} }`,
        frames(`${who}-nods`, LOOP, head, nod),
      ];
    });

    // In front of the cat until she is beside the bench, later behind the far one.
    const [beside, passes] = [STOP - 0.8, LEAVE + 5];
    const guest = frames(
      "guest",
      LOOP,
      follow(
        [
          [0, beside],
          [beside, STOP],
          [STOP, LEAVE],
          [LEAVE, passes],
          [passes, GONE],
          [GONE, LOOP],
        ],
        (t) => {
          const { shift, size } = camera.pose(place("guest", t > GONE ? 0 : t));
          return [
            shift,
            size,
            t <= beside || t > GONE ? 7 : t > passes ? 0 : 4,
          ];
        },
        [0.08, 0.003, 0.5],
        0.1,
      ),
      (shift, size, z) => `${posed(shift, size)} z-index: ${z};`,
    );

    // Every flight is a curve: CSS gets its slopes at both ends of a piece.
    const curve = (key) => {
      const value = (t) => shuttle(t).spot[key];
      const rows = [];
      let end = 0;
      const plain = (from, to) =>
        rows.push(
          ...follow([[from, to]], (t) => [value(t)], [0.45], 0.02)
            .slice(0, -1)
            .map((row) => [...row, ""]),
        );
      const bent = (from, to) => {
        const [a, b] = [value(from + 1e-6), value(to - 1e-6)];
        const d = 0.004;
        const slope = (t, h) => (value(t + h) - value(t)) / h;
        const third = (to - from) / 3 / (b - a);
        const y1 = slope(from + 1e-6, d) * third;
        const y2 = 1 - slope(to - 1e-6, -d) * third;
        rows.push([
          from,
          a,
          Math.abs(b - a) < 0.6
            ? ""
            : ` animation-timing-function: cubic-bezier(0.33, ${round(y1, 2)}, 0.67, ${round(y2, 2)});`,
        ]);
      };
      for (const { from, to, flies } of pieces) {
        if (from > end) plain(end, from);
        end = Math.min(to, LOOP);
        if (!flies) plain(from, end);
        else if (key === "x") bent(from, to);
        else {
          // Up to the highest point and down from it.
          let top = from;
          for (let t = from; t < to; t += 0.005)
            if (value(t) < value(top)) top = t;
          if (top - from > 0.03) bent(from, top);
          if (to - top > 0.03) bent(Math.max(from, top), to);
        }
      }
      return [...rows, [LOOP, value(0), ""]];
    };
    const flown = (axis) => (v, ease) =>
      moved(`translate${axis}(${round(v, 1)}px)`) + ease;
    const turning = (a, size) => moved(`${angle(a)} scale(${round(size, 2)})`);
    const turns = unwound(
      follow(all, (t) => [game.tilt(t), shuttle(t).size], [11, 0.04], 0.02),
    );
    const sees = follow(
      all,
      (t) => {
        const { x, y } = game.watches(t);
        return [3.6 * x, 2.4 * y, 9 * x];
      },
      [0.9, 0.9, 4],
      0.05,
    );
    const looksOf = (x, y, a) =>
      moved(`translate(${round(x, 1)}px, ${round(y, 1)}px) ${angle(a)}`);
    const see = game.watches(calm);
    const gaze = follow(all, (t) => [2.8 * game.aside("far", t)], [0.6], 0.05);
    const pat = (name, rest, there, print = moved) =>
      frames(
        name,
        LOOP,
        [
          [0, rest],
          [FALLS + 0.5, rest],
          ...game.PATS.flatMap((T) => [
            [T - 0.3, there[0]],
            [T, there[1]],
            [T + 0.3, there[2]],
          ]),
          [game.PATS.at(-1) + 0.9, rest],
          [LOOP, rest],
        ],
        print,
      );
    const picks = follow(
      all,
      (t) => [game.sunk("guest", t), game.bends("guest", t)],
      [0.3, 0.8],
      0.05,
    );
    const both = [...left, ...right].sort(([a], [b]) => a - b);
    return [
      passage("late"),
      ...people,
      guest,
      frames("sinks", LOOP, picks, (v) =>
        moved(`translateY(${round(v, 1)}px)`),
      ),
      frames("knees", LOOP, picks, (v) =>
        moved(`scaleY(${round((41 - v) / 41, 3)})`),
      ),
      frames("bends", LOOP, picks, (_, v) => moved(angle(v))),
      `.late .shuttle { ${flown("X")(shuttle(calm).spot.x, "")} }`,
      `.late .rises { ${flown("Y")(shuttle(calm).spot.y, "")} }`,
      `.late .turns { ${turning(game.tilt(calm), shuttle(calm).size)} }`,
      frames("flies", LOOP, curve("x"), flown("X")),
      frames("rises", LOOP, curve("y"), flown("Y")),
      frames("turns", LOOP, turns, turning),
      // On the bench it is nearer than everyone.
      hold(
        "game",
        LOOP,
        [[late.STRAY + 0.35, JOINS - 0.2]],
        "z-index: 5;",
        "z-index: 2;",
        0.01,
        (v) => v,
      ),
      seen("ahead", LOOP, both, false),
      seen("looks-right", LOOP, right),
      seen("looks-left", LOOP, left),
      `.late .gaze { transform: translateX(${round(2.8 * game.aside("far", calm), 1)}px); }`,
      frames("gaze", LOOP, gaze, (v) => moved(`translateX(${round(v, 1)}px)`)),
      `.late .watches { ${looksOf(3.6 * see.x, 2.4 * see.y, 9 * see.x)} }`,
      frames("watches", LOOP, sees, looksOf),
      pat("reaches", "translate(-7px, -21px) rotate(12deg)", [
        "translate(-9px, -24px) rotate(96deg)",
        "translate(-12px, -21px) rotate(66deg)",
        "translate(-15px, -20px) rotate(70deg)",
      ]),
      pat("pats", "rotate(0deg)", [
        "rotate(-5deg)",
        "rotate(-10deg)",
        "rotate(-12deg)",
      ]),
    ];
  },

  golden() {
    const { LOOP, JOIN, STOP, LEAVE, GOES, PHRASE, BEAT } = golden;
    const { spots, names, place, light, shadow, crowds, enters, gone } = golden;
    const { STEPS, hips } = dance;
    // Everybody has the hands up.
    const calm = 10 * BEAT;
    const angle = (v) => `rotate(${round(v, 1)}deg)`;
    const steps = [[0, STEPS]];
    const both = [
      ["a", -1],
      ["b", 1],
    ];
    const hands = [
      ["left", -1],
      ["right", 1],
    ];
    const bones = ({ angles: [u, a, f, b] }) => [upper(u, a), fore(a, f, b)];
    /** Two bones from pose to pose: CSS itself goes slowly at both ends. */
    const limb = (name, loop, keys) => {
      const rows = keys.map(([t, pose]) => [t, ...bones(pose)]);
      return [
        frames(name, loop, rows, (u) => u, 2),
        frames(`${name}-end`, loop, rows, (_, f) => f, 2),
      ];
    };
    const posing = (selector, pose) => {
      const [u, f] = bones(pose);
      return [`${selector} { ${u} }`, `${selector} .hand { ${f} }`];
    };

    // The hips carry the legs and the body: one movement for every part.
    const carried = (x, y, text) =>
      text.replace(
        "transform:",
        `transform: translate(${round(x, 1)}px, ${round(y, 1)}px)`,
      );
    const lean = (t) => 3 * Math.sin((2 * Math.PI * t) / STEPS);
    const at = (t) => [hips(t).x, hips(t).sunk];
    const feet = both.flatMap(([side, s]) => {
      const rows = unwound(
        follow(
          steps,
          (t) => [...dance.leg(s, t).angles, ...at(t)],
          [1.2, 0.012, 1.8, 0.012, 0.25, 0.15],
          0.03,
        ),
      );
      const [u, f] = bones(dance.leg(s, calm));
      return [
        `.golden .thigh.${side} { ${carried(...at(calm), u)} }`,
        `.golden .thigh.${side} .shin { ${f} }`,
        frames(
          `thigh-${side}`,
          STEPS,
          rows,
          (u, a, _f, _b, x, y) => carried(x, y, upper(u, a)),
          2,
        ),
        frames(`shin-${side}`, STEPS, rows, (_, a, f, b) => fore(a, f, b), 2),
      ];
    });
    const trunk = (x, y, v) => carried(x, y, moved(angle(v)));

    const people = names.flatMap((who) => [
      still(
        `.da-nang.golden .${who}`,
        camera.pose(spots[who]),
        light(spots[who]),
      ),
      stillCast(`.golden .${who} .casts`, shadow(spots[who])),
      ...hands.flatMap(([hand, s]) => [
        ...posing(`.golden .${who} .${hand}`, dance.arm(who, s, calm)),
        ...limb(`${who}-${hand}`, dance.round(who), dance.armPoses(who, s)),
      ]),
    ]);

    const [left, right] = [dance.hangs(-1), dance.hangs(1)];
    const bye = dance.wave(LEAVE + 0.1, GOES + 0.7);
    const goodbye = [[0, right], ...bye, [LOOP, right]];
    // Who comes up is nearer or farther than the others, one after another.
    const layers = {
      copies: [
        [JOIN - 5.2, 7],
        [GOES + 4.6, 3],
        [LOOP, 0],
      ],
      granny: [
        [GOES + 4, 1],
        [GOES + 7.4, 3],
        [LOOP, 7],
      ],
      back: [
        [STOP - 2.8, 7],
        [GOES + 4.8, 3],
        [LOOP, 0],
      ],
    };
    const coming = crowds.flatMap(({ comes: who }) => {
      const at = (t) => place(who, t);
      const from = Math.max(0, enters(who));
      const cuts = [
        0,
        STOP,
        GOES,
        gone(who),
        LOOP,
        ...(from > 0 ? [from] : []),
        ...layers[who].slice(0, -1).map(([t]) => t),
      ].sort((a, b) => a - b);
      const spans = cuts.slice(1).map((t, i) => [cuts[i], t]);
      // Unseen from the end of the loop to the next coming. Who comes from afar
      // stays behind the bush and gets there when the loop begins.
      const waits = who === "granny" ? LOOP : 0;
      const start = (t) => at(t > gone(who) ? waits : t);
      return [
        frames(
          who,
          LOOP,
          follow(
            spans,
            (t) => {
              const { shift, size } = camera.pose(start(t));
              const layer = layers[who].find(([end]) => t <= end)[1];
              return [shift, size, layer];
            },
            [0.08, 0.003, 0.4],
            0.1,
          ),
          (shift, size, layer) =>
            `${posed(shift, size)} z-index: ${Math.round(layer)};`,
        ),
        ...casts(who, LOOP, spans, (t) => shadow(start(t)), 1.5),
      ];
    });
    const looking = [[STOP - 1.4, GOES + 0.4]];

    return [
      passage("golden"),
      ...feet,
      `.golden .leans { ${trunk(...at(calm), lean(calm))} }`,
      // Halfway: a faint shadow need not follow every step.
      `.golden .follows { transform: translateX(6px); }`,
      frames(
        "leans",
        STEPS,
        follow(steps, (t) => [...at(t), lean(t)], [0.25, 0.15, 0.25], 0.03),
        trunk,
        2,
      ),
      ...people,
      `.golden .fan { ${moved(angle(dance.fanning.find(([t]) => t === calm)[1]))} }`,
      `.golden .comes .fan { ${moved(angle(dance.folded))} }`,
      frames("fan", PHRASE, dance.fanning, (v) => moved(angle(v)), 2),
      // The walking body.
      ...posing(".golden .comes .left", left),
      ...posing(".golden .comes .right", right),
      ...limb("bye", LOOP, goodbye),
      seen("dances", LOOP, [[JOIN, LEAVE]]),
      seen("walks", LOOP, [[JOIN, LEAVE]], false),
      seen("ahead", LOOP, looking, false),
      seen("aside", LOOP, looking),
      ...coming,
    ];
  },

  sunrise() {
    const { LOOP, STOP, FIRST, SECOND, LEAVE, GONE, RUN, RAN } = sunrise;
    const { neighbour, runner, light } = sunrise;
    const { SCALE, BREADS, WAVES, YAWNS, BITES } = breakfast;
    const calm = FIRST + 3.8;
    const works = [
      [0, STOP - 9],
      [STOP - 9, STOP + 44],
      [STOP + 44, LOOP],
    ];

    const arms = ["neighbour", "first", "second"].flatMap((who) =>
      [
        ["left", -1],
        ["right", 1],
      ].flatMap(([hand, side]) => {
        const rows = follow(
          works,
          (t) => {
            const { angles } = breakfast.arm(who, side, t);
            return [...angles, 1 / angles[1]];
          },
          [1.7, 0.012, 1.7, 0.03, 0.02],
          0.025,
        );
        unwound(rows);
        const [u, a, f, b] = breakfast.arm(who, side, calm).angles;
        return [
          `.sunrise .${who} .${hand} { ${upper(u, a)} }`,
          `.sunrise .${who} .${hand} .hand { ${fore(a, f, b)} }`,
          frames(`${who}-${hand}`, LOOP, rows, (u, a) => upper(u, a)),
          frames(`${who}-${hand}-hand`, LOOP, rows, (_, a, f, b) =>
            fore(a, f, b),
          ),
        ];
      }),
    );

    const lies = ({ x, y, angle }) =>
      moved(
        `translate(${round(x, 1)}px, ${round(y, 1)}px) rotate(${round(angle, 1)}deg) scale(${round(SCALE)}) translateY(-4.75px)`,
      );
    // It gets shorter from the end that was given.
    const bitten = (v) =>
      moved(`translateY(-2.5px) scaleY(${round(v, 2)}) translateY(2.5px)`);
    const breads = BREADS.flatMap((one, i) => {
      const rows = follow(
        [[one.from, one.to]],
        (t) => {
          const { x, y, angle } = breakfast.bread(one, t);
          return [x, y, angle];
        },
        [0.35, 0.35, 2],
        0.05,
      );
      const bites = one.bites.map((b, k) => {
        const rest = (n) => 1 - (0.97 * n) / one.bites.length;
        return [
          [b + 0.95, rest(k)],
          [b + 1.1, rest(k + 1)],
        ];
      });
      const [first, last] = [rows[0], rows.at(-1)];
      return [
        `.sunrise .b${i} { opacity: ${i ? 0 : 1}; ${lies(breakfast.bread(one, calm))} }`,
        frames(
          `bread-${i}`,
          LOOP,
          [
            [0, ...first.slice(1), 0],
            [one.from - 0.01, ...first.slice(1), 0],
            ...rows.map((row) => [...row, 1]),
            [one.to + 0.01, ...last.slice(1), 0],
            [LOOP, ...last.slice(1), 0],
          ],
          (x, y, angle, o) => `${lies({ x, y, angle })} opacity: ${o};`,
        ),
        frames(
          `bitten-${i}`,
          LOOP,
          [[0, 1], ...bites.flat(), [LOOP, bites.at(-1)[1][1]]],
          bitten,
        ),
      ];
    });

    // Who comes from afar gets in front of the bench only when beside it.
    const layered = (name, spans, place, near) =>
      frames(
        name,
        LOOP,
        follow(
          spans.flatMap(([from, to]) => {
            const cut = near.filter((t) => t > from && t < to);
            const all = [from, ...cut, to];
            return cut.length
              ? all.slice(1).map((t, i) => [all[i], t])
              : [[from, to]];
          }),
          (t) => {
            const { shift, size } = camera.pose(place(t));
            return [shift, size, t >= near[0] && t < near[1] ? 1 : 0];
          },
          [0.08, 0.003, 0.5],
          0.1,
        ),
        (shift, size, front) =>
          `${posed(shift, size)} z-index: ${front ? 2 : 0};`,
      );
    const passes = RUN + 2.6;

    const looks = {
      first: {
        left: [
          [STOP - 34, STOP - 29],
          [STOP - 3.4, FIRST + 4.4],
          [SECOND + 2.2, SECOND + 5],
          [LEAVE - 0.6, LEAVE + 1],
          [RUN + 2.2, WAVES[1] + 0.3],
        ],
        right: [
          [STOP - 24, STOP - 19],
          [FIRST + 5.4, FIRST + 7.5],
          [STOP + 24, STOP + 25.8],
        ],
      },
      second: {
        left: [
          [STOP - 23, STOP - 18.4],
          [STOP - 2.6, FIRST + 7.7],
          [SECOND + 2.9, SECOND + 4.7],
          [STOP + 22.6 + 3.6, STOP + 32.4],
        ],
        right: [[STOP - 46, STOP - 41]],
      },
    };
    const heads = Object.entries(looks).flatMap(([who, { left, right }]) => [
      seen(`${who}-looks-left`, LOOP, left),
      seen(`${who}-looks-right`, LOOP, right),
      seen(
        `${who}-looks-ahead`,
        LOOP,
        [...left, ...right].sort(([a], [b]) => a - b),
        false,
      ),
    ]);
    const bends = follow(
      works,
      (t) => [breakfast.sunk("neighbour", t)],
      [0.15],
      0.05,
    );
    const smells = [[FIRST + 2.2, BITES.second[2]]];
    const hail = (name, rest, beats, print) =>
      gesture(name, LOOP, [[RUN + 1.2, RUN + 4.4]], rest, beats, 0.4, 1, print);
    return [
      passage("sunrise"),
      still(
        ".da-nang.sunrise :is(.neighbour, .bag)",
        camera.pose(neighbour(calm)),
        light(neighbour(calm)),
      ),
      layered(
        "comes",
        [
          [0, STOP],
          [STOP, LEAVE],
          [LEAVE, GONE],
          [GONE, LOOP],
        ],
        neighbour,
        [STOP - 0.6, LOOP + 1],
      ),
      layered(
        "runs",
        [
          [0, RUN],
          [RUN, RAN],
          [RAN, LOOP],
        ],
        runner,
        [0, passes],
      ),
      ...arms,
      ...breads,
      // Bread in the hands of the two is behind those who pass by.
      hold(
        "served",
        LOOP,
        [[0, SECOND + 4.8]],
        "z-index: 2;",
        "z-index: 1;",
        0.01,
        (v) => v,
      ),
      ...heads,
      frames("bends", LOOP, bends, (v) =>
        moved(`translateY(${round(v, 1)}px)`),
      ),
      frames("knees", LOOP, bends, (v) =>
        moved(`scaleY(${round((41 - v) / 41, 3)})`),
      ),
      gesture(
        "greets",
        LOOP,
        [
          [STOP - 0.2, STOP + 1],
          [SECOND + 4.3, SECOND + 5.5],
        ],
        "translateY(0px)",
        ["translateY(2.4px)", "translateY(0px)"],
        0.5,
        0.5,
        moved,
      ),
      `.sunrise .gaze { transform: translateX(2.8px); }`,
      hold(
        "gaze",
        LOOP,
        [[STOP - 6, LEAVE + 0.6]],
        "translateX(2.8px)",
        "translateX(0px)",
        0.4,
      ),
      seen("yawns", LOOP, [YAWNS], false),
      seen("runner-looks-right", LOOP, [[RUN + 1.6, RUN + 4.2]]),
      seen("runner-looks-ahead", LOOP, [[RUN + 1.6, RUN + 4.2]], false),
      hail("hail", -16, [-150], turned),
      hail(
        "hail-hand",
        "rotate(150deg) scaleY(0.4)",
        ["rotate(24deg) scaleY(1)", "rotate(-14deg) scaleY(1)"],
        moved,
      ),
      gesture(
        "sniffs",
        LOOP,
        smells,
        "translate(0px, 0px) rotate(0deg)",
        [
          "translate(-1px, -7px) rotate(6deg)",
          "translate(-2px, -8px) rotate(2deg)",
        ],
        0.9,
        1,
        moved,
      ),
      seen("lids", LOOP, [[smells[0][0] + 0.4, smells[0][1] - 0.4]], false),
      seen("watches", LOOP, [[smells[0][0] + 0.4, smells[0][1] - 0.4]]),
    ];
  },
};

const loops = { evening, day, golden, late, night, predawn, sunrise };

/** Names of keyframes are common for the whole site, so every scene has its own. */
export const motion = (name) =>
  [
    "/* Made by art/motion.mjs. Change the numbers there, not here. */",
    `.da-nang.${name} { --loop: ${loops[name].LOOP}s; --from: ${round(-loops[name].START, 1)}s; }`,
    ...scenes[name](),
  ]
    .join("\n\n")
    .replaceAll("@keyframes ", `@keyframes ${name}-`);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  console.log(motion(process.argv[2]));
