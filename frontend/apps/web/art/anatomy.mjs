/**
 * What a drawn body can do. The reasons and the sources are in the document
 * rules-motion, this file only counts. art/watch.mjs takes the samples.
 */
import {
  FOCUS,
  LANE,
  PERSON,
  UNIT,
  WIDTH,
} from "../features/city/scene/camera.ts";

/** Metres in one unit of the ground and in one unit of a drawn person. */
export const METRE = PERSON / 1.65;
const DRAWN = UNIT / METRE;

export const LIMITS = {
  elbow: 150, // it never folds farther, degrees
  across: 60, // the upper arm in front of the chest
  shoulderSpeed: 330, // degrees a second, a calm scene
  elbowSpeed: 380,
  palmSpeed: 2.6, // metres a second against the body
  stretch: 1.03, // a bone gets shorter in perspective, never longer
  shoulder: 1.5, // how far an arm may leave the body, units of the figure
  cup: 30, // or the coffee is on the ground
  held: 2.5, // from the palm to the thing it holds, units of the figure
  walk: 1.9, // metres a second
  step: 0.9, // metres at most
  run: { walk: 3.4, step: 1.3 }, // the same for someone who jogs
  mince: 0.34, // metres at least, of a grown-up who is on the way
  // The same for those who play volleyball: estimates, see the document. They stand
  // sideways, so what is forward for them is across the body in the picture.
  play: { elbowSpeed: 900, shoulderSpeed: 900, palmSpeed: 11, across: 125 },
  works: 0.25, // the same for someone who works and steps a little at a time
  paws: [4, 40], // from step to step of a pet, units of its figure; a leg is 18
  sit: 1.2, // seconds to sit down or to stand up, at least
};

const wrapped = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const shown = (o) => o > 0.1;

/**
 * How far the elbow folds, at least. A bone that looks shorter goes to the viewer
 * or away, so two bones over each other in the picture may be far apart.
 */
function folded({ fore, bones }) {
  const [a, b] = bones.map((v) => Math.min(1, v));
  const flat = a * b * Math.cos((fore * Math.PI) / 180);
  const deep = Math.sqrt((1 - a * a) * (1 - b * b));
  return (Math.acos(Math.min(1, flat + deep)) * 180) / Math.PI;
}

const within = (spans = [], t) => spans.some(([a, b]) => t >= a && t <= b);

/** Everything of one kind close in time is one finding, with its worst moment. */
class Findings {
  list = [];
  add(who, what, t, value, limit) {
    const last = this.list.find(
      (f) =>
        f.who === who && f.what === what && t > f.from - 1.5 && t < f.to + 1.5,
    );
    if (last) {
      last.to = Math.max(last.to, t);
      const worse = limit > Math.abs(value) ? -1 : 1;
      if (worse * Math.abs(value) > worse * Math.abs(last.value)) {
        last.value = value;
        last.at = t;
      }
    } else this.list.push({ who, what, from: t, to: t, at: t, value, limit });
  }
}

function arms(found, { names, rows, step, plays }) {
  names.arms.forEach(({ who, side }, i) => {
    let last;
    for (const { t, arms, lit } of rows) {
      const now = arms[i];
      if (!shown(now.seen * (lit[names.arms[i].company] ?? 1))) {
        last = undefined;
        continue;
      }
      const { upper, fore, palm } = now;
      const fold = folded(now);
      const length = Math.max(...now.bones);
      const say = (what, value, limit) => found.add(who, what, t, value, limit);
      if (fold > LIMITS.elbow) say("elbow folds too far", fold, LIMITS.elbow);
      if (now.shoulder > LIMITS.shoulder)
        say("arm leaves the body", now.shoulder, LIMITS.shoulder);
      const most = within(plays, t) ? { ...LIMITS, ...LIMITS.play } : LIMITS;
      if (-side * upper < -most.across && Math.abs(upper) < 120)
        say("upper arm goes through the chest", upper, most.across);
      if (length > LIMITS.stretch)
        say("bone gets longer", length, LIMITS.stretch);
      if (now.cup && shown(now.cup.seen) && Math.abs(now.cup.tilt) > LIMITS.cup)
        say("cup spills", now.cup.tilt, LIMITS.cup);
      if (now.held > LIMITS.held)
        say("hand is off the thing it holds", now.held, LIMITS.held);
      if (last) {
        // A bone that points to the viewer turns quickly only in the picture.
        const speed = (a, b, i) =>
          (Math.abs(wrapped(a - b)) * Math.min(1, now.bones[i])) / step;
        const fast = [
          [
            "shoulder is too fast",
            speed(upper, last.upper, 0),
            "shoulderSpeed",
          ],
          ["elbow is too fast", speed(fore, last.fore, 1), "elbowSpeed"],
          [
            "hand is too fast",
            (Math.hypot(palm.x - last.palm.x, palm.y - last.palm.y) * DRAWN) /
              step,
            "palmSpeed",
          ],
        ];
        for (const [what, value, limit] of fast)
          if (value > most[limit]) say(what, value, most[limit]);
      }
      last = now;
    }
  });
}

/** From here on a leg is no longer than a finger nail: nobody counts the steps. */
const AWAY = 2400;

/** Where the layer of a walker puts the feet on the ground. */
export function ground({ size, shift }) {
  const z = (FOCUS * UNIT) / size;
  return { x: LANE + (shift * WIDTH * z) / FOCUS / 100, z };
}

