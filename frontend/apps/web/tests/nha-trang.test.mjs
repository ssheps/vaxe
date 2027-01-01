import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { motion } from "../art/castle-motion.mjs";
import * as castle from "../art/castle.mjs";
import { motion as bathingMotion } from "../art/bathing-motion.mjs";
import * as bathing from "../art/bathing.mjs";
import { motion as crossfitMotion } from "../art/crossfit-motion.mjs";
import { CLICKS, REST, trains } from "../art/crossfit.mjs";
import { motion as mermaidMotion } from "../art/mermaid-motion.mjs";
import * as mermaid from "../art/mermaid.mjs";
import { motion as volleyMotion } from "../art/volley-motion.mjs";
import * as volley from "../art/volley.mjs";
import * as day from "../features/city/nha-trang/day-path.ts";
import * as late from "../features/city/nha-trang/late-path.ts";
import * as night from "../features/city/nha-trang/night-path.ts";
import { RUNS } from "../features/city/nha-trang/night-runs.ts";
import * as sunrise from "../features/city/nha-trang/sunrise-path.ts";
import * as golden from "../features/city/nha-trang/golden-path.ts";
import { shore } from "../features/city/nha-trang/shore.ts";
import {
  EYE,
  UNIT,
  near,
  onPicture,
  pose,
} from "../features/city/scene/camera.ts";

const folder = `${import.meta.dirname}/../features/city/nha-trang`;
const bare = (css) => css.replaceAll(/\s+/g, "");
const { crowds, spots, names, place, gone, enters, LOOP, CASTLE } = golden;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const written = {
  golden: motion,
  sunrise: bathingMotion,
  day: mermaidMotion,
  late: volleyMotion,
  night: crossfitMotion,
};
for (const [name, write] of Object.entries(written)) {
  test(`the movement of the ${name} is the counted one`, async () => {
    const css = await readFile(`${folder}/${name}-motion.css`, "utf8");
    assert.equal(bare(css), bare(write()));
  });

  test(`the moments of the ${name} go one after another, every movement has one name`, () => {
    const css = write();
    const made = [];
    for (const [, one, body] of css.matchAll(
      /@keyframes ([\w-]+) \{\n([^@]*?)\n\}/g,
    )) {
      made.push(one);
      const moments = [...body.matchAll(/^ {2}(-?[\d.]+)%/gm)].map(
        (m) => +m[1],
      );
      assert.ok(moments.length > 1, one);
      // Without both ends a browser takes them from the still picture.
      assert.deepEqual([moments[0], moments.at(-1)], [0, 100], one);
      moments.forEach((now, i) =>
        assert.ok(!i || now > moments[i - 1], `${one} ${now}%`),
      );
    }
    assert.equal(new Set(made).size, made.length);
    // Two cities can be on one page, so the names carry the city.
    for (const one of made) assert.ok(one.startsWith(`nha-trang-${name}-`));
    const used = [...css.matchAll(/animation: ([\w-]+)/g)].map((m) => m[1]);
    assert.ok(used.length > 30);
    for (const one of used) assert.ok(made.includes(one), one);
  });
}

test("the closer the sunset, the more builders and the higher the tower", () => {
  let last = 0;
  for (let left = 30; left >= 0; left--) {
    const top = golden.FLOORS[golden.crowd(left)] * golden.grown(left);
    assert.ok(top >= last, `${left}: ${top}`);
    last = top;
  }
  const people = crowds.map(({ stay }) => stay.length + 1);
  assert.deepEqual(people, [2, 3, 5]);
  // Who has come stays for the next part.
  crowds.slice(1).forEach(({ stay }, i) => {
    assert.ok(stay.includes(crowds[i].comes));
  });
});

test("who comes up is hidden at both ends and walks round everybody", () => {
  for (const { stay, comes } of crowds) {
    assert.ok(enters(comes) >= 0 && gone(comes) < LOOP, comes);
    for (const t of [0, gone(comes)]) {
      const p = place(comes, t);
      const { x, size } = onPicture(p, 0, 0);
      assert.ok(x - 12 * size > 868, `${comes} ${t}: ${x}`);
    }
    for (let t = enters(comes); t < gone(comes); t += 0.1) {
      const p = place(comes, t);
      assert.ok(gap(p, CASTLE) > 60, `${comes} ${t} the tower`);
      for (const who of stay)
        assert.ok(gap(p, spots[who]) > 52, `${comes} ${who} ${t}`);
    }
  }
});

