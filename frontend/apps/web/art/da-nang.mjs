/**
 * Draws the promenade in Da Nang: the east bank of the Han looking north, the
 * Dragon Bridge and Son Tra behind it. One view, one set of colours for every
 * part of the day. art/paint.mjs turns the drawing into pictures for the site.
 *
 * The picture is 880 × 384. Everything goes to one far point; ground(x, h, z)
 * puts a point of the world there, in the units of features/city/da-nang/camera.ts.
 */
import { PIER } from "../features/city/da-nang/day-path.ts";

const FAR = [800, 203];
const EYE = 181;
const FOCUS = 760;

const COLOURS = {
  evening: {
    grain: [0.08, 0.07, 0.2],
    hills: ["#6d6396", "#4d4a7e", "#5d5a90"],
    bank: ["#4a4778", "#575189", "#3f3f70", "#62568c"],
    bankLight: ["#ffd488", 1],
    tower: ["#7a79ad", "#ffd488"],
    river: ["#6b6097", "#3f5f92", "#255179", "#4e78a0"],
    wave: ["#f3dcb4", 0.85],
    gleam: ["#ffb648", "#f58b3c", "#ffd98e"],
    houses: ["#35345f", "#4b4478", "#3c3a69"],
    edges: ["#5a4f86", "#6a5a92"],
    windows: [["#ffcf7a", "#ffb257", "#f7e2b0", "#7c6aa0"], 0.68],
    floor: ["#14132f", "#262249", "#433a66", "#6b5b86"],
    joint: ["#2f2b57", 0.3],
    hedge: "#1d3f52",
    trees: ["#1f5a5f", "#2f7a6c", "#2a2748"],
    piers: "#2d2c56",
    deck: ["#3a3668", "#ffcf7a"],
    cables: "#f7c56d",
    dragon: ["#c96a22", "#ffb23e", "#ffe3a0", "#ffdc8c", "#f58b3c"],
    curb: ["#8b6f8f", "#c99c93"],
    iron: "#262650",
    lamp: "#1f2148",
    dark: "#14132f",
    bench: ["#7d6a92", "#4d4374", "#322c58"],
    trunk: ["#1b2347", "#3c4a78"],
    palm: ["#17405a", "#23665f", "#2f7f68", "#3f9370"],
    bush: ["#133245", "#173f55", "#23665f", "#1d5260", "#4d9a7d"],
    flower: ["#e2582f", "#ee6b38", "#ffcf7a"],
    stars: 7,
    lit: true,
    glows: true,
  },
  night: {
    grain: [0.03, 0.05, 0.14],
    hills: ["#2f4069", "#212d54", "#2b3a63"],
    bank: ["#1c2549", "#232e56", "#172041", "#2a3560"],
    bankLight: ["#e8b96a", 0.4],
    tower: ["#34436d", "#7f8fb4"],
    river: ["#33466f", "#213a66", "#142b50", "#3a5a86"],
    wave: ["#a9bfd8", 0.32],
    gleam: ["#7f97b8", "#5e7aa3", "#94a9c6"],
    houses: ["#171e3f", "#1f284d", "#1a2246"],
    edges: ["#28325c", "#2c3763"],
    windows: [["#e9b565", "#c98f4d", "#5a6690"], 0.17],
    floor: ["#0c1027", "#171c3e", "#282f59", "#474d7b"],
    joint: ["#141938", 0.4],
    hedge: "#10283c",
    trees: ["#123b48", "#1b4f52", "#161c38"],
    piers: "#161d3d",
    deck: ["#1f2850", "#e8b96a"],
    cables: "#47517c",
    dragon: ["#3c3a5c", "#8a725f", "#a68b6c", "#93806f", "#6d5c5c"],
    curb: ["#4b5078", "#777a9c"],
    iron: "#151b3a",
    lamp: "#12172f",
    dark: "#0c1027",
    bench: ["#8d8aa6", "#555a86", "#2b325c"],
    trunk: ["#0f1530", "#28345c"],
    palm: ["#0f2c42", "#174a50", "#1e5a55", "#2a6b5c"],
    bush: ["#0b2231", "#0f2f43", "#17494f", "#133c4a", "#33705f"],
    flower: ["#a4432d", "#b9543a", "#d9a45f"],
    stars: 16,
    lit: true,
  },
  // The sun is 6° below the horizon: the sky lights up behind the houses on the
  // right, the lamps still burn, the dragon does not.
  predawn: {
    grain: [0.07, 0.08, 0.2],
    hills: ["#6a6a98", "#474d7e", "#595d8c"],
    bank: ["#363d6c", "#3f4676", "#303763", "#474d7e"],
    bankLight: ["#f0c581", 0.3],
    tower: ["#5a6192", "#a3a9c8"],
    river: ["#8b83a8", "#4c6596", "#2b4877", "#6d80a8"],
    wave: ["#d8d3e2", 0.5],
    gleam: ["#b7a6bd", "#8f98bd", "#d9b9b4"],
    houses: ["#2f3460", "#3a3f6d", "#343966"],
    edges: ["#434876", "#4b5080"],
    windows: [["#f2c27a", "#dba765", "#6a6f9c"], 0.13],
    floor: ["#141a3c", "#272d58", "#434a78", "#686d99"],
    joint: ["#262c56", 0.36],
    hedge: "#193a4e",
    trees: ["#1d4c58", "#2c6462", "#262c50"],
    piers: "#262c55",
    deck: ["#333a69", "#6d739f"],
    cables: "#666c98",
    dragon: ["#3f3c62", "#7d6d78", "#a8939a", "#97818a", "#6f5f72"],
    curb: ["#676b96", "#a29fb9"],
    iron: "#20264f",
    lamp: "#1b2045",
    dark: "#141a3c",
    bench: ["#a5a2ba", "#6b6f98", "#353b68"],
    trunk: ["#192044", "#3d4672"],
    palm: ["#173b52", "#215a5e", "#2a6d66", "#3b8071"],
    bush: ["#11303f", "#163f52", "#215c5c", "#1b4d59", "#478b78"],
    flower: ["#c4553a", "#d66a47", "#e8b770"],
    stars: 5,
    lit: true,
    lamps: 0.72,
    dawn: true,
  },
  day: {
    grain: [0.05, 0.27, 0.33],
    hills: ["#69a9ad", "#2f7f8e", "#4d949b"],
    bank: ["#f8e4b8", "#fff4da", "#ef9f4c", "#8fbdb6"],
    bankLight: ["#3b8791", 1],
    tower: ["#8dbfc0", "#fff4da"],
    river: ["#7fcdc0", "#35b1a7", "#148f90", "#a4e0d0"],
    wave: ["#fff4da", 0.95],
    gleam: ["#ffd36b", "#fff0c4", "#9fe0d0"],
    houses: ["#fbeac6", "#ee9440", "#fff6e0"],
    edges: ["#dcc194", "#c86f2a"],
    windows: [["#2f7f8e", "#5aa3a8", "#8cc3bd"], 0.94],
    floor: ["#dcbd8a", "#e9cf9d", "#f3dcae", "#fae8c2"],
    joint: ["#b98d56", 0.34],
    hedge: "#2f8a62",
    trees: ["#1f7d60", "#4aa765", "#5a5a40"],
    piers: "#7fa8a3",
    deck: ["#d5e3da", "#7fa8a3"],
    cables: "#d08f3a",
    dragon: ["#cc741d", "#f7ae2c", "#ffd766", "#ffcf57", "#ee8330"],
    curb: ["#cda873", "#fff3d3"],
    iron: "#17565a",
    lamp: "#17565a",
    dark: "#1d5a63",
    bench: ["#f4f1e2", "#b9c9bd", "#7f9f98"],
    trunk: ["#17474c", "#3f8b72"],
    palm: ["#0f6460", "#1f8a68", "#3fa35f", "#79bf5b"],
    bush: ["#0f5353", "#16695f", "#2a9468", "#1b7a63", "#86cf95"],
    flower: ["#ef5a2a", "#f7752f", "#ffd25e"],
    // Grass, a stripe on it, a tuft, the dark and the bright side of a shrub.
    lawn: ["#6db665", "#82c26c", "#3f9a5c", "#1f7d60", "#4aa765"],
    // The shade of one unit of height, on the ground: forward and a little left.
    shade: [-0.225, 0.84, "#2c7480", 0.34],
  },
  // The sun is 18° high on the left, behind the viewer: it lights the houses and
  // the lawn, everything on the promenade throws a long shadow to the right.
  late: {
    grain: [0.2, 0.22, 0.26],
    hills: ["#93aaa0", "#5b8a8c", "#b9b596"],
    bank: ["#f7d9a4", "#ffe9c0", "#e99a55", "#a9b7a4"],
    bankLight: ["#5e8a8c", 1],
    tower: ["#b3bda9", "#ffe9c0"],
    river: ["#a5cdb4", "#55b0a4", "#23888c", "#c4dcb9"],
    wave: ["#ffeec8", 0.95],
    gleam: ["#ffc862", "#ffe5ac", "#f6b06a"],
    houses: ["#ffdfa6", "#ee9a4b", "#ffeabf"],
    edges: ["#fff0cd", "#f8b263"],
    windows: [["#5f8d90", "#ffcf7d", "#86a99c"], 0.94],
    floor: ["#d9b07c", "#e8c08a", "#f2cf9b", "#f8dbad"],
    joint: ["#b07f50", 0.34],
    hedge: "#3d8a5c",
    trees: ["#2c7d58", "#7fae58", "#6a5a3e"],
    piers: "#a5ab95",
    deck: ["#e9dcbc", "#8fa796"],
    cables: "#d0873a",
    dragon: ["#c4661b", "#f9a62d", "#ffdb70", "#ffce58", "#ee7d31"],
    curb: ["#c69a68", "#ffeac0"],
    iron: "#2c5558",
    lamp: "#2c5558",
    dark: "#3a4f5c",
    bench: ["#faeed2", "#cdbfa2", "#968f82"],
    trunk: ["#2b4b4c", "#8a9468"],
    palm: ["#17605a", "#2f8560", "#5f9f58", "#a5bd5c"],
    bush: ["#175154", "#236a5c", "#3f9463", "#2b7a5e", "#a5cc86"],
    flower: ["#ec5528", "#f6722d", "#ffd05c"],
    lawn: ["#8db75f", "#a2c268", "#5b9a55", "#33805a", "#7cae5a"],
    shade: [2.62, 1.58, "#75557a", 0.42],
  },
  // The last half an hour of the sun, 5° high on the left behind the viewer: warm
  // light from the side, blue shade, shadows across the whole promenade.
  golden: {
    grain: [0.26, 0.15, 0.3],
    hills: ["#c58a8c", "#87688f", "#e3a585"],
    bank: ["#ffc98c", "#ffdca4", "#e98a58", "#b98a92"],
    bankLight: ["#8a5f7c", 0.9],
    tower: ["#d79a8c", "#ffe0ac"],
    river: ["#f6ad84", "#c78a92", "#75688f", "#f9c795"],
    wave: ["#ffe0ab", 0.9],
    gleam: ["#ffbf57", "#ffe0a0", "#ff9e62"],
    houses: ["#ffc588", "#ec8449", "#ffd6a0"],
    edges: ["#ffe7b8", "#ffae67"],
    windows: [["#8d6684", "#ffe08a", "#b57f83"], 0.94],
    floor: ["#c08a80", "#d59d83", "#e9b48b", "#f4c698"],
    joint: ["#94596a", 0.34],
    hedge: "#4f7a5a",
    trees: ["#3f6e5a", "#9a9a58", "#6b4c48"],
    piers: "#a57c86",
    deck: ["#ebc29c", "#9d7284"],
    cables: "#c8743c",
    dragon: ["#82405a", "#c27a55", "#dfa275", "#cf8d62", "#a9594f"],
    curb: ["#b27a70", "#ffd3a0"],
    iron: "#4a4263",
    lamp: "#4a4263",
    dark: "#4b3a63",
    bench: ["#ffe2bb", "#c79c94", "#8a6a80"],
    trunk: ["#3e3a5a", "#c0835f"],
    palm: ["#2a4f5c", "#4b7159", "#857d4d", "#d09a50"],
    bush: ["#25475a", "#355f60", "#5f8058", "#47705c", "#d3b26a"],
    flower: ["#e84f30", "#f5703a", "#ffcf6a"],
    lawn: ["#a79a58", "#bba55e", "#75804f", "#4c7055", "#a3955a"],
    shade: [5.4, 2.9, "#6a4478", 0.4],
  },
  // The sun is 3° high behind the houses on the right: the promenade is still in
  // their shade, only the hills, the dragon and the other bank are lit.
  sunrise: {
    grain: [0.2, 0.18, 0.32],
    hills: ["#e2a99b", "#8f86a8", "#f0c3a4"],
    bank: ["#ffe3b8", "#fff0d6", "#f7b98c", "#d8a9a6"],
    bankLight: ["#a97f96", 0.8],
    tower: ["#e9b7a8", "#fff0d6"],
    river: ["#f0bfae", "#9fb0c6", "#5f93ad", "#e9c6bd"],
    wave: ["#fff0dc", 0.85],
    gleam: ["#ffcf8e", "#ffe3bd", "#f3b3a0"],
    houses: ["#a58fae", "#b79aae", "#ad95b2"],
    edges: ["#8f7ca3", "#9d86a4"],
    windows: [["#7d7ba0", "#8c88aa", "#c7b0bf"], 0.9],
    floor: ["#a99fb4", "#b9aebd", "#c9bcc4", "#d6c9cb"],
    joint: ["#8a7f9c", 0.34],
    hedge: "#3f7a6c",
    trees: ["#33706c", "#5b9a7c", "#5d5468"],
    piers: "#8f8ba8",
    deck: ["#c9b7c0", "#f6d3b4"],
    cables: "#d9905a",
    dragon: ["#c26a2c", "#f9ab3f", "#ffdc86", "#ffcf74", "#ee8a45"],
    curb: ["#a495ad", "#e4d4d2"],
    iron: "#3c4569",
    lamp: "#3c4569",
    dark: "#3a3f66",
    bench: ["#e3d8dc", "#b5a9bd", "#8a819f"],
    trunk: ["#33426a", "#6f7a92"],
    palm: ["#1f5560", "#2f7c70", "#4a9270", "#7fb277"],
    bush: ["#1c4756", "#235d66", "#348072", "#2a6c6b", "#7dbb9a"],
    flower: ["#e8603c", "#f27d4c", "#ffd37a"],
    lawn: ["#77a884", "#86b38b", "#4f8a6d", "#3b776a", "#66a080"],
    shade: [0, 0, "#5f5f86", 0.26],
    // No long shadows on the ground.
    low: true,
  },
};

