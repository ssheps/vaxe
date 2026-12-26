/**
 * The work of the sweeper, counted before it is written down by art/motion.mjs.
 * The broom goes along the ground and only what it meets moves: a leaf is pushed
 * before the twigs, slides on by itself when they slow down, and lies still.
 */
import {
  EYE,
  FAR,
  SITS,
  above,
  along,
  near,
  onPicture,
  pose,
  smooth,
} from "../features/city/da-nang/camera.ts";
import { LIES } from "./cat.mjs";
import { lamps, light } from "../features/city/da-nang/lamplight.ts";
import {
  BACK,
  BEAT,
  CAT,
  GONE,
  LITTER,
  LOOP,
  PETS,
  REST,
  RISE,
  SEAT,
  SIT,
  SWING,
  stand,
  swings,
} from "../features/city/da-nang/night-path.ts";

const turn = Math.PI / 180;
const wave = (i, salt) => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

// The way of the broom.

const REACH = { behind: 26, short: 10 };

/** One swing on the ground: from behind the heap to where the heap has to be. */
export function track({ heap, next }) {
  const way = { x: next.x - heap.x, z: next.z - heap.z };
  const long = Math.hypot(way.x, way.z);
  const dir = { x: way.x / long, z: way.z / long };
  const length = REACH.behind + long - REACH.short;
  const from = {
    x: heap.x - dir.x * REACH.behind,
    z: heap.z - dir.z * REACH.behind,
  };
  return { from, dir, length };
}
/** Slow at both ends, quick in the middle. */
const gone = (tau) => smooth(0, SWING, tau);

/** A point of the ground as she would touch it: in units of the drawn person. */
function touched(p, spot) {
  const { x, y } = along(p, spot);
  const { size } = pose(p);
  return { x: x / size, y: y / size };
}

// The body. Angles are those of CSS: more is clockwise, an arm hangs at 0.

const SHOULDER = { x: 9.6, y: -71 };
const [UPPER, LOWER] = [12, 16.5];
/** Bends an arm so that the palm gets to the point. The elbow goes outwards or down. */
export function arm(side, sunk, to, out = 1) {
  const d = { x: to.x - side * SHOULDER.x, y: to.y - SHOULDER.y - sunk };
  const r = Math.min(UPPER + LOWER - 0.1, Math.max(5, Math.hypot(d.x, d.y)));
  const angle = (a, b, c) => Math.acos((a * a + b * b - c * c) / (2 * a * b));
  const aim = Math.atan2(-d.x, d.y);
  const upper = aim - side * out * angle(UPPER, r, LOWER);
  const lower = side * out * (Math.PI - angle(UPPER, LOWER, r));
  const near0 = (a) => ((((a / turn + 180) % 360) + 360) % 360) - 180;
  return [near0(upper), near0(lower)];
}

export const BROOM = 82;
/** The hands never leave their places on the stick: far from the twigs. */
export const HANDS = { left: 68, right: 78 };
/**
 * Where the stick crosses the body at the start and at the end of a swing to
 * the right and to the left. Found by a search for the calmest elbows.
 */
const GRIPS = {
  1: [
    { x: -8, y: -58 },
    { x: 0, y: -46 },
  ],
  [-1]: [
    { x: 8, y: -46 },
    { x: -4, y: -46 },
  ],
};
const hold = (head, tilt, far) => ({
  x: head.x + far * Math.sin(tilt * turn),
  y: head.y - far * Math.cos(tilt * turn),
});
const between = (a, b, k) => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
});

// The same swing by the near lamp for the whole way: farther away the difference
// is less than two points of the picture.
const sample = swings[50];
const base = stand(sample);
const { from: start, dir: way, length: whole } = track(sample);
const twigs = (k, side) => {
  const q = whole * k;
  const spot = { x: start.x + way.x * q, z: start.z + way.z * q };
  const { x, y } = touched(base, spot);
  return { x: side * x, y };
};
/**
 * The broom and the hands on it at a moment of the beat. After a swing she lifts
 * the broom and carries it to where the next swing begins.
 */
export function swing(tau, side = 1, next = -side) {
  const works = tau < SWING;
  const k = works ? gone(tau) : smooth(SWING, BEAT, tau);
  const head = works
    ? twigs(k, side)
    : between(twigs(1, side), twigs(0, next), k);
  if (!works) head.y -= 9 * Math.sin(Math.PI * k) ** 0.8;
  const grip = works
    ? between(...GRIPS[side], k)
    : between(GRIPS[side][1], GRIPS[next][0], k);
  const tilt = Math.atan2(grip.x - head.x, head.y - grip.y) / turn;
  const speed = works ? Math.sin((Math.PI * tau) / SWING) : 0;
  return {
    head,
    tilt,
    // The twigs stand on the ground and are left behind a little.
    twigs: -tilt - 13 * speed * side,
    left: arm(-1, 0, hold(head, tilt, HANDS.left)),
    right: arm(1, 0, hold(head, tilt, HANDS.right)),
  };
}