test("everybody stays on the sand and out of the water", () => {
  for (const who of names)
    for (let t = 0; t < LOOP; t += 0.2) {
      const { x, z } = place(who, t);
      assert.ok(x > shore(z) + 14, `${who} ${t}`);
    }
  // And in front of the bush nobody works.
  for (const who of names) assert.ok(pose(spots[who]).shift < 9, who);
});

test("a squat keeps the feet where they are", () => {
  const { DOWN, leg, sunk } = castle;
  assert.ok(Math.abs(sunk(golden.JOIN + 5) - DOWN) < 0.01);
  assert.equal(sunk(golden.JOIN), 0);
  assert.equal(sunk(golden.LEAVE), 0);
  for (let y = 0; y <= DOWN; y++)
    for (const s of [-1, 1]) assert.ok(leg(s, y).missed < 0.2, `${s} ${y}`);
});

test("hands of the builders reach their places without a jerk", () => {
  for (const who of names)
    for (const s of [-1, 1])
      for (const keys of [castle.tours(who, s), castle.visit(who, s)])
        keys.forEach(([t, { end, missed }], i) => {
          assert.ok(missed < 0.3, `${who} ${s} ${t}: ${missed}`);
          if (!i) return;
          const [before, { end: from }] = keys[i - 1];
          const way = Math.hypot(...end.map((v, n) => v - from[n]));
          // Slowly at both ends: the middle is half as fast again.
          const speed = way && (1.5 * way) / (t - before) / 58.2;
          assert.ok(speed < 2.6, `${who} ${s} ${t}: ${speed}`);
        });
});

test("a tour begins and ends in the same pose", () => {
  for (const who of names)
    for (const s of [-1, 1]) {
      const keys = castle.tours(who, s);
      keys[0][1].angles.forEach((v, i) =>
        assert.ok(Math.abs(v - keys.at(-1)[1].angles[i]) < 0.01),
      );
    }
});

test("the crab never jumps and ends where it began", () => {
  const step = 0.05;
  for (let t = 0; t < LOOP; t += step) {
    const [a, b] = [castle.crab(t), castle.crab((t + step) % LOOP)];
    const way = Math.hypot(a.x - b.x, (a.up - b.up) * 97, a.down - b.down);
    assert.ok(way / step < 62, `${t}: ${way / step}`);
  }
  const { x, up } = castle.crab(castle.CRAB.top + 2);
  assert.ok(x === 0 && up > 0.9);
  // At home it is between the tower and the one who builds on that side.
  assert.ok(castle.crab(0).x * UNIT < spots.hero.x - CASTLE.x);
});

test("a little tower grows with the work and is gone before the next coming", () => {
  const keys = castle.heap();
  const { JOIN, LEAVE } = golden;
  for (const [t, v] of keys) if (t < JOIN) assert.equal(v, 0);
  assert.equal(keys.find(([t]) => t > LEAVE)[1], 1);
  assert.equal(keys.at(-1)[1], 0);
});

test("at sunrise the story closes: he comes and goes behind the edge", () => {
  const { place, turns, GONE, LOOP: loop, START, BREATH, WET } = sunrise;
  turns.forEach((t, i) => assert.ok(!i || t > turns[i - 1], `${t}`));
  assert.ok(GONE < loop && START < WET);
  // The swell keeps time with him only if the loop is a whole number of breaths.
  assert.ok(Math.abs(loop / BREATH - Math.round(loop / BREATH)) < 1e-9);
  for (const t of [0, GONE]) {
    const { x, size } = onPicture(place(t), 0, 0);
    assert.ok(x - 12 * size > 868, `${t}: ${x}`);
  }
  for (let t = 0; t < GONE; t += 0.05)
    assert.ok(gap(place(t), place(t + 0.05)) / 0.05 < 100, `${t}`);
});

test("he keeps the trunks dry for a long time and rises with every swell", () => {
  const { sinks, SWELLS, WET, TOUCH, DARES, DIVES, JOINS, TRUNKS } = sunrise;
  assert.ok(DARES - WET > 15);
  for (let t = WET; t < DARES; t += 0.05)
    if (Math.abs(t - TOUCH) > 0.6)
      assert.ok(sinks(t) < TRUNKS, `${t}: ${sinks(t)}`);
  // He tries once, and the water touches them.
  assert.ok(sinks(TOUCH) > TRUNKS);
  for (const t of SWELLS) {
    assert.ok(t > WET && t < DARES);
    assert.ok(sinks(t) < sinks(t + 1.15) - 3, `${t}`);
  }
  // Then down to the neck and up again, always without a jerk.
  assert.ok(sinks(DIVES + 0.4) > 65 && sinks(JOINS + 1) < 50);
  for (let t = 0; t < sunrise.LOOP; t += 0.05)
    assert.ok(Math.abs(sinks(t + 0.05) - sinks(t)) < 5, `${t}`);
});