export const TIMES = Object.keys(COLOURS);

/** A repeatable random number, so a new run draws the same picture. */
function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (v) => String(+v.toFixed(1));
const p = ([x, y]) => `${n(x)} ${n(y)}`;
const ground = (x, h, z) => [
  FAR[0] + (x * FOCUS) / z,
  FAR[1] + ((EYE - h) * FOCUS) / z,
];
/** From a point drawn at the lower edge towards the far point. */
const to = (x, y, s) => [FAR[0] + (x - FAR[0]) * s, FAR[1] + (y - FAR[1]) * s];

export function draw(time) {
  const c = COLOURS[time];
  const random = dice(7);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const out = [];
  const add = (...parts) => out.push(...parts);
  const path = (d, fill, more = "") =>
    add(`<path d="${d}" fill="${fill}" ${more}/>`);
  const line = (d, stroke, width, more = "") =>
    add(
      `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" ${more}/>`,
    );
  const area = (points, fill, more) =>
    path(`M${points.map(p).join("L")}Z`, fill, more);
  const box = (x, y, w, h, fill, more = "") =>
    add(
      `<rect x="${n(x)}" y="${n(y)}" width="${w}" height="${h}" fill="${fill}" ${more}/>`,
    );
  const group = (more, body) => {
    add(`<g ${more}>`);
    body();
    add("</g>");
  };
  const paint = (body) => group('filter="url(#paint)"', body);

  /** A palm leaf: a curved spine with separate blades hanging from it. */
  function frond([x, y], angle, length, bend, width, fills, count, put) {
    const spine = [];
    let a = (angle * Math.PI) / 180;
    for (let i = 0; i <= count; i++) {
      spine.push([x, y, a, i / count]);
      x += (Math.cos(a) * length) / count;
      y += (Math.sin(a) * length) / count;
      a += (bend * Math.PI) / 180 / count;
    }
    const at = put ?? ((q) => q);
    [-1, 1].forEach((side, k) => {
      let d = "";
      for (let i = 1; i < count; i++) {
        const [px, py, pa, t] = spine[i];
        const long =
          width *
          Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) *
          (0.92 + 0.16 * random());
        let turn = pa + (side * (66 - 30 * t) * Math.PI) / 180;
        if (!put && Math.sin(turn) < 0 && side * Math.cos(pa) < 0)
          turn = pa + (side * (40 - 10 * t) * Math.PI) / 180;
        const end = [
          px + Math.cos(turn) * long,
          py + Math.sin(turn) * long + (put ? 0 : long * 0.16),
        ];
        const next = spine[i + 1];
        const mid = (q, dx, dy) => [
          (q[0] + end[0]) / 2 + dx,
          (q[1] + end[1]) / 2 + dy,
        ];
        d += `M${p(at(spine[i - 1]))}Q${p(at(mid([px, py], 2, -2)))} ${p(at(end))}Q${p(at(mid(next, 0, 1)))} ${p(at(next))}Z`;
      }
      path(d, fills[k]);
    });
  }
  function palm(x, y, h) {
    const [low, high, trunk] = c.trees;
    path(
      `M${p([x - h * 0.028, y])}Q${p([x + h * 0.02, y - h * 0.5])} ${p([x - h * 0.012, y - h])}L${p([x + h * 0.02, y - h])}Q${p([x + h * 0.055, y - h * 0.5])} ${p([x + h * 0.03, y])}Z`,
      trunk,
    );
    for (const [a, b] of [
      [-160, -70],
      [-125, -55],
      [-95, 25],
      [-55, 55],
      [-20, 70],
      [175, -45],
      [5, 45],
    ])
      frond([x, y - h], a, h * 0.46, b, h * 0.15, [low, high], 8);
  }

  if (c.dawn)
    add(
      '<ellipse cx="850" cy="196" rx="330" ry="150" fill="url(#dawn)"/>',
      '<ellipse cx="850" cy="200" rx="170" ry="96" fill="url(#dawn)"/>',
    );

  // Son Tra ahead.
  paint(() => {
    path(
      "M438 206Q486 196 520 178Q556 160 592 164Q624 150 660 128Q700 104 742 112Q786 98 830 118L892 140V210H438Z",
      c.hills[0],
    );
    path(
      "M500 207Q552 194 590 188Q630 170 676 160Q716 138 760 150Q810 146 892 176V212H500Z",
      c.hills[1],
    );
    path(
      "M660 160Q692 142 716 146Q700 158 672 170Q640 184 612 190Q640 172 660 160Z",
      c.hills[2],
    );
  });

  // The far west bank and the round tower of the city administration.
  paint(() => {
    let x = 432;
    for (const [w, h, k] of [
      [16, 12, 0],
      [12, 20, 1],
      [18, 15, 2],
      [10, 26, 3],
      [20, 14, 0],
      [13, 22, 2],
      [17, 12, 1],
      [12, 17, 0],
      [22, 11, 2],
      [14, 16, 1],
      [20, 10, 0],
      [30, 8, 2],
    ]) {
      box(x, 208 - h, w, h + 3, c.bank[k]);
      for (let i = 0; i < Math.floor((w * h) / 42); i++) {
        const spot = [2 + random() * (w - 5), 1 + random() * (h - 5)];
        if (random() < c.bankLight[1])
          box(x + spot[0], 208 - h + spot[1], 2, 1.8, c.bankLight[0]);
      }
      x += w + 1;
    }
    path(
      "M518 208L516 172Q516 160 523 158Q530 160 530 172L528 208Z",
      c.tower[0],
    );
    line(
      "M518 178h11M518 184h11M518 190h11M519 196h10M519 202h9",
      c.tower[1],
      1.5,
      'opacity=".75"',
    );
  });

  // The river.
  group('mask="url(#shore)"', () => {
    paint(() => path("M380 208H812L500 392H380Z", "url(#river)"));
    group('filter="url(#dry)" opacity=".5"', () =>
      path("M380 208H812L500 392H380Z", c.river[3]),
    );
    group('filter="url(#rough)"', () => {
      for (const [x, y, l, w] of [
        [470, 262, 52, 3],
        [560, 244, 40, 2.4],
        [436, 300, 64, 3.6],
        [520, 322, 52, 3.4],
        [452, 350, 62, 4],
        [600, 228, 30, 1.6],
        [505, 232, 30, 1.6],
      ])
        path(
          `M${x} ${y}Q${n(x + l * 0.25)} ${n(y - l * 0.07)} ${n(x + l * 0.5)} ${y}T${x + l} ${y - 1}Q${n(x + l * 0.7)} ${n(y + l * 0.075)} ${n(x + l * 0.5)} ${n(y + w * 0.7)}Q${n(x + l * 0.25)} ${n(y - l * 0.03)} ${x} ${y}Z`,
          c.wave[0],
          `opacity="${c.wave[1]}"`,
        );
    });
    // The dragon in the water.
    for (let i = 0; i < 26; i++) {
      const t = random();
      const y = 212 + t * 70;
      const x = 520 + random() * 215 - t * 60;
      const l = (8 + random() * 20) * (1 - 0.3 * t);
      const colour = pick(c.gleam);
      if (x + l < to(500, 384, (y - FAR[1]) / 181)[0] - 6)
        path(
          `M${n(x)} ${n(y)}h${n(l)}l-3 1.8h${n(7 - l)}Z`,
          colour,
          `opacity="${n((c.glows ? 0.9 : 0.6) - 0.45 * t)}"`,
        );
    }
  });

  // Houses on the right.
  paint(() => {
    for (const [x, y, w, k] of [
      [838, 60, 60, 0],
      [806, 112, 34, 1],
      [786, 150, 24, 2],
    ])
      path(`M${x} ${y}H${x + w}V214H${x}Z`, c.houses[k]);
    path("M838 60h9V214h-9Z", c.edges[0]);
    path("M806 112h6V214h-6Z", c.edges[1]);
    for (const [x, y, columns, rows, dx, dy, w, h] of [
      [852, 72, 3, 10, 11, 12, 6.5, 6],
      [816, 120, 3, 8, 8, 10, 4.6, 4.4],
      [790, 156, 3, 4, 6.5, 9, 3.4, 3.6],
    ])
      for (let i = 0; i < rows * columns; i++) {
        const colour = pick(c.windows[0]);
        if (random() < c.windows[1])
          box(
            x + (i % columns) * dx,
            y + Math.floor(i / columns) * dy,
            w,
            h,
            colour,
          );
      }
  });

  // The promenade.
  const left = (s, h = 0) => {
    const [x, y] = to(500, 384, s);
    return [x, y - h * s];
  };
  paint(() =>
    area([FAR, left(1.05), [900, 394], [900, FAR[1] + 22]], "url(#floor)"),
  );
  // In the sun the promenade is seen far behind the bridge.
  const far = c.lit ? 0.12 : 0.03;
  const joints = [0.94, 0.74, 0.585, 0.465, 0.37, 0.295, 0.235];
  if (!c.lit) joints.push(0.187, 0.149, 0.119, 0.095, 0.076);
  for (const s of joints)
    line(
      `M${p(left(s))}H${n(Math.min(to(1330, 384, s)[0], 890))}`,
      c.joint[0],
      1.2,
      `stroke-opacity="${c.joint[1]}"`,
    );
  for (const x of [600, 712, 840])
    line(
      `M${p(to(x, 384, c.lit ? 0.2 : far))}L${x} 384`,
      c.joint[0],
      1.2,
      `stroke-opacity="${c.joint[1]}"`,
    );

  // Grass, a hedge and small palms.
  const palms = () => {
    for (const [s, h] of [
      [0.24, 250],
      [0.33, 262],
      [0.47, 270],
    ])
      palm(...to(1075, 384, s), h * s);
  };
  if (c.lit)
    paint(() => {
      area(
        [
          to(1040, 384, 0.12),
          to(1040, 384, 0.45),
          [892, 330],
          [892, 214],
          [812, 206],
        ],
        c.hedge,
      );
      palms();
    });
  else lawn();

  /** In the sun everybody sees what is there: a lawn with a curb and shrubs. */
  function lawn() {
    const [grass, sunny, tuft, low, high] = c.lawn;
    const [, , shade, dark] = c.shade;
    const edge = (s, more = 0) => to(1040 + more, 384, s);
    paint(() => {
      area([edge(0.02), edge(0.5), [900, 330], [900, 204]], grass);
      // Two stripes left by the mower go to the same far point.
      for (const x of [1110, 1290])
        area([to(x, 384, 0.02), to(x, 384, 0.6), to(x + 90, 384, 0.6)], sunny);
    });
    group('filter="url(#rough)"', () => {
      area([edge(0.03, -11), edge(0.5, -11), edge(0.5), edge(0.03)], c.curb[1]);
      area(
        [edge(0.03, -14), edge(0.5, -14), edge(0.5, -11), edge(0.03, -11)],
        c.curb[0],
      );
    });
    // The bridge shades the lawn as well, and so do the crown and the trunk.
    group(`opacity="${dark}" filter="url(#hazy)"`, () => {
      area([edge(0.205), [900, 240.1], [900, 223.8], edge(0.115)], shade);
      const [x, y] = to(1075, 384, 0.24);
      path(
        c.low || c.shade[0] > 0
          ? ""
          : `M${n(x)} ${n(y - 0.8)}L${n(x - 17)} ${n(y - 3.4)}L${n(x - 17)} ${n(y - 2)}L${n(x)} ${n(y + 1)}Z`,
        shade,
      );
    });
    // Round shrubs stand in a row on the far side of the lawn.
    paint(() => {
      for (const s of [0.108, 0.122, 0.139, 0.16, 0.187]) {
        const [x, y] = to(1215, 384, s);
        const r = 46 * s;
        path(
          `M${n(x - r)} ${n(y)}Q${n(x - r * 1.25)} ${n(y - r * 0.95)} ${n(x - r * 0.45)} ${n(y - r * 1.15)}Q${n(x)} ${n(y - r * 1.75)} ${n(x + r * 0.5)} ${n(y - r * 1.15)}Q${n(x + r * 1.25)} ${n(y - r * 0.9)} ${n(x + r)} ${n(y)}Z`,
          low,
        );
        path(
          `M${n(x - r * 0.1)} ${n(y - r * 0.75)}Q${n(x + r * 0.05)} ${n(y - r * 1.6)} ${n(x + r * 0.5)} ${n(y - r * 1.1)}Q${n(x + r * 1.05)} ${n(y - r * 0.8)} ${n(x + r * 0.8)} ${n(y - r * 0.4)}Q${n(x + r * 0.3)} ${n(y - r * 0.9)} ${n(x - r * 0.1)} ${n(y - r * 0.75)}Z`,
          high,
        );
      }
    });
  }

  // The Dragon Bridge.
  const [outline, gold, scale, horn, fin] = c.dragon;
  const body =
    "M438 214Q452 190 476 205Q488 216 502 204Q532 160 566 200Q576 213 588 201Q634 128 686 196Q696 210 706 198Q734 158 760 186Q772 199 786 182Q794 166 806 160";
  group('filter="url(#rough)"', () => {
    for (const [x, w] of [
      [470, 7],
      [556, 8],
      [662, 9],
      [752, 9],
    ])
      path(`M${x} 206h${w}l2 14h${-w - 4}Z`, c.piers);
    path(
      "M430 214Q600 202 780 201T892 203V210Q800 207 700 209T430 219Z",
      c.deck[0],
    );
    line(
      "M430 213.5Q600 201.5 780 200.5T892 202.5",
      c.deck[1],
      1.5,
      'stroke-dasharray="1.5 4"',
    );
    if (c.glows)
      line(
        body,
        "#ffb648",
        22,
        'stroke-linecap="round" opacity=".16" filter="url(#glow)"',
      );
    line(
      [
        [520, 184],
        [532, 180],
        [544, 184],
        [608, 176],
        [620, 166],
        [632, 162],
        [644, 164],
        [656, 172],
        [668, 184],
        [722, 182],
        [734, 176],
        [746, 181],
      ]
        .map(([x, y]) => `M${x} ${y}V205`)
        .join(""),
      c.cables,
      0.8,
      'opacity=".7"',
    );
    const round = 'stroke-linecap="round" stroke-linejoin="round"';
    line(body, outline, 10.5, round);
    line(body, gold, 7.5, round + ' transform="translate(-.4 -1)"');
    line(
      body,
      scale,
      2.6,
      'stroke-dasharray="3 3.4" transform="translate(-.6 -2.2)"',
    );
    path(
      "M440 213Q428 206 424 194Q433 198 437 203Q434 192 439 184Q444 194 443 204Q449 198 456 198Q450 208 440 213Z",
      gold,
    );
    group('transform="translate(806 160)"', () => {
      path(
        "M-10 4Q-12 -8 -2 -14Q6 -19 14 -15L31 -12Q35 -9 30 -7L18 -5Q22 -2 29 -3Q32 0 26 3Q14 8 4 8Q-6 10 -10 4Z",
        gold,
      );
      path(
        "M-4 -12Q-12 -20 -22 -21Q-14 -15 -12 -8ZM2 -15Q-2 -25 -12 -30Q-7 -21 -5 -12Z",
        horn,
      );
      path("M-9 0Q-20 0 -25 -7Q-16 -7 -9 -5Z", fin);
      path("M16 -6L29 -8L18 -3Z", outline);
      add('<circle cx="9" cy="-10" r="2" fill="#33244a"/>');
      line("M28 -11Q38 -16 42 -10M26 2Q35 6 41 1", horn, 1.4, round);
    });
  });

  // They grow on this side of the bridge.
  if (!c.lit)
    paint(() => {
      palms();
      // Grass hides where the nearest trunk goes into the ground.
      const [x, y] = to(1075, 384, 0.24);
      path(
        `M${n(x - 6)} ${n(y + 1.6)}L${n(x - 4.6)} ${n(y - 3)}L${n(x - 2.6)} ${n(y - 0.8)}L${n(x - 1)} ${n(y - 4.4)}L${n(x + 1)} ${n(y - 1)}L${n(x + 3.4)} ${n(y - 3.8)}L${n(x + 6)} ${n(y + 1.6)}Z`,
        c.lawn[2],
      );
    });

  // The railing.
  group('filter="url(#rough)" stroke-linecap="round"', () => {
    area([left(1.05), left(far), left(far, 14), left(1.05, 14)], c.curb[0]);
    area(
      [left(1.05, 11), left(far, 11), left(far, 17), left(1.05, 17)],
      c.curb[1],
    );
    for (let s = 1.02; s > far + 0.01; s = 1 / (1 / s + 0.17))
      line(
        `M${p(left(s, 14))}L${p(left(s, 46))}`,
        c.iron,
        n(Math.max(0.7, 3.4 * s)),
      );
    line(`M${p(left(1.05, 46))}L${p(left(far, 46))}`, c.iron, 2.5);
    line(`M${p(left(1.05, 31))}L${p(left(far, 31))}`, c.iron, 1.2);
  });

  function palmShade(dx, dz, colour) {
    const top = 340;
    const crown = [37 + dx * top, 690 + dz * top];
    const flat = ([x, z]) => ground(x, 0, Math.max(640, z));
    for (const [a, b, l] of [
      [-170, -40, 175],
      [-130, -40, 165],
      [-92, 30, 150],
      [-48, 40, 150],
      [-8, 40, 140],
      [38, 40, 135],
      [92, -40, 130],
      [140, -40, 160],
    ])
      frond(crown, a, l, b, 64, [colour, colour], 15, flat);
    area(
      [
        [28, 680],
        [46, 680],
        [crown[0] + 7, crown[1]],
        [crown[0] - 7, crown[1]],
      ].map(flat),
      colour,
    );
  }

  // Shade of the big palm, the lamps and the bench in the sun.
  const lamps = [0.37, 0.56, 0.98];
  if (c.shade && !c.low) {
    const [dx, dz, colour, dark] = c.shade;
    group(`opacity="${dark}" filter="url(#hazy)"`, () => {
      // In the evening the shade of the palm lies far behind the right edge.
      if (dx < 0) palmShade(dx, dz, colour);
      for (const s of lamps) {
        const z = FOCUS / ((151 * s) / EYE);
        const [x, h] = [-261, 172 * (EYE / 151)];
        // A long shadow lies across the view: only its depth makes it seen.
        const deep = dx > 0 ? 9 : 0;
        area(
          [
            ground(x - 5, 0, z - deep),
            ground(x + 5, 0, z + deep),
            ground(x + 3 + dx * h, 0, z + deep + dz * h),
            ground(x - 3 + dx * h, 0, z - deep + dz * h),
          ],
          colour,
        );
      }
      if (dx < 0)
        area(
          [
            ground(-104, 0, 966),
            ground(36, 0, 966),
            ground(32, 0, 1052),
            ground(-112, 0, 1052),
          ],
          colour,
        );
      // The low sun comes over the river: so do the shadows of the bench and rail.
      else {
        const [sx, sz] = [29 * dx, 29 * dz];
        const rail = (h, wide) =>
          area(
            [
              [h * dx, 700],
              [(h + wide) * dx, 700],
              [(h + wide) * dx, 3600],
              [h * dx, 3600],
            ].map(([x, z]) => ground(x - 300, 0, z)),
            colour,
          );
        rail(29, 1.6);
        rail(44, 3);
        for (let s = 1.3; s > 0.16; s = 1 / (1 / s + 0.17)) {
          const z = FOCUS / s;
          area(
            [
              ground(-300 + 11 * dx, 0, z + 11 * dz),
              ground(-300 + 11 * dx, 0, z + 11 * dz + 12),
              ground(-300 + 46 * dx, 0, z + 46 * dz + 12),
              ground(-300 + 46 * dx, 0, z + 46 * dz),
            ],
            colour,
          );
        }
        area(
          [
            ground(-96, 0, 966),
            ground(38, 0, 966),
            ground(38 + sx, 0, 966 + sz),
            ground(38 + sx, 0, 1012 + sz),
            ground(-98 + sx, 0, 1012 + sz),
            ground(-98, 0, 1012),
          ],
          colour,
        );
      }
    });
  }

  // The lamps.
  for (const s of lamps) {
    const [x, y] = to(565, 354, s);
    const h = 172 * s;
    const [gx, gy] = [x + 17 * s, y - h + 9 * s];
    const weak = c.lamps ? ` opacity="${c.lamps}"` : "";
    if (c.lit)
      add(
        `<ellipse cx="${n(x + 62 * s)}" cy="${n(y + 8 * s)}" rx="${n(118 * s)}" ry="${n(24 * s)}" fill="url(#pool)"${weak}/>`,
        `<circle cx="${n(gx)}" cy="${n(gy)}" r="${n(74 * s)}" fill="url(#lamp)"${weak}/>`,
      );
    group('filter="url(#rough)"', () => {
      line(
        `M${p([x, y])}V${n(y - h + 14 * s)}Q${p([x, y - h])} ${p([x + 13 * s, y - h])}H${n(x + 18 * s)}`,
        c.lamp,
        n(Math.max(1, 5.4 * s)),
      );
      path(
        `M${p([x - 7 * s, y])}h${n(14 * s)}l${n(-3 * s)} ${n(-14 * s)}h${n(-8 * s)}Z`,
        c.lamp,
      );
      path(
        `M${p([gx - 10 * s, gy - 8 * s])}h${n(20 * s)}l${n(-3 * s)} ${n(10 * s)}h${n(-14 * s)}Z`,
        c.lit ? "#fff0c0" : "#fff8e4",
        c.lit ? "" : `stroke="${c.lamp}" stroke-width="${n(1.4 * s)}"`,
      );
    });
  }

  // The dark under the bridge, where people come from and go to.
  group('clip-path="url(#under)"', () => {
    if (c.lit)
      add(
        '<path d="M800 190H900V330H860Q820 290 800 240Z" fill="url(#dusk)" filter="url(#soft)"/>',
        '<ellipse cx="796" cy="222" rx="128" ry="47" fill="url(#deep)"/>',
      );
    else {
      // A bridge throws a soft shade across the promenade, which goes on.
      const [, , colour, dark] = c.shade;
      area(
        [left(0.205), to(1040, 384, 0.205), to(1040, 384, 0.115), left(0.115)],
        colour,
        `opacity="${dark}" filter="url(#hazy)"`,
      );
      path("M430 209H782L744 215Q600 215 430 219Z", c.dark, 'opacity=".3"');
      // The support on the bank: whoever walks away turns behind it.
      const { x, width, foot } = PIER;
      group('filter="url(#rough)"', () => {
        box(x, 208, width, foot - 208, c.piers);
        box(x, 208, 4, foot - 208, c.deck[0], 'opacity=".45"');
        box(x + width - 5, 212, 5, foot - 212, c.dark, 'opacity=".18"');
        box(x - 4, 207, width + 8, 5, c.piers);
        box(x - 4, 212, width + 8, 1.6, c.dark, 'opacity=".28"');
        // It stands on a low block of concrete.
        box(x - 2.5, foot - 4, width + 5, 4, c.deck[0]);
        box(x - 2.5, foot - 1, width + 5, 1.4, c.dark, 'opacity=".3"');
      });
    }
  });

  // A low stone bench.
  const [seat, face, leg] = c.bench;
  const slab = (x0, x1, h0, h1, z) => [
    ground(x0, h0, z),
    ground(x1, h0, z),
    ground(x1, h1, z),
    ground(x0, h1, z),
  ];
  if (c.lit || c.low)
    path(
      `M${p(ground(-104, 0, 962))}L${p(ground(40, 0, 962))}L${p(ground(46, 0, 1030))}L${p(ground(-96, 0, 1030))}Z`,
      c.dark,
      'opacity=".3" filter="url(#hazy)"',
    );
  group('filter="url(#rough)"', () => {
    area(
      [
        ground(-100, 29, 964),
        ground(38, 29, 964),
        ground(38, 29, 1014),
        ground(-100, 29, 1014),
      ],
      seat,
    );
    for (const x of [-94, 16]) area(slab(x, x + 14, 0, 21, 1008), leg);
    for (const x of [-94, 16]) area(slab(x, x + 16, 0, 21, 968), leg);
    area(slab(-100, 38, 20, 29, 964), face);
  });

  // The big palm in the corner, as on the Nha Trang card.
  paint(() => {
    path("M892 384V210Q880 96 836 34L848 26Q884 70 900 150V384Z", c.trunk[0]);
    line(
      "M846 36Q872 74 884 128M864 84l10 -5M872 108l10 -4M879 136l9 -3",
      c.trunk[1],
      2.4,
    );
    for (const [a, l, b, w] of [
      [-172, 150, -62, 40],
      [-150, 150, -78, 42],
      [-205, 118, -46, 34],
      [-118, 84, -40, 28],
      [-62, 70, 70, 24],
      [-20, 60, 60, 26],
      [-228, 88, -20, 28],
    ])
      frond([841, 28], a, l, b, w, c.palm.slice(0, 2), 19);
    frond([841, 28], -190, 126, -60, 26, c.palm.slice(2), 17);
  });

  // The bush in front of everyone who passes behind it.
  const start = out.length;
  paint(() => {
    path("M892 392H770Q792 362 822 352Q852 338 892 330Z", c.bush[0]);
    path("M892 392Q826 372 792 384Q832 344 892 356Z", c.bush[1]);
    path("M892 380Q846 330 806 326Q858 312 896 352Z", c.bush[2]);
    path("M896 366Q870 312 842 296Q890 300 900 340Z", c.bush[3]);
    path("M850 392Q806 366 768 392Z", c.bush[2]);
    line("M806 326Q850 332 890 372M842 296Q876 318 892 352", c.bush[4], 1.3);
    for (const [x, y, r, a] of [
      [866, 318, 0.95, 10],
      [812, 366, 0.8, -30],
    ])
      group(`transform="translate(${x} ${y}) rotate(${a}) scale(${r})"`, () => {
        for (let i = 0; i < 5; i++)
          path(
            "M0 0Q-9 -8 -7 -17Q-2 -21 1 -18Q7 -20 9 -13Q8 -5 0 0Z",
            c.flower[(i + 1) % 2],
            `transform="rotate(${i * 72})"`,
          );
        line("M0 0Q5 -7 12 -9", c.flower[2], 2);
        add(
          `<circle cx="13" cy="-9.5" r="1.8" fill="${c.flower[2]}"/><circle r="3" fill="#a93f22"/>`,
        );
      });
  });
  const front = out.slice(start);

  const sky = [];
  for (let i = 0; i < (c.stars ?? 0); i++)
    sky.push(
      `<circle cx="${n(486 + random() * 330)}" cy="${n(10 + random() * 96)}" r="${n(0.7 + random() * 0.8)}" fill="#ffeec9" opacity="${n(0.45 + random() * 0.45)}"/>`,
    );

  const wrap = (inner) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 384" fill="none">${defs(c)}${inner}</svg>`;
  return {
    svg: wrap(sky.join("") + `<g mask="url(#left)">${out.join("")}</g>`),
    // On a phone no text lies beside the scene, so it goes to the very edge.
    whole: wrap(
      sky.join("") +
        out
          .join("")
          .replaceAll('mask="url(#shore)"', 'clip-path="url(#water)"'),
    ),
    front: wrap(front.join("")),
  };
}

