import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { motion } from "../art/motion.mjs";
import * as cat from "../art/cat.mjs";
import * as sweeping from "../art/sweeping.mjs";
import { above, onPicture, pose } from "../features/city/da-nang/camera.ts";
import * as day from "../features/city/da-nang/day-path.ts";
import * as evening from "../features/city/da-nang/evening-path.ts";
import { light, shadow } from "../features/city/da-nang/lamplight.ts";
import * as golden from "../features/city/da-nang/golden-path.ts";
import * as late from "../features/city/da-nang/late-path.ts";
import * as night from "../features/city/da-nang/night-path.ts";
import * as predawn from "../features/city/da-nang/predawn-path.ts";
import * as sunrise from "../features/city/da-nang/sunrise-path.ts";
import * as breakfast from "../art/breakfast.mjs";
import * as dance from "../art/dance.mjs";
import * as fans from "../art/fans.mjs";
import * as game from "../art/shuttle.mjs";

const scenes = {
  evening,
  day,
  golden: { ...golden, actors: golden.casts.flat() },
  late,
  night,
  predawn,
  sunrise,
};
const folder = `${import.meta.dirname}/../features/city/da-nang`;
const bare = (css) => css.replaceAll(/\s+/g, "");

for (const [name, { actors, START, LOOP }] of Object.entries(scenes)) {
  test(`the movement of the ${name} is the counted one`, async () => {
    const css = await readFile(`${folder}/${name}-motion.css`, "utf8");
    // Prettier breaks lines and selectors, the numbers must stay the same.
    assert.equal(bare(css), bare(motion(name)));
  });

  test(`the moments of the ${name} go one after another`, () => {
    // Two frames of one moment become one, and a sudden change turns into a fade.
    for (const [, one, body] of motion(name).matchAll(
      /@keyframes ([\w-]+) \{\n([^@]*)\n\}/g,
    )) {
      const moments = [...body.matchAll(/^ {2}([\d.]+)%/gm)].map((m) => +m[1]);
      assert.ok(moments.length > 1, one);
      moments.forEach((now, i) =>
        assert.ok(!i || now > moments[i - 1], `${one} ${now}%`),
      );
    }
  });

  test(`two movements of the ${name} never share a name`, () => {
    const names = motion(name).match(/(?<=@keyframes )[\w-]+/g);
    assert.equal(new Set(names).size, names.length);
  });

  test(`every movement named in the ${name} exists`, async () => {
    const css = await readFile(`${folder}/${name}.css`, "utf8");
    const made = new Set((motion(name) + css).match(/(?<=@keyframes )[\w-]+/g));
    const used = [...css.matchAll(/animation-name: ([\w-]+)/g)].map(
      (m) => m[1],
    );
    assert.ok(used.length > 8);
    for (const one of used) assert.ok(made.has(one), one);
  });

  test(`the guest finds the ${name} already going on`, () => {
    assert.ok(START >= 0 && START < LOOP);
    assert.ok(actors.some((one) => one.light(START) > 0.4));
  });
}

test("the friends are bright after a lamp and dark under the bridge", () => {
  const at = (seconds) => light(evening.place(seconds));
  assert.ok(at(10) > 0.9);
  assert.ok(at(18) < 0.6);
  assert.ok(at(26.5) > 0.9);
  assert.equal(at(70), 0);
});

test("the first friend waits and then all three walk side by side", () => {
  const { waits, place, MEET } = evening;
  assert.ok(MEET > 8 && MEET < 13);
  assert.ok(Math.abs(waits(4).x - place(4).x) > 40);
  for (const t of [MEET, MEET + 10, MEET + 40])
    assert.deepEqual(waits(t), place(t));
});

test("nobody disappears in front of the guest", () => {
  // The support of the bridge, the dark or the edge of the card hides everyone.
  const { PIER, GONE, place } = day;
  for (const t of [0, GONE - 0.01]) {
    const { x, y, size } = onPicture(place(t), 0, 0);
    assert.ok(x - 11 * size > PIER.x && x + 11 * size < PIER.x + PIER.width);
    assert.ok(y < PIER.foot);
  }
  assert.equal(light(night.place(0), true), 0);
  assert.ok(pose(night.place(night.GONE - 0.01)).shift > 18);
});

