/**
 * Brushes for the places: every city is drawn with the same paper, paint and
 * leaves, and with the same far point, so the same people can walk there.
 */
import * as camera from "../features/city/scene/camera.ts";

export const FAR = [camera.FAR.x, camera.FAR.y];
export const { EYE, FOCUS } = camera;

/** A repeatable random number, so a new run draws the same picture. */
function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const n = (v) => String(+v.toFixed(1));
export const p = ([x, y]) => `${n(x)} ${n(y)}`;
export const ground = (x, h, z) => [
  FAR[0] + (x * FOCUS) / z,
  FAR[1] + ((EYE - h) * FOCUS) / z,
];
/** From a point drawn at the lower edge towards the far point. */
export const to = (x, y, s) => [
  FAR[0] + (x - FAR[0]) * s,
  FAR[1] + (y - FAR[1]) * s,
];

/** Everything painted goes to `out` in its order. */
export function brush(seed = 7) {
  const random = dice(seed);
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

  return { out, random, pick, add, path, line, area, box, group, paint };
}

export function leaves(path, random) {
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
  return { frond };
}

export function smallPalm(path, frond, [low, high, trunk], x, y, h) {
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

export function defs({ grain, river, floor, dark, dragon, dawn }) {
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