function defs({ grain, river, floor, dark, dragon, dawn }) {
  const [r, g, b] = grain;
  const stops = (list) =>
    list
      .map(
        ([at, colour, opacity = 1]) =>
          `<stop offset="${at}" stop-color="${colour}" stop-opacity="${opacity}"/>`,
      )
      .join("");
  return `<defs>
<filter id="paint" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="3" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="s"/><feTurbulence type="fractalNoise" baseFrequency=".55 .8" numOctaves="3" seed="9" result="n"/><feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 .86  0 0 0 0 .78  0 5.5 0 0 -3.15"/><feComposite in2="s" operator="in"/><feComponentTransfer result="light"><feFuncA type="linear" slope=".13"/></feComponentTransfer><feColorMatrix in="n" values="0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  5.5 0 0 0 -3.3"/><feComposite in2="s" operator="in"/><feComponentTransfer result="dark"><feFuncA type="linear" slope=".2"/></feComponentTransfer><feMerge><feMergeNode in="s"/><feMergeNode in="dark"/><feMergeNode in="light"/></feMerge></filter>
<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="1.3" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="dry" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".018 .3" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 7 0 0 -3.7" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
<filter id="torn" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".03 .22" numOctaves="4" seed="12" result="n"/><feColorMatrix in="n" values="0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 1" result="g"/><feComposite in="SourceGraphic" in2="g" operator="arithmetic" k2="6" k3="4" k4="-4.6"/></filter>
<filter id="glow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="hazy" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".7"/></filter>
<linearGradient id="river" x2="0" y2="1">${stops([
    [0, river[0]],
    [0.3, river[1]],
    [1, river[2]],
  ])}</linearGradient>
<linearGradient id="floor" gradientUnits="userSpaceOnUse" x2="0" y1="206" y2="384">${stops(
    [
      [0.2, floor[0]],
      [0.34, floor[1]],
      [0.55, floor[2]],
      [1, floor[3]],
    ],
  )}</linearGradient>
<radialGradient id="lamp">${stops([
    [0, "#ffe2a0", 0.8],
    [0.35, "#ffc979", 0.28],
    [1, "#ffc979", 0],
  ])}</radialGradient>
${
  dawn
    ? `<radialGradient id="dawn">${stops([
        [0, "#ffcfa0", 0.85],
        [0.4, "#f0a992", 0.5],
        [1, "#c58ba0", 0],
      ])}</radialGradient>
`
    : ""
}<radialGradient id="pool">${stops([
    [0, "#ffd08a", 0.72],
    [0.55, "#ffb76f", 0.25],
    [1, "#ffb76f", 0],
  ])}</radialGradient>
<radialGradient id="deep">${stops([
    [0.5, dark],
    [0.62, dark, 0.88],
    [0.76, dark, 0.5],
    [0.89, dark, 0.14],
    [1, dark, 0],
  ])}</radialGradient>
<linearGradient id="dusk" x2="0" y2="1">${stops([
    [0.3, dark, 0.75],
    [1, dark, 0],
  ])}</linearGradient>
<clipPath id="water"><rect x="380" y="200" width="520" height="200"/></clipPath>
<clipPath id="under"><path d="M380 211Q600 208 700 207.5T892 206V400H380Z"/></clipPath>
<linearGradient id="fade">${stops([
    [0, "#000"],
    [0.42, "#fff"],
  ])}</linearGradient>
<mask id="shore" maskUnits="userSpaceOnUse" x="380" y="200" width="520" height="200"><rect x="380" y="200" width="520" height="200" fill="url(#fade)" filter="url(#torn)"/></mask>
<linearGradient id="in">${stops([
    [0.02, "#000"],
    [0.22, "#fff"],
  ])}</linearGradient>
<mask id="left" maskUnits="userSpaceOnUse" x="0" y="0" width="900" height="400"><rect x="400" width="500" height="400" fill="url(#in)"/></mask>
</defs>`;
}