test("he only gets smaller until the support of the bridge", () => {
  const { RISE, GONE, place } = day;
  const sizes = [];
  for (let t = RISE + 0.5; t < GONE; t += 0.5) sizes.push(pose(place(t)).size);
  assert.ok(sizes.every((size, i) => !i || size < sizes[i - 1]));
  assert.ok(sizes.at(-1) < sizes[0] / 5);
});

test("he turns to the bench through the side, and the feet go with him", () => {
  const { COME, SIT, TURNS, LOOP } = day;
  const css = motion("day");
  const rows = (name) => {
    const body = css.split(`@keyframes day-${name} {`)[1].split("\n}")[0];
    return [...body.matchAll(/([\d.]+)% \{ (.*) \}/g)].map(([, at, look]) => ({
      t: (+at / 100) * LOOP,
      wide: +/scaleX\(([\d.]+)\)/.exec(look)?.[1],
      seen: +/opacity: ([\d.]+)/.exec(look)?.[1],
      tall: +/scaleY\(([\d.]+)\)/.exec(look)?.[1],
    }));
  };
  // Nobody gets as thin as a sheet of paper: the side is a drawing of its own.
  for (const name of ["front", "side", "back"])
    for (const { wide } of rows(name)) assert.ok(wide >= 0.7, name);
  const side = rows("side").filter(({ seen }) => seen);
  assert.ok(side.at(-1).t - side[0].t > 0.3);
  // Each foot leaves the ground twice, never both at a time.
  const lifts = ["foot-a", "foot-b"].flatMap((name) =>
    rows(name).filter(({ tall }) => tall < 1),
  );
  assert.equal(lifts.length, 4);
  const times = lifts.map(({ t }) => t).sort((a, b) => a - b);
  times.forEach((t, i) => {
    assert.ok(t > COME && t < COME + TURNS);
    assert.ok(!i || t - times[i - 1] > 0.3);
  });
  assert.ok(SIT - 0.6 >= COME + TURNS - 0.2);
});

test("gulls fly away into the sky and never stop", () => {
  const { FLOCK, gull, gulls } = day;
  for (const i of gulls) {
    let last = gull(i, 0);
    for (let t = 0.25; t < FLOCK.GONE; t += 0.25) {
      const now = gull(i, t);
      assert.ok(now.size < last.size && now.y < 160);
      last = now;
    }
    assert.ok(last.size * FLOCK.SPAN < 1.5);
  }
});

test("she never jumps from one place to another", () => {
  for (let t = 0; t < night.GONE - 0.02; t += 0.01) {
    const [a, b] = [night.place(t), night.place(t + 0.01)];
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.5, String(t));
  }
});

test("on the way to the bench nothing covers it", () => {
  const { BENCH, BEAT, REST, place, swings } = night;
  const { x: edge, y: foot } = above({ x: BENCH.left, z: BENCH.front }, 0);
  const top = above({ x: BENCH.left, z: BENCH.back }, BENCH.high).y;
  // Farther than the bench, or already nearer than its front side.
  const free = (y) => y < top || y > foot;
  for (let t = 0; t < REST - 0.01; t += 0.05) {
    const beat = Math.floor(t / BEAT + 1e-6);
    const { head } = sweeping.swing(t - beat * BEAT, swings[beat].side);
    // The hat is the widest part of her, the twigs are the widest of the broom.
    for (const [x, y, wide] of [
      [0, 0, 18],
      [head.x, head.y, 9.5],
    ]) {
      const at = onPicture(place(t), x, y);
      assert.ok(free(at.y) || at.x + wide * at.size < edge, `${t}: ${at.x}`);
    }
    for (const leaf of sweeping.leaves) {
      const { x, y, size } = sweeping.leafAt(leaf, t);
      assert.ok(free(y) || x + 7 * size < edge, `leaf ${leaf.i}, ${t}`);
    }
  }
});