test("the crab runs up when he dives and leaves the sandal when he sees it", () => {
  const { crab, CRAB, SANDALS, DROPPED, DARES, SEES, LEAVES } = sunrise;
  const { ONE, THERE, GOES, LOOP: loop, place } = sunrise;
  assert.ok(CRAB.comes < DARES + 0.5 && CRAB.takes < SEES);
  assert.ok(CRAB.drops > SEES && CRAB.away < sunrise.OUT);
  const moments = Object.values(CRAB);
  moments.forEach((t, i) => assert.ok(!i || t > moments[i - 1]));
  assert.ok(gap(crab(CRAB.drops), DROPPED) < 0.1);
  // It gets away with nothing: he comes and puts on both, one after another.
  assert.ok(LEAVES > CRAB.runs && ONE < THERE && THERE < GOES);
  // A sandal is always where it was: on the foot, in the claw and on the sand.
  const same = (p, dx, q, dy) => {
    const [one, two] = [onPicture(p, dx, 0), onPicture(q, dy, 0)];
    const off = Math.hypot(one.x - two.x, one.y - two.y);
    assert.ok(off < 0.6, `${dx} ${dy}: ${off}`);
  };
  const { HELD, BARE } = sunrise;
  const [left, right] = [-5.1, 5.1];
  same(place(BARE), left, SANDALS, left);
  same(crab(CRAB.takes), -HELD, SANDALS, right);
  same(place(ONE + 0.1), left, SANDALS, left);
  same(place(THERE + 0.1), right, DROPPED, -HELD);
  for (const t of [0, CRAB.comes, CRAB.away, loop]) {
    const { x, y } = onPicture(crab(t), 0, 0);
    assert.ok(x > 845 && y > 355, `${t}: ${x} ${y}`);
  }
});

test("the bathers stand in the sea and leave each other room", () => {
  const { spots: sea, SEA, names: bathers, depth } = sunrise;
  const all = [...bathers.map((who) => sea[who]), SEA];
  all.forEach((p, i) => {
    assert.ok(depth(p) > 38, `${i}`);
    // On a phone the picture begins about here.
    assert.ok(onPicture(p, 0, 0).x > 530, `${i}`);
    for (const q of all.slice(i + 1)) assert.ok(gap(p, q) > 60);
  });
});

test("hands of the bathers reach their places without a jerk", () => {
  for (const s of [-1, 1])
    for (const [who, keys] of [
      ["hero", bathing.hero(s)],
      ...sunrise.names.map((who) => [who, bathing.neighbour(who, s)]),
    ]) {
      assert.equal(keys[0][0], 0);
      assert.equal(keys.at(-1)[0], sunrise.LOOP);
      keys.forEach(([t, { end, missed }], i) => {
        assert.ok(missed < 0.3, `${who} ${s} ${t}: ${missed}`);
        if (!i) return;
        const [before, { end: from }] = keys[i - 1];
        assert.ok(t > before, `${who} ${t}`);
        const way = Math.hypot(...end.map((v, n) => v - from[n]));
        assert.ok((1.5 * way) / (t - before) / 58.2 < 2.6, `${who} ${s} ${t}`);
      });
    }
});

test("by day the story closes: he comes and goes behind the edge", () => {
  const { place, STOP, JOIN, WORKS, READY, LEAVE, GOES, GONE, SLUMPS } = day;
  const { LOOP: loop, START, CALL } = day;
  const moments = [0, START, CALL, STOP, JOIN, WORKS, READY, LEAVE, GOES, GONE];
  [...moments, SLUMPS, loop].forEach((t, i, all) =>
    assert.ok(!i || t > all[i - 1], `${t}`),
  );
  for (const t of [0, GONE]) {
    const { x, size } = onPicture(place(t), 0, 0);
    assert.ok(x - 12 * size > 868, `${t}: ${x}`);
  }
  for (let t = 0; t < GONE; t += 0.05)
    assert.ok(gap(place(t), place(t + 0.05)) / 0.05 < 100, `${t}`);
});