const SUNK = 15;
const LEANS = { head: { x: -41, y: 0 }, tilt: 11 };
/** As high on the leaning broom as a stretched arm gets. */
function high(sunk) {
  for (let far = HANDS.right; far > 20; far -= 0.5) {
    const { x, y } = hold(LEANS.head, LEANS.tilt, far);
    const reach = Math.hypot(x + SHOULDER.x, y - SHOULDER.y - sunk);
    if (y > SHOULDER.y + sunk && reach > 27) return far;
  }
  return 20;
}
/** How deep she sits: 0 stands, 1 sits. */
export const sits = (t) =>
  smooth(SIT, SIT + SITS, t) - smooth(RISE - SITS, RISE, t);

/** Where the palm lies on the cat: from behind the ears along the back. */
const seated = onPicture(SEAT, 0, 0);
const PALM = 2.3; // from the middle of the palm to the fur
export const fur = (k) => {
  // The back of the lying cat, she looks to the left: 14 is at the nape.
  const x = 13 - 18 * k;
  const back = 31 - LIES + 1.6 * (1 - k) ** 2;
  return {
    x: (CAT.lies - x * CAT.size - seated.x) / seated.size,
    y: (CAT.y - back * CAT.size - seated.y) / seated.size - PALM,
  };
};
/** The stroke goes along the fur, and the hand comes back above it. */
export function stroke(t) {
  const { from, stroke: long } = PETS;
  const k = ((((t - from) / long) % 1) + 1) % 1;
  if (k < 0.62) return fur(smooth(0, 0.62, k));
  const back = smooth(0.62, 1, k);
  const { x, y } = fur(1 - back);
  return { x, y: y - 2.6 * Math.sin(Math.PI * back) };
}

const ALONG = -84; // to the right and a little down
/** She leans the broom on the shoulder, holds it and strokes the cat. */
export function rest(t) {
  const calm = smooth(REST, REST + 0.9, t) - smooth(BACK - 0.9, BACK, t);
  const first = swing(0);
  const mix = (a, b) => a + (b - a) * calm;
  const head = {
    x: mix(first.head.x, LEANS.head.x),
    y: mix(first.head.y, LEANS.head.y) - 6 * Math.sin(Math.PI * calm),
  };
  const tilt = mix(first.tilt, LEANS.tilt);
  const sunk = SUNK * sits(t);
  const lap = { x: 7, y: -42 + sunk };
  const grip = hold(first.head, first.tilt, HANDS.right);
  const palm = {
    x: mix(grip.x, lap.x),
    y: mix(grip.y, lap.y),
  };
  // The hand goes to the cat by the joints and not along a line. The elbow is
  // outside and high all the time, so the forearm comes from above and it is the
  // palm that lies on the fur.
  const { from, to } = PETS;
  const pets = smooth(from - 1.6, from, t) - smooth(to, to + 1.6, t);
  const lies = arm(1, sunk, palm);
  const strokesCat = arm(1, sunk, stroke(Math.min(to, Math.max(from, t))));
  const right = lies.map((angle, i) => angle + (strokesCat[i] - angle) * pets);
  return {
    head,
    tilt,
    twigs: -tilt,
    sunk,
    left: arm(-1, sunk, hold(head, tilt, mix(HANDS.left, high(sunk)))),
    right,
    // The fingers bend in the wrist and lie along the back.
    fingers: [(ALONG - right[0] - right[1]) * pets, pets],
  };
}

// The leaves.

const STEP = 1 / 60;
/** By now all leaves are out of the picture with her. */
export const SWEPT = GONE + 0.6;
const WIDE = 17; // half of the broom, on the ground
const AHEAD = 9; // from the middle of the twigs to their front edge
const FRICTION = 620;

/** Where the broom is, if it touches the ground now. */
export function broomAt(t) {
  const one = swings.find(
    ({ beat }) => t >= beat * BEAT && t < beat * BEAT + SWING,
  );
  if (!one) return undefined;
  const { from, dir, length } = track(one);
  const tau = t - one.beat * BEAT;
  const q = length * gone(tau);
  const speed = (length * 6 * (tau / SWING) * (1 - tau / SWING)) / SWING;
  return { from, dir, q, speed, beat: one.beat };
}