test("leaves fall on the promenade and not through the bench", () => {
  const edge = above({ x: night.BENCH.left, z: night.BENCH.front }, 0).x;
  for (const { i, spot, fall } of sweeping.leaves) {
    assert.ok(spot.x > -300, `leaf ${i} is behind the railing`);
    for (let t = fall.from; t <= fall.down; t += 0.05) {
      const { x, y, size } = fall.at(t);
      assert.ok(y < 310 || x + 7 * size < edge, `leaf ${i}`);
    }
  }
});

test("she walks on the promenade between the railing and the bench", () => {
  for (let t = 0; t < night.REST; t += 0.1) {
    const { x } = night.place(t);
    assert.ok(x > -260 && x < -80, `${t}: ${x}`);
  }
});

test("she strokes the cat with the palm down", () => {
  const { SIT, RISE, PETS } = night;
  let last;
  for (let t = SIT + 2; t < RISE; t += 0.05) {
    const { right, fingers, sunk } = sweeping.rest(t);
    const [upper, whole] = [right[0], right[0] + right[1]];
    // Less than 0 is away from the chest for this arm.
    assert.ok(upper < 2, `${t}: ${upper}`);
    right.forEach((v, i) => assert.ok(!last || Math.abs(v - last[i]) < 14));
    last = right;
    if (t < PETS.from || t > PETS.to) continue;
    // The forearm comes from above, the elbow is not over the shoulder.
    assert.ok(whole > -65 && whole < 5, `${t}: ${whole}`);
    assert.ok(upper > -112, `${t}: ${upper}`);
    // The wrist bends as far as a wrist can, the fingers lie along the back.
    assert.ok(fingers[0] < 0 && fingers[0] > -80, `${t}: ${fingers[0]}`);
    const [a, b] = [upper, whole].map((v) => (v * Math.PI) / 180);
    const palm = {
      x: 9.6 - 12 * Math.sin(a) - 16.5 * Math.sin(b),
      y: sunk - 71 + 12 * Math.cos(a) + 16.5 * Math.cos(b),
    };
    const to = sweeping.stroke(t);
    assert.ok(Math.hypot(palm.x - to.x, palm.y - to.y) < 0.3, `${t}`);
  }
  assert.ok(night.CAT.settles + 1.1 < PETS.from && PETS.to < night.CAT.rises);
});

test("the paws of a cat do not slide and stay on the ground", () => {
  const { HIPS, TROT, WALK, bounce, foot, footOf, leg } = cat;
  const runs = [
    { gait: TROT, way: 3 * TROT.stride, end: Infinity, drop: bounce },
    { gait: WALK, way: 44, end: 44, drop: () => 0 },
  ];
  for (const { gait, way, end, drop } of runs)
    for (const name of Object.keys(HIPS)) {
      let stood;
      for (let at = 0; at <= way; at += 0.25) {
        const { up, x } = foot(gait, name, at, end);
        const drawn = footOf(name, leg(name, { x, up }, drop(at)), drop(at));
        assert.ok(drawn.y < 0.6, `${name} ${at}: ${drawn.y}`);
        // The feet stay under the body: neither before the nose nor behind it.
        assert.ok(Math.abs(drawn.x - HIPS[name]) < 13, `${name} ${at}`);
        const place = up === 0 ? drawn.x + at : undefined;
        if (place !== undefined && stood !== undefined)
          assert.ok(Math.abs(place - stood) < 0.6, `${name} ${at} slides`);
        stood = place;
      }
    }
  for (const name of Object.keys(HIPS))
    assert.ok(Math.abs(foot(WALK, name, 44, 44).x) < 0.01, name);
});

test("the cat goes back to her place only behind the sweeper", () => {
  const { CAT, LOOP, catAt, place } = night;
  let last = CAT.lies;
  for (let t = CAT.sits; t < LOOP; t += 0.05) {
    const x = catAt(t, CAT.waits - CAT.lies);
    if (Math.abs(x - last) > 0.01)
      assert.ok(Math.abs(above(place(t), 0).x - x) < 6, `${t}: ${x}`);
    last = x;
  }
  assert.equal(last, CAT.waits);
});