test("he never walks over the mermaid, the friends or the water", () => {
  const { place, MERMAID, spots: seats, names: friends } = day;
  for (let t = 0; t < day.GONE; t += 0.1) {
    const p = place(t);
    assert.ok(p.x > shore(p.z) + 14, `${t} the water`);
    // The mermaid is long: its end is 63 units of a person from the middle.
    if (Math.abs(p.z - MERMAID.z) < 60)
      assert.ok(p.x - MERMAID.x > 75 * UNIT, `${t} the tail`);
    for (const who of friends)
      assert.ok(gap(p, seats[who]) > 60, `${t} ${who}`);
  }
  // Its head is on the sand, not in the sea.
  assert.ok(MERMAID.x - 70 * UNIT > shore(MERMAID.z) + 14);
});

test("the second half of the fin grows with his work and is gone before the next loop", () => {
  const keys = mermaid.fin();
  keys.forEach(([t], i) => assert.ok(!i || t > keys[i - 1][0], `${t}`));
  for (const [t, v] of keys) {
    if (t < day.WORKS) assert.equal(v, 0);
    if (t > day.READY && t <= day.SLUMPS) assert.equal(v, 1);
  }
  assert.equal(keys.find(([t]) => t > day.WORKS + day.TOUR + 4)[1], 1);
  assert.equal(keys.at(-1)[1], 0);
  // The tail flaps only when it is whole, then stirs and slumps.
  for (const [t, v] of mermaid.flaps())
    if (v) assert.ok(t > day.READY && t < day.SLUMPS + 1, `${t}`);
});

test("hands of those who make the mermaid reach their places without a jerk", () => {
  for (const s of [-1, 1])
    for (const [who, keys] of [
      ["builds", mermaid.builds(s)],
      ["walks", mermaid.walks(s)],
      ...day.names.map((who) => [who, mermaid.friend(who, s)]),
    ]) {
      assert.equal(keys[0][0], 0);
      assert.equal(keys.at(-1)[0], day.LOOP);
      keys.forEach(([t, { end, missed }], i) => {
        assert.ok(missed < 0.3, `${who} ${s} ${t}: ${missed}`);
        if (!i) return;
        const [before, { end: from }] = keys[i - 1];
        assert.ok(t > before, `${who} ${t}`);
        const way = Math.hypot(...end.map((v, n) => v - from[n]));
        assert.ok((1.5 * way) / (t - before) / 58.2 < 2.6, `${who} ${s} ${t}`);
      });
    }
});

test("by day the crab sits on the belly while the tail flaps and comes home", () => {
  const { crab, CRAB, FLAPS } = day;
  const moments = Object.values(CRAB);
  moments.forEach((t, i) => assert.ok(!i || t > moments[i - 1], `${t}`));
  assert.ok(CRAB.top < FLAPS[0] && CRAB.down > FLAPS[1]);
  assert.ok(crab(FLAPS[0]).y < -15);
  assert.deepEqual(crab(0), crab(day.LOOP));
  const step = 0.05;
  for (let t = 0; t < day.LOOP; t += step) {
    const [a, b] = [crab(t), crab(t + step)];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) / step < 40, `${t}`);
  }
});

test("at night the crabs rush about, line up, train and rush about again", () => {
  const { CLIMBS, CALLS, FREEZE, COMES, LINED, TRAINS, BOWS, SCATTER } = night;
  const sets = [night.SQUATS, night.SHUTTLE, night.LIFTS, night.BURPEES];
  const moments = [night.START, CLIMBS, CALLS, FREEZE, COMES, LINED, TRAINS];
  for (const { from, beat, count } of sets)
    moments.push(from + 0.001, from + beat * count);
  [...moments, BOWS, SCATTER, night.LOOP].forEach((t, i, all) =>
    assert.ok(!i || t > all[i - 1], `${t}`),
  );
  for (const who of night.names) {
    // The loop is closed, and nobody jumps from place to place.
    assert.ok(
      gap(night.place(who, 0), night.place(who, night.LOOP - 0.001)) < 2,
      who,
    );
    for (let t = 0; t < night.LOOP - 0.05; t += 0.05)
      assert.ok(
        gap(night.place(who, t), night.place(who, t + 0.05)) / 0.05 < 900,
        `${who} ${t}`,
      );
    // From here to the end everybody is in the own place.
    for (const t of [TRAINS, 36, 44, 54, SCATTER])
      assert.ok(gap(night.place(who, t), night.spots[who]) < 1, `${who} ${t}`);
  }
});