function walkers(found, samples) {
  const { names, rows, step, works = [], runs = [], plays } = samples;
  names.companies.forEach((company, i) => {
    const legs = names.legs.flatMap((leg, j) =>
      leg.company === company ? [j] : [],
    );
    /** Far in the dark or behind the edge nobody sees how they walk. */
    const at = rows.map(({ companies }) => ground(companies[i]));
    const sees = ({ lit, companies }, n) =>
      (lit[company] ?? 1) > 0.2 && companies[i].shift < 15 && at[n].z < AWAY;
    const way = (a, b) =>
      Math.hypot(at[b].x - at[a].x, at[b].z - at[a].z) / METRE;
    const lifted = (row, j) => {
      const { seen, bent } = row.legs[j];
      return shown(seen) && !row.stands[company] && bent < 0.97;
    };
    const most = runs.includes(company) ? LIMITS.run : LIMITS;
    /** Moments when a foot leaves the ground. */
    const steps = [];
    for (let n = 1; n < rows.length; n++) {
      if (!sees(rows[n], n) || !sees(rows[n - 1], n - 1)) continue;
      const { t } = rows[n];
      const speed = way(n - 1, n) / step;
      if (speed > most.walk)
        found.add(company, "walks too fast", t, speed, most.walk);
      if (legs.some((j) => lifted(rows[n], j) && !lifted(rows[n - 1], j)))
        steps.push(n);
    }
    for (let k = 4; k < steps.length; k++) {
      const [a, b] = [steps[k - 4], steps[k]];
      let long = 0;
      for (let n = a + 1; n <= b; n++) long += way(n - 1, n) / 4;
      // After a stop the steps are counted anew.
      const least = works.includes(company) ? LIMITS.works : LIMITS.mince;
      // In a game feet shift a little all the time.
      const shifts = within(plays, rows[a].t) || within(plays, rows[b].t);
      if (rows[b].t - rows[a].t < 4 && long < least && !shifts)
        found.add(company, "minces", rows[b].t, long, least);
    }
    // The feet may not wait while the body goes.
    let slid = 0;
    for (let n = 1; n < rows.length; n++) {
      if (steps.includes(n) || !sees(rows[n], n)) slid = 0;
      else slid += way(n - 1, n);
      if (slid > most.step && legs.length)
        found.add(company, "slides without a step", rows[n].t, slid, most.step);
    }
    // While a foot is up, the body goes; otherwise the step is out of time.
    const ups = rows.flatMap((row, n) =>
      n && sees(row, n) && legs.some((j) => lifted(row, j)) ? [n] : [],
    );
    const goes = ups.filter((n) => way(n - 1, n) / step > 0.12).length;
    const share = ups.length ? goes / ups.length : 1;
    if (share < 0.8)
      found.add(company, "steps when it stands", rows[ups[0]].t, share, 0.8);
  });
}

function sitting(found, { names, rows }) {
  names.sinks.forEach(({ who }, i) => {
    const depth = rows.map(({ sinks }) => sinks[i]);
    const [low, high] = [Math.min(...depth), Math.max(...depth)];
    if (high - low < 8) return;
    const part = depth.map((v) => (v - low) / (high - low));
    let edge = 0;
    for (let n = 1; n < part.length; n++) {
      const still = part[n] < 0.02 || part[n] > 0.98;
      if (!still) continue;
      const crossed = Math.abs(part[n] - part[edge]) > 0.9;
      const long = rows[n].t - rows[edge].t;
      if (crossed && long < LIMITS.sit)
        found.add(who, "sits or stands up too fast", rows[n].t, long, 1.2);
      edge = n;
    }
  });
}

/** Everything a body cannot do in this scene. */
/** A pet puts its paws as often as its way needs. */
function pets(found, { names, rows }) {
  names.pets?.forEach(({ who }, i) => {
    let steps = [];
    for (let n = 1; n < rows.length - 1; n++) {
      const [a, b, c] = [n - 1, n, n + 1].map((k) => rows[k].pets[i]);
      const moved = Math.hypot(c.x - b.x, c.y - b.y) / c.size;
      if (![a, b, c].every(({ seen }) => shown(seen)) || moved < 0.4) {
        steps = [];
        continue;
      }
      // A short way without a single step is a finding as well.
      steps.at(-1)?.push(moved);
      const turns = (b.paw - a.paw) * (c.paw - b.paw) <= 0;
      if (turns || !steps.length) steps.push([]);
      const last = steps.at(turns ? -2 : -1) ?? [];
      const way = last.reduce((sum, v) => sum + v, 0);
      const [least, most] = LIMITS.paws;
      if (way > most) found.add(who, "paws are too slow", rows[n].t, way, most);
      if (turns && steps.length > 2 && way < least)
        found.add(who, "paws are too fast", rows[n].t, way, least);
    }
  });
}

export function check(samples) {
  const found = new Findings();
  arms(found, samples);
  walkers(found, samples);
  sitting(found, samples);
  pets(found, samples);
  return found.list.sort((a, b) => a.from - b.from);
}

export const told = ({ who, what, from, to, at, value, limit }) =>
  `${from.toFixed(1)}–${to.toFixed(1)} s  ${who}: ${what}, ${value.toFixed(2)} at ${at.toFixed(2)} s, limit ${limit}`;