test("the running cat goes as fast as she steps", () => {
  const { RUN, RUN_TIME, TROTS, catPlace } = evening;
  for (let t = RUN; t < RUN + RUN_TIME - 0.1; t += 0.1) {
    const [a, b] = [catPlace(t), catPlace(t + 0.05)];
    const speed = (b.x - a.x) / a.size / 0.05;
    assert.ok(Math.abs(speed / TROTS - 1) < 0.02, `${t}: ${speed}`);
  }
});

test("only the broom moves a leaf", () => {
  const { BEAT, SWING, place, swings } = night;
  for (const { i, pushes } of sweeping.leaves) {
    assert.ok(pushes.length > 5, `leaf ${i}`);
    for (const { beat, from, to, a } of pushes) {
      const tau = from - beat * BEAT;
      assert.ok(tau >= 0 && tau < SWING && to - beat * BEAT < SWING + 0.35);
      // At the first touch the drawn broom is where the leaf lies.
      const { side } = swings.find((one) => one.beat === beat);
      const { head } = sweeping.swing(tau, side);
      const twigs = onPicture(place(from), head.x, head.y);
      const leaf = sweeping.lying(a, 0);
      const off = Math.hypot(twigs.x - leaf.x, twigs.y - leaf.y);
      assert.ok(off < 24 * leaf.size, `leaf ${i}, beat ${beat}: ${off}`);
    }
  }
});

test("she takes every leaf away and new ones fall before she is back", () => {
  for (const { i, spot, pushes, fall } of sweeping.leaves) {
    assert.ok(above(pushes.at(-1).b, 0).x > 890, `leaf ${i}`);
    assert.ok(fall.from > sweeping.SWEPT && above(spot, 0).x < 790);
    assert.ok(fall.at(fall.from).y < -5);
    assert.ok(fall.down < night.LOOP + pushes[0].from - 1, `leaf ${i}`);
  }
});