const HEIGHT = (z) => EYE + (FAR.y + 18) / near(z); // the upper edge of the card
const SINKS = 58; // how fast a dry leaf falls
/** A leaf comes down in swings from side to side and lies down. */
function falling(i, spot, from) {
  const angle = wave(i, 1) * 360;
  const down = from + HEIGHT(spot.z) / SINKS;
  const phase = wave(i, 3) * 6;
  return {
    from,
    down,
    at(t) {
      const left = Math.max(0, down - t);
      const calm = smooth(0, 1.4, left);
      const swinging = left * 2.1 + phase;
      const height = Math.max(
        0,
        left * SINKS - 7 * calm * Math.sin(2 * swinging),
      );
      return {
        ...above(
          { x: spot.x + 24 * calm * Math.sin(swinging), z: spot.z },
          height,
        ),
        size: pose(spot).size,
        flat: 0.5 + 0.45 * calm * Math.abs(Math.cos(swinging)),
        angle: angle + 34 * calm * Math.cos(swinging),
        lit: 0.55 + 0.45 * Math.exp(-(((height - 150) / 160) ** 2)),
      };
    },
  };
}

/** Everything lies in the light of the lamps, or almost cannot be seen. */
const lit = (p) =>
  0.22 + 0.78 * Math.max(light(p), light(p, true), 0.9 - far(p) / 420);
const far = (p) =>
  Math.min(...lamps.map((l) => Math.hypot(p.x - l.x - 70, (p.z - l.z) * 0.8)));

/** The whole loop of one leaf: how it lies, is swept away and falls again. */
export function leaf(i) {
  const { swing: number, along: k, across } = LITTER[i];
  const { from, dir, length } = track(swings[number]);
  const spot = {
    x: from.x + dir.x * length * k - dir.z * across,
    z: from.z + dir.z * length * k + dir.x * across,
  };
  const p = { ...spot };
  const v = { x: 0, z: 0 };
  let angle = wave(i, 1) * 360;
  /** Every push from the first touch to the rest, nothing moves between them. */
  const pushes = [];
  let push;
  for (let n = 0; n * STEP <= SWEPT; n++) {
    const t = n * STEP;
    const broom = broomAt(t);
    if (broom) {
      const { dir: d } = broom;
      const o = { x: p.x - broom.from.x, z: p.z - broom.from.z };
      const q = o.x * d.x + o.z * d.z;
      const r = o.z * d.x - o.x * d.z;
      const edge = broom.q + AHEAD + 3 * wave(i, broom.beat);
      if (Math.abs(r) < WIDE && q > broom.q - AHEAD && q < edge) {
        if (push?.beat !== broom.beat) {
          push = { beat: broom.beat, from: t, a: { ...p }, turnedBy: 0 };
          pushes.push(push);
        }
        p.x += d.x * (edge - q);
        p.z += d.z * (edge - q);
        // A touch throws a dry leaf a little forward and aside.
        const kick = 1.04 + 0.12 * wave(i, broom.beat + 9);
        const aside = -r * 0.9 + 14 * (wave(i, broom.beat + 5) - 0.5);
        v.x = d.x * broom.speed * kick - d.z * aside;
        v.z = d.z * broom.speed * kick + d.x * aside;
      }
    }
    const speed = Math.hypot(v.x, v.z);
    if (speed === 0) continue;
    const slower = Math.max(0, speed - FRICTION * STEP) / speed;
    v.x *= slower;
    v.z *= slower;
    p.x += v.x * STEP;
    p.z += v.z * STEP;
    push.to = t + STEP;
    push.b = { ...p };
  }
  // From afar nobody sees a leaf turn.
  for (const one of pushes) {
    one.angle = angle;
    if (one.a.z < 1700)
      angle +=
        (i % 2 ? 1.4 : -1.2) * Math.hypot(one.b.x - one.a.x, one.b.z - one.a.z);
    one.turned = angle;
  }
  // Leaves come down one by one, first where she comes first.
  const begins = SWEPT + 0.4 + i * 4.8 + 2 * wave(i, 11);
  return { i, spot, pushes, fall: falling(i, spot, begins) };
}
export const leaves = LITTER.map((_, i) => leaf(i));

/** How a leaf lies on the ground. */
export const lying = (p, angle) => ({
  ...above(p, 0),
  size: pose(p).size,
  flat: 0.5,
  angle,
  lit: lit(p),
});

/** A leaf at a moment when it is on the ground, in the picture. */
export function leafAt({ spot, pushes, i }, t) {
  const last = pushes.findLast((one) => one.from <= t);
  if (!last) return lying(spot, wave(i, 1) * 360);
  const k = Math.min(1, (t - last.from) / (last.to - last.from));
  const eased = SLIDE(k);
  const mix = (a, b) => a + (b - a) * eased;
  return lying(
    { x: mix(last.a.x, last.b.x), z: mix(last.a.z, last.b.z) },
    mix(last.angle, last.turned),
  );
}
/** The same as ease-out in CSS: at once with the broom, then slower and slower. */
function SLIDE(k) {
  let [low, high] = [0, 1];
  for (let n = 0; n < 24; n++) {
    const u = (low + high) / 2;
    if (3 * (1 - u) * u * u * 0.58 + u ** 3 < k) low = u;
    else high = u;
  }
  return 3 * (1 - low) * low * low + low ** 3;
}