test("the crabs go sideways, on the sand and not through one another", () => {
  const picture = ({ x, z }) => [x * near(z), EYE * near(z)];
  for (const who of night.names) {
    let from = night.spots[who];
    for (const [a, b, x, z] of RUNS[who]) {
      assert.ok(b > a);
      const [p, q] = [picture(from), picture({ x, z })];
      const [wide, deep] = [Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])];
      assert.ok(deep <= 0.92 * wide + 1, `${who} ${a}: ${wide} ${deep}`);
      from = { x, z };
    }
    assert.ok(gap(from, night.spots[who]) < 1, who);
  }
  for (let t = 0; t < night.LOOP; t += 0.1) {
    const all = night.names.map((who) => night.place(who, t));
    all.forEach((p, i) => {
      assert.ok(p.x > shore(p.z) + 20, `${night.names[i]} ${t} the water`);
      for (const other of all.slice(0, i))
        assert.ok(
          Math.hypot((p.x - other.x) / 45, (p.z - other.z) / 110) > 1,
          `${night.names[i]} ${t.toFixed(1)}`,
        );
    });
  }
});

test("the coach is on the heap at the right, the others on three sides of a rectangle", () => {
  const { coach, farA, farB, farC, farD, side, nearA, nearB, little } =
    night.spots;
  assert.ok(night.climbs(coach) > night.HIGH - 1);
  assert.equal(new Set([farA.z, farB.z, farC.z, farD.z]).size, 1);
  assert.equal(new Set([nearA.z, nearB.z, little.z]).size, 1);
  assert.ok(farA.z > coach.z && coach.z > nearA.z);
  for (const one of [side, nearA, nearB, farA, farB])
    assert.ok(one.x < coach.x - 90);
  // Nobody of the far side is hidden behind the coach.
  const at = (who) => 800 + night.spots[who].x * near(night.spots[who].z);
  assert.ok(at("coach") > 740);
  for (const who of ["farA", "farB", "farC", "farD"])
    assert.ok(Math.abs(at(who) - at("coach")) > 34, who);
});

test("the coach shows, the others repeat, the little one gets into step at last", () => {
  const { SQUATS, BURPEES, LOOP, SCATTER } = night;
  const deep = (who, { from, beat }, i) =>
    trains(who, from + i * beat + 0.6).dip;
  assert.ok(deep("coach", SQUATS, 0) > 0.9);
  assert.equal(deep("crew", SQUATS, 0), 0);
  assert.ok(deep("crew", SQUATS, 1) > 0.9);
  assert.ok(deep("little", SQUATS, 1) < 0.1);
  for (let i = 1; i < BURPEES.count; i++)
    assert.equal(deep("little", BURPEES, i), deep("crew", BURPEES, i));
  for (const who of ["coach", "crew", "little"]) {
    const rest = { dip: 0, hop: 0, lean: 0, left: REST, right: REST };
    for (const t of [0, SCATTER, LOOP])
      for (const [part, value] of Object.entries(rest))
        assert.ok(Math.abs(trains(who, t)[part] - value) < 0.01, `${who} ${t}`);
    for (let t = 0; t < LOOP; t += 0.02) {
      const [a, b] = [trains(who, t), trains(who, t + 0.02)];
      assert.ok(a.dip > -0.01 && a.dip < 1.01, `${who} ${t} ${a.dip}`);
      assert.ok(a.hop >= 0 && (a.hop === 0 || t > BURPEES.from), `${t}`);
      for (const [part, most] of [
        ["dip", 0.12],
        ["hop", 2.2],
        ["lean", 1.5],
        ["left", 9],
        ["right", 9],
      ])
        assert.ok(Math.abs(a[part] - b[part]) < most, `${who} ${part} ${t}`);
    }
  }
  assert.ok(CLICKS.coach.every((t) => t > night.CALLS && t < night.COMES));
});

