/**
 * Finds how the crabs rush about at night: short runs aside with stops, and nobody
 * runs through another. The ways are the same every time.
 *
 * Run: node art/scurry.mjs > features/city/nha-trang/night-runs.ts
 */
import { EYE, FOCUS, near, smooth } from "../features/city/scene/camera.ts";
import { shore } from "../features/city/nha-trang/shore.ts";

let seed = 11;
const random = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const between = (a, b) => a + random() * (b - a);
const [SCATTER, LOOP, FREEZE, CLIMBS, LINED] = [59.5, 72, 13, 11.5, 18.4];
const HEAP = { x: -60, z: 1310 };
const spots = {
  coach: { x: -60, z: 1296 },
  farA: { x: -290, z: 2054 },
  farB: { x: -200, z: 2054 },
  farC: { x: 8, z: 2054 },
  farD: { x: 98, z: 2054 },
  side: { x: -242, z: 1330 },
  nearA: { x: -270, z: 968 },
  nearB: { x: -178, z: 968 },
};
const STEP = 0.1;
const picture = ({ x, z }) => [x * near(z), EYE * near(z)];
/** A crab goes sideways: it gets nearer or farther only little by little. */
const aside = (a, b, most = 0.7) => {
  const [p, q] = [picture(a), picture(b)];
  return Math.abs(p[1] - q[1]) <= most * Math.abs(p[0] - q[0]) + 0.5;
};
const allowed = ({ x, z }) =>
  x > shore(z) + 48 && x < 112 && picture({ x, z })[0] < 50;
const at = (way, t) => {
  let spot = way.home;
  for (const [from, to, x, z] of way.runs) {
    if (t <= from) break;
    const k = smooth(from, to, t);
    const [p, q] = [near(spot.z), near(z)];
    const s = p + k * (q - p);
    spot = { x: (spot.x * p + k * (x * q - spot.x * p)) / s, z: FOCUS / s };
  }
  return spot;
};
const close = (a, b, wide = 72, deep = 125) =>
  ((a.x - b.x) / wide) ** 2 + ((a.z - b.z) / deep) ** 2 < 1;

const found = {};
function free(who, way, from, to) {
  for (let t = from; t <= to; t += STEP) {
    const p = at(way, t);
    if (who !== "coach" && close(p, HEAP, 100, 190)) return false;
    for (const other of Object.values(found))
      if (close(p, at(other, t))) return false;
  }
  return true;
}
const time = (a, b, pace) =>
  Math.max(0.35, Math.hypot(a.x - b.x, (a.z - b.z) * 0.45) / pace);

function find(who) {
  const home = spots[who];
  const last = who === "coach" ? LOOP + CLIMBS - 1.1 : LOOP + FREEZE;
  const end = who === "coach" ? LOOP + CLIMBS : LOOP + LINED;
  const way = { home, runs: [] };
  let now = SCATTER + (who === "coach" ? 0.7 : between(0, 1.4));
  let p = home;
  let tries = 0;
  while (now < last - 0.5) {
    if (++tries > 4000) return;
    const z = p.z * Math.exp(between(-0.32, 0.32));
    const x = p.x + (random() < 0.5 ? -1 : 1) * between(70, 260);
    const next = { x, z: Math.min(2150, Math.max(950, z)) };
    if (!allowed(next) || !aside(p, next)) continue;
    const to = now + time(p, next, between(125, 190));
    if (to > last) continue;
    const pause = between(0.12, 0.7);
    way.runs.push([now, to, next.x, next.z]);
    if (free(who, way, now, to + pause)) [p, now] = [next, to + pause];
    else way.runs.pop();
  }
  // Home, by two runs at most.
  now = who === "coach" ? now : LOOP + FREEZE + between(0.7, 1.3);
  if (!free(who, way, last - 1, now)) return;
  for (let i = 0; i < 4000; i++) {
    const middle = {
      x: home.x + between(-260, 260),
      z: p.z + between(0, 1) * (home.z - p.z),
    };
    if (!allowed(middle) || !aside(p, middle, 0.9)) continue;
    if (!aside(middle, home, 0.9)) continue;
    const one = now + time(p, middle, 170);
    const two = one + 0.12 + time(middle, home, 170);
    if (two > end) continue;
    const trial = {
      home,
      runs: [
        ...way.runs,
        [now, one, middle.x, middle.z],
        [one + 0.12, two, home.x, home.z],
      ],
    };
    if (free(who, trial, now, LOOP + LINED + 2)) return trial;
  }
}

const order = Object.keys(spots);
search: for (let round = 0; ; round++) {
  if (round > 400) throw new Error("no ways");
  for (const who of order) delete found[who];
  for (const who of order) {
    let way;
    for (let i = 0; i < 12 && !way; i++) way = find(who);
    if (!way) continue search;
    found[who] = way;
  }
  break;
}
const line = ([a, b, x, z]) =>
  `[${a.toFixed(2)}, ${b.toFixed(2)}, ${Math.round(x)}, ${Math.round(z)}]`;
console.log(`/** Made by art/scurry.mjs: from, to, where. Seconds go on after the loop. */
export const RUNS: Record<string, [number, number, number, number][]> = {
${order.map((who) => `${who}: [${found[who].runs.map(line).join(",")}],`).join("\n")}
/** Hides behind the bush and comes when everybody is in the line. */
little: [[60.1, 61.7, 150, 900], [90.2, 92.2, -92, 968]],
};`);