test("the hands stay on the broom", () => {
  const palm = (side, [upper, lower], sunk) => {
    const [a, b] = [upper, upper + lower].map((v) => (v * Math.PI) / 180);
    return {
      x: side * 9.6 - 12 * Math.sin(a) - 16.5 * Math.sin(b),
      y: sunk - 71 + 12 * Math.cos(a) + 16.5 * Math.cos(b),
    };
  };
  const off = (point, { head, tilt }) => {
    const a = (tilt * Math.PI) / 180;
    return Math.abs(
      (point.x - head.x) * Math.cos(a) + (point.y - head.y) * Math.sin(a),
    );
  };
  for (const [side, next] of [
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    for (let t = 0; t < night.BEAT; t += 0.05) {
      const pose = sweeping.swing(t, side, next);
      assert.ok(off(palm(-1, pose.left, 0), pose) < 0.1, `left ${t}`);
      assert.ok(off(palm(1, pose.right, 0), pose) < 0.1, `right ${t}`);
    }
  for (let t = night.REST; t < night.BACK; t += 0.1) {
    const pose = sweeping.rest(t);
    assert.ok(off(palm(-1, pose.left, pose.sunk), pose) < 3, `rest ${t}`);
  }
});

test("a shadow falls away from the lamp", () => {
  const lamp = { x: -261, z: 1627 };
  const turn = (z) => shadow({ x: -155, z }, lamp).turn;
  // More than 90 is towards the viewer, less is towards the bridge. Far shadows
  // look flatter, so the angle changes less there.
  assert.ok(turn(1300) > 120);
  assert.ok(Math.abs(turn(1627) - 90) < 15);
  assert.ok(turn(2000) < 80);
  assert.ok(turn(2300) < turn(2000));
});

test("before sunrise nobody appears or disappears in the light", () => {
  const { GONE, LOOP, names, place } = predawn;
  for (const who of names) {
    assert.ok(pose(place(who, 0)).shift > 18, who);
    assert.equal(predawn.light(place(who, GONE)), 0, who);
    for (let t = 0; t < LOOP; t += 0.05) {
      const [a, b] = [place(who, t), place(who, t + 0.05)];
      const jump = Math.hypot(a.x - b.x, a.z - b.z);
      assert.ok(jump < 5, `${who} ${t}`);
    }
  }
});

test("the four with fans go round the bench and keep apart", () => {
  const { names, place, GONE, JOIN, END } = predawn;
  const { left, right, front, back } = night.BENCH;
  for (let t = 0; t < GONE; t += 0.1)
    for (const who of names) {
      const { x, z } = place(who, t);
      const on = x > left - 12 && x < right + 12 && z > front - 12;
      assert.ok(!(on && z < back + 12), `${who} ${t}`);
      for (const other of names) {
        const { x: ox, z: oz } = place(other, t);
        const both = who !== other && t > JOIN && t < GONE - 5;
        if (both)
          assert.ok(Math.hypot(x - ox, z - oz) > 40, `${who} ${other} ${t}`);
      }
    }
  // While they exercise, everyone stays on the spot.
  for (const who of names)
    assert.deepEqual(place(who, JOIN), place(who, END), who);
});

test("the newcomer falls behind, catches up and then does as the others", () => {
  const { JOIN, ROUND } = predawn;
  const opens = (round, comes) => {
    for (let t = 0; t < ROUND; t += 0.02)
      if (fans.pose(JOIN + round * ROUND + t, comes).open > 15) return t;
  };
  const late = [0, 1, 2].map((i) => opens(i, true) - opens(i, false));
  assert.ok(late[0] > 1 && late[1] > 0.4 && late[1] < 0.8 && late[2] === 0);
  const last = JOIN + 2 * ROUND;
  for (let t = last; t < last + ROUND; t += 0.5)
    assert.deepEqual(fans.pose(t, true), fans.pose(t, false));
});

test("the feet do not slide under the weight that goes from side to side", () => {
  const { JOIN, END } = predawn;
  for (const side of [-1, 1])
    for (const comes of [true, false]) {
      const { x } = fans.foot(JOIN + 1, side, comes);
      for (let t = JOIN + 1; t < END; t += 0.1)
        assert.ok(Math.abs(fans.foot(t, side, comes).x - x) < 0.01);
    }
});

test("a fan opens and closes without a snap and an arm never spins", () => {
  const { FIRST, ROUND } = predawn;
  let last = fans.pose(FIRST);
  for (let t = FIRST + 0.05; t < FIRST + ROUND; t += 0.05) {
    const now = fans.pose(t);
    // The outer blade goes twice as far as its neighbour.
    assert.ok((2 * Math.abs(now.open - last.open)) / 0.05 < 200, String(t));
    for (const arm of ["right", "left"])
      now[arm].forEach((v, i) =>
        assert.ok(Math.abs(v - last[arm][i]) < 12, `${arm} ${t}`),
      );
    last = now;
  }
});

test("bread goes from hand to hand and never hangs in the air", () => {
  const { arm, bread, handovers, toPicture, BREADS, SCALE } = breakfast;
  const LONG = 14.5;
  assert.equal(handovers.length, 6);
  for (const { t, from, to, angle } of handovers) {
    const [a, b] = [from, to].map(({ who, side, end }) => {
      const { palm } = arm(who, side, t);
      const p = toPicture(who, palm.x, palm.y);
      const turn = (angle * Math.PI) / 180;
      // Both hands hold the same bread, each by its own end.
      return {
        x: p.x + end * SCALE * Math.sin(turn),
        y: p.y - end * SCALE * Math.cos(turn),
      };
    });
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.5, `${from.who} ${t}`);
  }
  for (const one of BREADS) {
    let last = bread(one, one.from);
    for (let t = one.from + 0.05; t < one.to; t += 0.05) {
      const now = bread(one, t);
      const jump = Math.hypot(now.x - last.x, now.y - last.y);
      assert.ok(jump < LONG / 2, `${t}`);
      assert.ok(now.left <= last.left, `${t}`);
      last = now;
    }
    assert.ok(last.left < 0.1);
  }
});

test("bread gets shorter only at the mouth", () => {
  const { bread, BREADS, FLOOR, SCALE, SEATS, SITS } = breakfast;
  for (const [i, one] of BREADS.entries())
    for (let t = one.from; t < one.to; t += 0.05) {
      const [now, next] = [bread(one, t), bread(one, t + 0.05)];
      if (next.left === now.left) continue;
      const eats = i ? SEATS.first : SEATS.second;
      const mouth = FLOOR + (SITS - 82.6) * SCALE;
      assert.ok(Math.abs(now.y - mouth) < 1.5, `${t}`);
      assert.ok(Math.abs(now.x - eats) < 14, `${t}`);
    }
});

test("the arms of the three reach what they take", () => {
  for (const who of ["neighbour", "first", "second"])
    for (const side of [-1, 1])
      for (let t = 0; t < sunrise.LOOP; t += 0.1)
        assert.ok(breakfast.arm(who, side, t).missed < 0.01, `${who} ${t}`);
});

test("at sunrise nobody walks through the bench or the packs", () => {
  const { neighbour, runner, LOOP, STOP, LEAVE, RUN, RAN } = sunrise;
  const { left, right, front, back } = night.BENCH;
  // Two packs stand to the left of the bench, in line with its front.
  const things = [
    { left, right, front, back },
    { left: -118, right: -62, front: 975, back: 1005 },
  ];
  for (const [who, place, on] of [
    ["neighbour", neighbour, () => true],
    ["runner", runner, (t) => t > RUN && t < RAN],
  ])
    for (let t = 0; t < LOOP; t += 0.1) {
      if (!on(t)) continue;
      const { x, z } = place(t);
      for (const one of things) {
        const beside = x < one.left - 10 || x > one.right + 10;
        assert.ok(
          beside || z < one.front - 10 || z > one.back + 10,
          `${who} ${t}`,
        );
      }
    }
  // Both come from behind something and leave behind something.
  assert.ok(pose(runner(0)).shift > 18);
  assert.ok(pose(neighbour(sunrise.GONE)).shift > 18);
  const { x, width, foot } = day.PIER;
  for (const place of [neighbour(0), runner(RAN)]) {
    const p = onPicture(place, 0, 0);
    assert.ok(p.x - 14 * p.size > x && p.x + 14 * p.size < x + width);
    assert.ok(p.y < foot && p.y - 110 * p.size > 208);
  }
  assert.deepEqual(neighbour(STOP + 1), neighbour(LEAVE - 1));
});

test("the shuttlecock never jumps and somebody touches it at every turn", () => {
  const { pieces, shuttle, METRE } = game;
  let last = shuttle(0);
  for (let t = 0.01; t < late.LOOP; t += 0.01) {
    const now = shuttle(t);
    // A kick is up to 14 metres a second.
    const way = Math.hypot(now.x - last.x, now.h - last.h, now.z - last.z);
    assert.ok(way / METRE / 0.01 < 14, `${t}: ${way}`);
    last = now;
  }
  for (const [i, { from, to }] of pieces.entries()) {
    if (i) assert.ok(Math.abs(from - pieces[i - 1].to) < 1e-6);
    assert.ok(to > from);
  }
});

test("it flies up slower and slower, falls, and the air holds it", () => {
  const { pieces, METRE } = game;
  for (const { from, to, flies, hops, at } of pieces) {
    if (!flies || hops) continue;
    const speed = (t) => at(t).v[1];
    let last = speed(from);
    for (let t = from + 0.02; t < to; t += 0.02) {
      const now = speed(t);
      assert.ok(now < last && now > -8, `${t}: ${now}`);
      last = now;
    }
    assert.ok(at(to).h / METRE > 0.3, `${to}`);
  }
});

test("a foot and a palm are at the shuttlecock when they touch it", () => {
  const { touches, shuttle, leg, KICKS, inPalm, METRE } = game;
  for (const { t, who, how } of touches) {
    const p = shuttle(t + 1e-4);
    if (how === "kick") {
      const { end } = leg(who, t);
      // The inner side of the foot, about the height of the other knee.
      assert.ok(p.h / METRE > 0.35 && p.h / METRE < 0.6, `${who} ${t}`);
      const x = late.place(who, t).x + end[0] / 0.823;
      assert.ok(Math.abs(p.x - x) < 6, `${who} ${t}: ${p.x - x}`);
      assert.ok(Math.sign(end[0]) === KICKS[who]);
    } else if (how !== "falls") {
      const hand = inPalm(who, t);
      assert.ok(Math.hypot(p.x - hand.x, p.h - hand.h) < 0.6, `${who} ${t}`);
    }
  }
});

test("one foot stands while the other kicks", () => {
  const { armPoses, legPoses, touches } = game;
  for (const who of late.names) {
    const keys = legPoses(who).map(([t]) => t);
    assert.ok(
      keys.every((t, i) => !i || t > keys[i - 1]),
      who,
    );
    for (const side of [-1, 1]) {
      const times = armPoses(who, side).map(([t]) => t);
      assert.ok(
        times.every((t, i) => !i || t > times[i - 1]),
        who + side,
      );
    }
  }
  // Nobody kicks on the way: only standing on the spot.
  for (const { t, who, how } of touches)
    if (how === "kick")
      for (const d of [-0.4, 0, 0.45]) assert.ok(late.stands(who, t + d), who);
});

test("she takes it where the cat has pushed it", () => {
  const { shuttle, inPalm, CAT, PATS } = game;
  const { FALLS, TAKES } = late;
  const { left, right, front, back } = night.BENCH;
  for (let t = FALLS; t < TAKES; t += 0.05) {
    const { x, z } = shuttle(t);
    assert.ok(x > left + 4 && x < CAT.x && x < right && z > front && z < back);
  }
  assert.ok(shuttle(PATS.at(-1) + 0.4).x < shuttle(PATS[0] - 0.1).x);
  const [a, b] = [shuttle(TAKES - 0.01), inPalm("guest", TAKES)];
  assert.ok(Math.hypot(a.x - b.x, a.h - b.h) < 3);
});

test("before sunset she goes round the bench and keeps away from the others", () => {
  const { guest, place, names, LOOP, GONE, CATCH, SERVES } = late;
  const { left, right, front, back } = night.BENCH;
  for (let t = 0; t < GONE; t += 0.1) {
    const { x, z } = guest(t);
    const beside = x < left - 12 || x > right + 12;
    assert.ok(beside || z < front - 12 || z > back + 12, `${t}`);
    assert.ok(x > -285, `${t}`);
    for (const who of names.slice(0, 3)) {
      const p = place(who, t);
      assert.ok(Math.hypot(p.x - x, p.z - z) > 60, `${who} ${t}`);
    }
  }
  assert.ok(pose(guest(0)).shift > 18 && GONE < LOOP);
  const { x, width, foot } = day.PIER;
  const p = onPicture(guest(GONE), 0, 0);
  assert.ok(p.x - 14 * p.size > x && p.x + 14 * p.size < x + width);
  assert.ok(p.y < foot);
  // The game of the four ends when the far one catches the shuttlecock.
  const [end] = game.touches.filter(
    ({ how, t }) => how === "catch" && t > SERVES,
  );
  assert.ok(Math.abs(end.t - CATCH) < 0.01, `${end.t}`);
});

test("the ring grows and the dragon lights up towards the sunset", () => {
  const { crowds, crowd, alight, names } = golden;
  const parts = Array.from({ length: 32 }, (_, i) => crowd(31 - i));
  assert.deepEqual([...new Set(parts)], [0, 1, 2]);
  // Whoever came up dances all the time in the next part.
  crowds.slice(1).forEach(({ stay }, i) => {
    for (const who of [...crowds[i].stay, crowds[i].comes])
      assert.ok(stay.includes(who), who);
  });
  assert.equal(crowds[2].stay.length + 1, names.length);
  for (let left = 1; left < 40; left++)
    assert.ok(alight(left) <= alight(left - 1));
  assert.ok(alight(31) > 0.05 && alight(31) < 0.2);
  assert.equal(alight(0), 1);
});

test("a dance begins and ends as people stand at rest", () => {
  const { arm, armPoses, hangs, hips, leg, round, STEPS } = dance;
  const { LOOP, JOIN, LEAVE, BEAT } = golden;
  const near = (a, b, what) =>
    a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.01, what));
  assert.ok(Math.abs(hips(0).x) + hips(0).sunk < 1e-6);
  for (const s of [-1, 1]) {
    const { angles } = leg(s, 0);
    assert.ok(Math.abs(angles[0]) < 4 && Math.abs(angles[2]) < 4);
    for (const who of golden.names) {
      const keys = armPoses(who, s);
      near(keys[0][1].angles, hangs(s).angles, who);
      const turn = keys.at(-1)[1].angles.map((v) => ((v + 540) % 360) - 180);
      const rest = hangs(s).angles.map((v) => ((v + 540) % 360) - 180);
      near(turn, rest, who);
    }
  }
  // Everything repeats without a seam, and all keep one beat.
  const whole = (a, b) => Math.abs(a / b - Math.round(a / b)) < 1e-6;
  assert.ok(whole(LOOP, STEPS) && whole(STEPS, 4 * BEAT));
  for (const who of golden.names) {
    assert.ok(whole(LOOP, round(who)), who);
    if (golden.crowds.some(({ comes }) => comes === who))
      assert.ok(whole(JOIN, 9.6) && whole(LEAVE, 9.6), who);
    assert.ok(arm(who, 1, 3).end.every(Number.isFinite));
  }
});