test("before sunset the game has a beginning, a last point and joy, in this order", () => {
  const { MISS, CALLS, COMES, BARE, FIVE, TAKES, SERVE, SPIKE, LANDS } = late;
  const { CRAB, JOY, CALMS, GOES, BACK, SHOD, LEAVES, GONE, LOOP } = late;
  const turns = Object.values(late.TURNS);
  const moments = [
    ...[late.START, MISS.t, CALLS, COMES, BARE, FIVE, TAKES, SERVE, SPIKE],
    ...[LANDS.t, CRAB.comes, CRAB.there, CRAB.whistles, Math.min(...turns)],
    ...[Math.max(...turns), CRAB.flips, JOY, CALMS, GOES, BACK, SHOD, LEAVES],
    ...[GONE, LOOP],
  ];
  moments.forEach((t, i) =>
    assert.ok(!i || t > moments[i - 1], `${i}: ${moments[i - 1]} ${t}`),
  );
  assert.ok(CRAB.away < LOOP);
  late.touches.forEach(({ t }, i) =>
    assert.ok(!i || t - late.touches[i - 1].t > 1, `${t}`),
  );
});

test("the ball goes over the net, falls inside the court and never jumps", () => {
  const { NET, COURT, LANDS, MISS, SIDE, LOOP } = late;
  let crossed = 0;
  for (let t = 0; t < LOOP; t += 0.005) {
    const [a, b] = [volley.ball(t), volley.ball((t + 0.005) % LOOP)];
    const way = Math.hypot(a.x - b.x, a.z - b.z, a.h - b.h);
    assert.ok(way < 9, `${t}: ${way}`);
    assert.ok(a.h > volley.BALL - 0.1, `${t} under the sand`);
    if (a.x < NET.x === b.x < NET.x) continue;
    // She carries it home on her own side; only a flying ball crosses.
    crossed++;
    assert.ok(a.h - volley.BALL > NET.high, `${t}: ${a.h}`);
    assert.ok(a.z > NET.near && a.z < NET.far, `${t}: ${a.z}`);
  }
  assert.equal(crossed, 8);
  for (const { x, z } of [LANDS, MISS])
    assert.ok(
      x > COURT.west && x < COURT.east && z > COURT.near && z < COURT.far,
    );
  // Nobody steps over to the other side while they play.
  for (const who of late.names)
    for (let t = 0; t < LANDS.t; t += 0.1)
      assert.ok((late.place(who, t).x - NET.x) * SIDE[who] < 0, `${who} ${t}`);
});

test("a team touches the ball three times at most, and never the same player twice", () => {
  for (const rally of late.rallies) {
    let row = 0;
    rally.forEach(({ who }, i) => {
      const before = rally[i - 1]?.who;
      assert.notEqual(who, before);
      row = before && late.SIDE[before] === late.SIDE[who] ? row + 1 : 1;
      assert.ok(row <= 3, `${who} ${i}`);
    });
  }
});

test("the players meet the ball with their hands", () => {
  for (const { t, who, how } of late.touches) {
    const b = volley.ball(t);
    const far = [-1, 1].map((k) => {
      const p = volley.palm(who, k, t);
      return Math.hypot(p.x - b.x, p.h - b.h, p.z - b.z) / volley.BALL;
    });
    // The palm is on the ball, give or take its own thickness.
    assert.ok(Math.min(...far) < 1.5, `${how} ${who} ${t}: ${far}`);
    assert.ok(late.stands(who, t), `${how} ${who} ${t} is still on the way`);
  }
  for (const who of late.names)
    for (const k of [-1, 1])
      for (const [t, { missed }] of volley.hands(who, k))
        assert.ok(missed < 3, `${who} ${k} ${t}: ${missed}`);
});

test("the players stay on the sand and leave each other room", () => {
  for (let t = 0; t < late.LOOP; t += 0.1) {
    const all = late.names.map((who) => late.place(who, t));
    all.forEach((p, i) => {
      const who = late.names[i];
      // She dives along the very edge: wet sand, not water.
      assert.ok(p.x > shore(p.z) + 8, `${who} ${t.toFixed(1)} the water`);
      for (const other of all.slice(0, i))
        assert.ok(gap(p, other) > 48, `${who} ${t.toFixed(1)}`);
    });
  }
});

test("the newcomer comes from behind the edge and goes back there", () => {
  const { place, LOOP, names, GONE } = late;
  for (const who of names)
    assert.ok(gap(place(who, 0), place(who, LOOP)) < 0.01, who);
  for (const t of [0, late.ENTERS, GONE]) {
    const { x, size } = onPicture(place("hero", t), 0, 0);
    assert.ok(x - 12 * size > 868, `${t}: ${x}`);
  }
  // Barefoot only between the two moments at his sandals.
  for (const t of [late.BARE, late.BACK])
    assert.ok(gap(place("hero", t), late.SANDALS) < 1, `${t}`);
});
