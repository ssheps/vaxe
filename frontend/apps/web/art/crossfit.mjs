/**
 * Cross-training as far as a crab can do it. The shell does not bend, so there are
 * only four things to do: sink on the legs, jump, lean with the legs of one side in
 * the air and work with the claws. Every value is a function of time.
 *
 * dip   0 stands, 1 the shell lies on the sand
 * hop   above the sand, in units of a drawn crab
 * lean  degrees, to the right
 * left, right   degrees a claw is turned from "up": 40 rests, 100 lies on the sand
 * lifts         the same for the legs of one side, up
 */
import * as path from "../features/city/nha-trang/night-path.ts";
import { smooth } from "../features/city/scene/camera.ts";

const { CALLS, TRAINS, SQUATS, SHUTTLE, LIFTS, BURPEES, BOWS, SCATTER } = path;
export const REST = 40;
const UP = -8;
const FLAT = 100;
/** Goes from 0 to 1 between a and b, waits and is 0 again between c and d. */
const wave = (t, a, b, c, d) => smooth(a, b, t) - smooth(c, d, t);
const mix = (a, b, k) => a + (b - a) * k;

/** Which repetition it is and the time in it; the others skip the first one. */
function turn(t, { from, beat, count }, skip) {
  const i = Math.floor((t - from) / beat);
  return i >= skip && i < count ? [i, t - from - i * beat] : undefined;
}

/** coach shows the first repetition alone, crew follows, little is late. */
export function trains(who, time) {
  const coach = who === "coach";
  const skip = coach ? 0 : 1;
  const late = (seconds) => (who === "little" ? time - seconds : time);
  const pose = { dip: 0, hop: 0, lean: 0, left: REST, right: REST };
  Object.assign(pose, { liftLeft: 0, liftRight: 0 });
  const claws = (v) => Object.assign(pose, { left: v, right: v });

  // It calls: the claws go up and stay there while they click.
  if (coach) {
    claws(mix(REST, UP, wave(time, CALLS - 0.5, CALLS, 15.4, 16)));
    // Then it shows with a claw where to stand.
    pose.left = mix(pose.left, 85, wave(time, 16.2, 16.6, 17.6, 18.1));
    pose.dip = 0.35 * wave(time, TRAINS - 1, TRAINS - 0.7, 20.3, 20.6);
  }
  let now = turn(late(0.8), SQUATS, skip);
  if (now) {
    const [, s] = now;
    const down = wave(s, 0.05, 0.5, 0.75, 1.3);
    pose.dip = 0.95 * down;
    claws(mix(REST, 4, down));
  }
  now = turn(coach ? time : late(path.LATE("little")), SHUTTLE, 0);
  if (now) {
    const [i, s] = now;
    if (coach) {
      // It only shows the side, like a conductor.
      const one = i % 2 ? "left" : "right";
      pose[one] = mix(REST, UP, wave(s, 0, 0.35, 0.9, 1.4));
      pose.dip = 0.3 * wave(s, 0.9, 1.1, 1.2, 1.5);
    } else if (i < SHUTTLE.count - 1) {
      // At the end of the way they touch the sand.
      const touch = wave(s, 0.9, 1.15, 1.25, 1.55);
      pose.dip = 0.8 * touch;
      pose[i % 2 ? "left" : "right"] = mix(REST, FLAT, touch);
    }
  }
  now = turn(late(0.35), LIFTS, skip);
  if (now) {
    const [i, s] = now;
    const up = wave(s, 0.05, 0.45, 0.7, 1.2);
    const right = i % 2 === 0;
    pose.lean = (right ? -11 : 11) * up;
    pose[right ? "liftRight" : "liftLeft"] = 38 * up;
    pose[right ? "right" : "left"] = mix(REST, UP, up);
    pose[right ? "left" : "right"] = mix(REST, 75, up);
  }
  now = turn(time, BURPEES, skip);
  if (now) {
    const [i, s] = now;
    const high = i === BURPEES.count - 1 ? 15 : 11;
    const flat = wave(s, 0.05, 0.4, 0.8, 1.15);
    const air = Math.min(1, Math.max(0, (s - 1.15) / 0.62));
    pose.dip = flat + 0.6 * wave(s, 1.75, 1.93, 1.95, 2.25);
    pose.hop = high * 4 * air * (1 - air);
    const reach = wave(s, 0.95, 1.3, 1.65, 2.1);
    claws(mix(mix(REST, FLAT, wave(s, 0.05, 0.4, 0.6, 0.95)), UP, reach));
  }
  if (coach) {
    // A bow to the sea, twice, the claws aside.
    for (const from of [BOWS, BOWS + 2.1]) {
      const bow = wave(time, from, from + 0.6, from + 1.1, from + 1.8);
      pose.lean -= 15 * bow;
      pose.dip += 0.5 * bow;
      if (bow) claws(mix(REST, 92, bow));
    }
  } else {
    // Applause: together and apart, five times in two seconds.
    const on = wave(time, BOWS - 0.2, BOWS + 0.2, SCATTER - 0.8, SCATTER - 0.3);
    const clap = 0.5 - 0.5 * Math.cos(((time - BOWS) * 2 * Math.PI) / 0.4);
    if (on) claws(mix(REST, mix(-22, 14, clap), on));
  }
  return pose;
}

/** The claws click: the coach calls, then all of them clap. */
export const CLICKS = {
  coach: [CALLS + 0.15, CALLS + 0.65, CALLS + 1.15, 14.6, 15.1],
};