test("in a dance one foot is always on the ground and does not slide", () => {
  const { foot, leg, STEPS } = dance;
  for (let t = 0; t < STEPS; t += 0.02) {
    const feet = [-1, 1].map((s) => [foot(s, t), foot(s, t + 0.02)]);
    assert.ok(
      feet.some(([a]) => a.up < 0.05),
      `${t}`,
    );
    for (const [a, b] of feet)
      if (a.up < 0.02 && b.up < 0.02) assert.ok(Math.abs(a.x - b.x) < 0.1);
    assert.ok(feet[1][0].x - feet[0][0].x > 7, `${t}`);
    for (const s of [-1, 1]) assert.ok(leg(s, t).missed < 0.3, `${s} ${t}`);
  }
});

test("hands of the dancers reach their places without a jerk", () => {
  const { arm, armPoses, round } = dance;
  for (const who of golden.names)
    for (const s of [-1, 1]) {
      for (const [, { missed }] of armPoses(who, s)) assert.ok(missed < 0.2);
      for (let t = 0; t < round(who); t += 0.05) {
        const [a, b] = [arm(who, s, t).end, arm(who, s, t + 0.05).end];
        const speed = Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.05 / 58.2;
        assert.ok(speed < 2.6, `${who} ${s} ${t}: ${speed}`);
      }
    }
});

test("who comes up goes round the bench and keeps away from the dancers", () => {
  const { crowds, place, spots, gone, enters, LOOP } = golden;
  const { left, right, front, back } = night.BENCH;
  const { x, width, foot } = day.PIER;
  const hidden = (spot) => {
    const { shift } = pose(spot);
    const p = onPicture(spot, 0, 0);
    const half = 12 * p.size;
    return (
      shift > 18 || (p.x - half > x && p.x + half < x + width && p.y < foot)
    );
  };
  for (const { stay, comes } of crowds) {
    assert.ok(enters(comes) >= 0 && gone(comes) < LOOP, comes);
    for (const t of [0, gone(comes)])
      assert.ok(hidden(place(comes, t)), `${comes} ${t}`);
    for (let t = 0; t < gone(comes); t += 0.1) {
      const p = place(comes, t);
      const beside = p.x < left - 10 || p.x > right + 10;
      assert.ok(beside || p.z < front - 12 || p.z > back + 12, `${comes} ${t}`);
      for (const who of stay) {
        const far = Math.hypot(p.x - spots[who].x, p.z - spots[who].z);
        assert.ok(far > 52, `${comes} ${who} ${t}: ${far}`);
      }
    }
  }
});
