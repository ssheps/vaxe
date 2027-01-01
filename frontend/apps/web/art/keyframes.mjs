/**
 * Turns counted movement into keyframes. What moves is counted elsewhere:
 * art/motion.mjs writes the scenes of Da Nang, the files next to it those of Nha
 * Trang.
 */
import * as camera from "../features/city/scene/camera.ts";
import * as lamplight from "../features/city/da-nang/lamplight.ts";

const { lamps } = lamplight;
export const round = (v, digits = 3) => String(+v.toFixed(digits));

/** Keeps only the moments a straight line between neighbours cannot replace. */
export function thin(rows, slack) {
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
export function follow(spans, row, slack, step = 0.25) {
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
export function unwound(rows) {
  rows.forEach((row, i) => {
    for (let j = 1; i && j < row.length; j++)
      row[j] += 360 * Math.round((rows[i - 1][j] - row[j]) / 360);
  });
  return rows;
}

/** Several looks of one thing: those of the same moment get into one frame. */
export function together(rows) {
  const moments = new Map();
  for (const [t, text] of rows)
    moments.set(t, [...(moments.get(t) ?? []), text]);
  return [...moments]
    .sort(([a], [b]) => a - b)
    .map(([t, texts]) => [t, texts.join(" ")]);
}

export const frames = (name, loop, rows, print, digits = 3) =>
  `@keyframes ${name} {\n${rows
    .map(
      ([t, ...v]) => `  ${round((t / loop) * 100, digits)}% { ${print(...v)} }`,
    )
    .join("\n")}\n}`;

export const posed = (shift, size) =>
  `transform: translateX(${round(shift, 2)}%) scale(${round(size, 4)});`;
export const casted = (turn, wide, long) =>
  `transform: rotate(${round(turn, 1)}deg) scale(${round(wide)}, ${round(long)});`;
export const faded = (dark) => `opacity: ${round(dark)};`;
export const turned = (v) => `transform: rotate(${v}deg);`;
export const moved = (v) => `transform: ${v};`;

export const walk = (name, loop, spans, place) =>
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

export const casts = (name, loop, spans, shadow, loose = 1) => {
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
export const byLamps = (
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
export function gesture(
  name,
  loop,
  windows,
  rest,
  beats,
  step,
  lead,
  print = turned,
) {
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
export function hold(
  name,
  loop,
  windows,
  inside,
  outside,
  speed,
  print = moved,
) {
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
export const seen = (name, loop, windows, inside = true) =>
  hold(name, loop, windows, +inside, +!inside, 0.01, faded);

export const still = (selector, { shift, size }, light) =>
  `${selector} { --light: ${round(light, 2)}; ${posed(shift, size)} }`;
export const stillCast = (selector, s) =>
  `${selector} { opacity: ${round(s.dark)}; }\n${selector} .cast { ${casted(s.turn, s.wide, s.long)} }`;

export const LAUGH = [
  "translateY(0px) rotate(0deg)",
  ["translateY(-1.6px) rotate(-5deg)", "translateY(0.6px) rotate(-2deg)"],
];

/** Two bones, each with its angle and its length in the picture. */
export const upper = (u, a) =>
  moved(`rotate(${round(u, 1)}deg) scaleY(${round(a, 2)})`);
export const fore = (a, f, b) =>
  moved(
    `scaleY(${round(1 / round(a, 2), 2)}) rotate(${round(f, 1)}deg) scaleY(${round(b, 2)})`,
  );

/** The whole loop cut at these moments. */
export const spansOf = (loop, cuts) => {
  const all = [...new Set([0, ...cuts, loop])].sort((a, b) => a - b);
  return all
    .slice(1)
    .map((t, i) => [all[i], t])
    .filter(([a, b]) => b - a > 0.02);
};
export const placed = (shift, rise, size) =>
  `transform: translate(${round(shift, 2)}%, ${round(-rise, 2)}%) scale(${round(size, 4)});`;
/** One of several looks at a time; the loop ends with the look it begins with. */
export const switched = (name, loop, looks, look) => {
  const is = (i) => +(looks[i][1] === look);
  const rows = looks.flatMap(([t], i) =>
    i
      ? [
          [t, is(i - 1)],
          [t + 0.01, is(i)],
        ]
      : [[0, is(0)]],
  );
  return frames(name, loop, [...rows, [loop, is(looks.length - 1)]], faded);
};

/** Somebody on the ground that is this much higher than the sand. */
export const stood = (p, climbs) => {
  const { shift, size } = camera.pose(p);
  return [
    shift,
    (100 * climbs * camera.near(p.z)) / camera.WIDTH / (384 / 880),
    size,
  ];
};
