/**
 * The exercise with a fan, counted before art/motion.mjs writes it down. People
 * are seen from behind, so the right hand is on the right. Lengths are units of a
 * drawn person, angles are those of CSS: 0 hangs down, more is clockwise.
 */
import {
  END,
  FIRST,
  JOIN,
  LAG,
  REST,
  ROUND,
  WELCOME,
} from "../features/city/da-nang/predawn-path.ts";
import { smooth } from "../features/city/da-nang/camera.ts";
import { arm } from "./sweeping.mjs";

/** A blade is a fifth of the open fan, 33 cm long. */
export const BLADE = 30;
export const BLADES = [-2, -1, 0, 1, 2];
const HIP = { x: 4.2, y: 41 };
const APART = 7.4;

/**
 * One round: the arms rise and the fan opens, the weight goes to the left and the
 * fan over the head, then to the right and the fan aside, all goes down again.
 * A hand is given by where the arm points and how far it is from the shoulder, so
 * it goes in an arc and the elbow does not stick out on the way.
 * [second, right arm, reach, left arm, reach, where the fan points, weight, how low]
 */
const KEYS = [
  [0, -7, 27.9, 7, 27.9, -4, 0, 0],
  [3.4, -124, 26.4, 66, 26, -142, 2.4, 1],
  [7.6, -186, 26.4, 48, 25.4, -196, -3.6, 2],
  [11.4, -92, 26.4, 135, 25.4, -118, 3.6, 2],
  [REST, -7, 27.9, 7, 27.9, -4, 0, 0],
];
const OPENS = [1.9, 2.7];
const CLOSES = [12.2, 13.2];

/** A smooth way through the moments: slower at them, but only the ends stop. */
function through(t) {
  if (t <= 0 || t >= REST) return KEYS[0].slice(1);
  const i = KEYS.findIndex((key) => key[0] > t);
  const [a, b] = [KEYS[i - 1], KEYS[i]];
  const long = b[0] - a[0];
  const k = (t - a[0]) / long;
  const slope = (n, j) => {
    const [before, after] = [KEYS[n - 1], KEYS[n + 1]];
    if (!before || !after) return 0;
    return (0.7 * (after[j] - before[j])) / (after[0] - before[0]);
  };
  return a.slice(1).map((from, n) => {
    const j = n + 1;
    const [p, q] = [slope(i - 1, j) * long, slope(i, j) * long];
    return (
      (2 * k ** 3 - 3 * k ** 2 + 1) * from +
      (k ** 3 - 2 * k ** 2 + k) * p +
      (3 * k ** 2 - 2 * k ** 3) * b[j] +
      (k ** 3 - k ** 2) * q
    );
  });
}

/** Everything about a body at this second of a round; a beginner moves less. */
function body(t, full = 1) {
  const [up, far, aside, wide, points, weight, low] = through(t).map((v, i) => {
    const rest = KEYS[0][i + 1];
    return i === 4 ? v : rest + (v - rest) * full;
  });
  // Over the head an arm goes on past 180°, it never spins back the long way.
  const past = ([upper, fore], side) => [
    side * upper > 90 ? upper - side * 360 : upper,
    fore,
  ];
  const hand = (side, aim, reach) => {
    const a = (aim * Math.PI) / 180;
    const to = {
      x: side * 9.6 - reach * Math.sin(a),
      y: -71 + reach * Math.cos(a),
    };
    return past(arm(side, 0, to), side);
  };
  const right = hand(1, up, far);
  const left = hand(-1, aside, wide);
  const open = smooth(...OPENS, t) * (1 - smooth(...CLOSES, t));
  return {
    right,
    left,
    // The wrist turns the fan against the forearm.
    fan: points - right[0] - right[1],
    open: BLADE * open,
    weight,
    low,
  };
}

/** The seconds of a round for the three who know it, and for the newcomer. */
export function pose(t, comes = false) {
  if (!comes) {
    const round = t < WELCOME ? (t - FIRST) % ROUND : (t - JOIN) % ROUND;
    const pause = t < FIRST || t >= END || (t >= WELCOME && t < JOIN);
    return body(pause ? 0 : round);
  }
  if (t < JOIN || t >= END) return body(0);
  const i = Math.floor((t - JOIN) / ROUND);
  return body(((t - JOIN) % ROUND) - LAG[i], [0.86, 0.94, 1][i]);
}

/** The feet stand still while the weight goes from one to the other. */
export function foot(t, side, comes = false) {
  const { weight, low } = pose(t, comes);
  const from = comes ? JOIN - 0.4 : FIRST - 1.6;
  // The left foot steps aside, then the right one, and back in the same order.
  const later = side > 0 ? 0.6 : 0;
  const [out, back] = [from + later, END + 0.6 + later];
  const apart = smooth(out, out + 0.6, t) * (1 - smooth(back, back + 0.6, t));
  const up = 4 * apart * (1 - apart);
  const x = side * (HIP.x + (APART - HIP.x) * apart);
  const tall = (HIP.y - low - 4 * up) / HIP.y;
  const aside = side * HIP.x + weight - x;
  const skew = (-Math.atan(aside / (HIP.y * tall)) * 180) / Math.PI;
  return { x, skew, tall };
}
