import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { motion as charadesMotion } from "../art/charades-motion.mjs";
import * as charades from "../art/charades.mjs";
import { motion as meetingMotion } from "../art/meeting-motion.mjs";
import * as meeting from "../art/meeting.mjs";
import * as squat from "../art/squat.mjs";
import { motion as bathingMotion } from "../art/bathing-motion.mjs";
import * as bathing from "../art/bathing.mjs";
import { motion as crossfitMotion } from "../art/crossfit-motion.mjs";
import { CLICKS, REST, trains } from "../art/crossfit.mjs";
import { motion as mermaidMotion } from "../art/mermaid-motion.mjs";
import * as mermaid from "../art/mermaid.mjs";
import { motion as volleyMotion } from "../art/volley-motion.mjs";
import * as volley from "../art/volley.mjs";
import { motion as warmupMotion } from "../art/warmup-motion.mjs";
import * as warmup from "../art/warmup.mjs";
import * as day from "../features/city/nha-trang/day-path.ts";
import * as evening from "../features/city/nha-trang/evening-path.ts";
import * as late from "../features/city/nha-trang/late-path.ts";
import * as night from "../features/city/nha-trang/night-path.ts";
import { RUNS } from "../features/city/nha-trang/night-runs.ts";
import * as predawn from "../features/city/nha-trang/predawn-path.ts";
import * as sunrise from "../features/city/nha-trang/sunrise-path.ts";
import * as golden from "../features/city/nha-trang/golden-path.ts";
import { shore } from "../features/city/nha-trang/shore.ts";
import { EYE, UNIT, near, onPicture } from "../features/city/scene/camera.ts";

const folder = `${import.meta.dirname}/../features/city/nha-trang`;
const bare = (css) => css.replaceAll(/\s+/g, "");
const { names, place, LOOP } = golden;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const written = {
  golden: meetingMotion,
  evening: charadesMotion,
  sunrise: bathingMotion,
  day: mermaidMotion,
  late: volleyMotion,
  night: crossfitMotion,
  predawn: warmupMotion,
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
      const rows = [...body.matchAll(/^ {2}(-?[\d.]+%.*?) \{/gm)].map((m) =>
        m[1].split(", ").map(parseFloat),
      );
      const moments = rows.flat();
      // A pose that comes again is written once, with all its moments.
      if (rows.some((row) => row.length > 1)) moments.sort((a, b) => a - b);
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

test("before the sunset four strangers find each other, in this order", () => {
  const { START, LOST, MEETS, SIGN, SAME, LAUGHS, HIDES } = golden;
  const { LAID, FLAT, SIT, CHEERS, RISE, ROLLS, ROLLED, LIFTS } = golden;
  const sits = Object.values(SIT);
  const rises = Object.values(RISE);
  const story = [
    START,
    LOST,
    MEETS,
    SIGN,
    Math.min(...Object.values(SAME)),
    LAUGHS,
    HIDES,
    LAID,
    FLAT,
    Math.min(...sits),
    Math.max(...sits) + 1.6,
    CHEERS,
    Math.min(...rises),
    Math.max(...rises) + 1.6,
    ROLLS,
    ROLLED,
    LIFTS,
    LOOP,
  ];
  story.forEach((t, i) => assert.ok(!i || t > story[i - 1], `${i}: ${t}`));
  // It is funny to be lost, but not for long.
  assert.ok(SIGN - LOST < 12);
  // They sit together for a good while.
  for (let t = Math.max(...sits) + 1.6; t < Math.min(...rises); t += 0.5)
    for (const who of names) assert.equal(golden.low(who, t), 1, `${who} ${t}`);
  assert.ok(Math.min(...rises) - Math.max(...sits) > 20);
});

test("all four come from behind the edge and go back there", () => {
  for (const who of names) {
    for (const t of [0, LOOP - 1.05]) {
      const { x, size } = onPicture(place(who, t), 0, 0);
      assert.ok(x - 22 * size > 880, `${who} ${t}: ${x}`);
    }
    assert.ok(gap(place(who, 0), place(who, LOOP)) < 0.01, who);
  }
});

test("everybody stays out of the water and leaves the others room", () => {
  for (let t = 0; t < LOOP; t += 0.1) {
    const all = names.map((who) => place(who, t));
    all.forEach((p, i) => {
      assert.ok(p.x > shore(p.z) + 14, `${names[i]} ${t}`);
      // Behind the edge nobody sees them.
      if (p.x > 138) return;
      all.slice(i + 1).forEach((q, n) => {
        const far = gap(p, q);
        assert.ok(far > 33, `${names[i]} ${names[i + 1 + n]} ${t}: ${far}`);
      });
    });
  }
});

/** Arms and legs are long enough, and no hand flies faster than a hand can. */
/** In an exercise arms are quicker than in life: `quick` says when. */
function reaches(bodies, all, loop, quick = []) {
  for (const who of all)
    for (const k of [-1, 1]) {
      bodies.hands(who, k).forEach(([t, { end, missed }], i, keys) => {
        assert.ok(missed < 1.7, `${who} ${k} ${t}: ${missed}`);
        if (!i) return;
        const [before, { end: from }] = keys[i - 1];
        const way = Math.hypot(...end.map((v, n) => v - from[n]));
        const speed = way && (1.5 * way) / (t - before) / 58.2;
        const trains = quick.some(([a, b]) => before >= a && t <= b);
        assert.ok(speed < (trains ? 7 : 2.6), `${who} ${k} ${t}: ${speed}`);
      });
      for (let t = 0; t < loop; t += 0.1) {
        const { missed } = bodies.leg(who, k, t);
        assert.ok(missed < 0.6, `${who} ${k} ${t}: ${missed}`);
      }
    }
}
test("hands and feet of those who meet reach their places without a jerk", () =>
  reaches(meeting, names, LOOP));

test("a cup goes from a hand into a hand, and in the end all four have one", () => {
  const { PASSES, BACK, palm, cups } = meeting;
  for (const [list, k] of [
    [PASSES, 1],
    [BACK, -1],
  ])
    for (const [t, a, b] of list) {
      const [from, to] = [palm(a, k, t), palm(b, -k, t)];
      const far = Math.hypot(from.x - to.x, from.h - to.h, from.z - to.z);
      assert.ok(far < 1, `${a} ${b} ${t}: ${far}`);
    }
  const has = (who, t) =>
    [-1, 1].flatMap((k) => cups(who, k).filter(([a, b]) => a < t && t < b));
  for (const who of names) {
    for (let t = 0; t < LOOP; t += 0.05)
      assert.ok(has(who, t).length < 3, `${who} ${t}`);
    assert.equal(has(who, golden.CHEERS + 1).length, 1, who);
    // She takes all of them home as the cap of the flask.
    assert.equal(has(who, golden.LIFTS).length, 0, who);
  }
});

test("the mat, the flask and the box lie where the hands leave them", () => {
  const { palm, rollAt, DOWN, TAKEN, STANDS } = meeting;
  const { LAID, LIFTS, PUTS, TAKES, FLASK, BOX } = golden;
  const close = (p, to, name) => {
    const far = Math.hypot(p.x - to.x, p.h - to.h);
    assert.ok(far < 2.2, `${name}: ${far}`);
  };
  close(palm("hero", -1, LAID), rollAt(LAID), "the roll");
  close(palm("hero", 1, LIFTS), rollAt(LIFTS), "the roll again");
  const flask = { ...FLASK, h: STANDS.flask * UNIT };
  for (const t of [...DOWN, ...TAKEN])
    close(palm("tea", -1, t + 0.03), flask, `the flask ${t}`);
  const side = { x: BOX.x + 10.5 * UNIT, h: STANDS.box * UNIT };
  for (const t of [PUTS, TAKES]) close(palm("he", 1, t), side, `the box ${t}`);
});

test("the mat unrolls to the end and is rolled up again", () => {
  const { unrolled, LAID, FLAT, ROLLS, ROLLED } = golden;
  assert.equal(unrolled(LAID), 0);
  assert.ok(unrolled(FLAT) > 0.999 && unrolled(ROLLS) > 0.999);
  assert.ok(unrolled(ROLLED) < 1e-9);
  for (let t = LAID; t < FLAT; t += 0.05)
    assert.ok(unrolled(t + 0.05) >= unrolled(t), `${t}`);
});

test("the evening is a story of its own, in this order", () => {
  const { START, COMES, ASKS, STARS, LAUGHS, HIDES, MOVES, TRIES } = evening;
  const { SHRUGS, OFFERS, MIMES, PEEKS, GUESSED, SUN, SINKS, DOWN } = evening;
  const { LIGHTS, NOTICED, TURNS, LIFTS, GATHERS, FOLDED, ARRIVE } = evening;
  const { CRABS, DARK, THROWS, SPREAD, LOOP: loop, SEATED } = evening;
  const story = [
    START,
    COMES,
    ASKS,
    STARS,
    LAUGHS,
    HIDES,
    MOVES.tea,
    TRIES,
    SHRUGS,
    OFFERS,
    MIMES,
    PEEKS,
    GUESSED,
    SUN,
    SINKS,
    NOTICED,
    TURNS,
    LIFTS,
    GATHERS,
    FOLDED,
    CRABS.come,
    CRABS.sit,
    Math.max(...Object.values(ARRIVE)),
    DARK,
    CRABS.scatter,
    CRABS.away,
    THROWS,
    SPREAD,
    loop,
  ];
  story.forEach((t, i) => assert.ok(!i || t > story[i - 1], `${i}: ${t}`));
  // The game is short: the lights go on before the second riddle is solved.
  assert.ok(LIGHTS > SINKS && LIGHTS < DOWN && LIGHTS < NOTICED);
  // Who shows gives his place away: the two never sit at the same time.
  for (let t = 0; t < loop; t += 0.1)
    assert.ok(evening.low("hero", t) * evening.low("five", t) === 0, `${t}`);
  // The plaid lies as long as somebody sits on it.
  for (const all of Object.values(SEATED))
    for (const [down, up] of all) {
      if (up < loop) assert.ok(up + 1.6 < GATHERS);
      if (down > 0 && up > loop) assert.ok(down > SPREAD);
    }
});

test("five run to the lights, grow small there and nobody sees them return", () => {
  const { ARRIVE, LEAVES, seen } = evening;
  for (const who of evening.names) {
    const at = (t) => onPicture(evening.place(who, t), 0, 0);
    // Their size changes evenly, without a jump where the far way begins.
    for (let t = LEAVES[who] - 2; t < ARRIVE[who] - 0.2; t += 0.1) {
      const [a, b] = [at(t), at(t + 0.1)];
      assert.ok(b.size < a.size && a.size - b.size < 0.02, `${who} ${t}`);
      assert.ok(Math.abs(a.x - b.x) < 2, `${who} ${t}`);
    }
    const door = at(ARRIVE[who]);
    assert.ok(door.x > 740 && door.x < 800, who);
    assert.ok(door.size * 96 < 13, `${who}: ${door.size * 96}`);
    assert.equal(seen(who, ARRIVE[who]), 0);
    // The next evening everybody comes from behind the edge.
    const { x, size } = at(70.1);
    assert.ok(x - 20 * size > 880, `${who}: ${x}`);
    assert.ok(
      gap(evening.place(who, 0), evening.place(who, evening.LOOP)) < 0.01,
    );
  }
});

test("in the evening everybody stays out of the water and leaves the others room", () => {
  for (let t = 0; t < evening.LOOP; t += 0.1) {
    // Too far or behind the edge they are not counted.
    const near = evening.names
      .map((who) => [who, evening.place(who, t)])
      .filter(([, p]) => p.z < 2400 && p.x < 138);
    near.forEach(([who, p], i) => {
      assert.ok(p.x > shore(p.z) + 14, `${who} ${t}`);
      for (const [other, q] of near.slice(i + 1))
        assert.ok(gap(p, q) > 32.5, `${who} ${other} ${t}: ${gap(p, q)}`);
    });
  }
});

test("hands and feet of those who play charades reach their places", () =>
  reaches(charades, evening.names, evening.LOOP));

test("the lantern and the plaid stay where the hands leave them", () => {
  const { LANTERN, LIFTS, PUTS, PLAID, FOLDED, THROWS, spread } = evening;
  const { palm, TALL } = charades;
  for (const t of [LIFTS, PUTS]) {
    const { x, h } = palm("he", -1, t);
    const far = Math.hypot(x - LANTERN.x, h - TALL * UNIT);
    assert.ok(far < 2.2, `the lantern ${t}: ${far}`);
  }
  // The hand holds the folded plaid at its end.
  for (const t of [FOLDED, THROWS - 0.1]) {
    const { x, h } = palm("tea", 1, t);
    assert.ok(x > PLAID.left && x < PLAID.left + 25, `${t}: ${x}`);
    assert.ok(h < 15, `${t}: ${h}`);
  }
  assert.equal(spread(0), 1);
  assert.ok(spread(FOLDED) < 0.11 && spread(THROWS - 0.1) < 0.11);
  assert.ok(spread(evening.SPREAD) > 0.999);
});

test("before dawn people show, crabs repeat, and then the other way round", () => {
  const { START, SQUATS, STARS, COME, NOTICES, AGREES, SINK, RAISE } = predawn;
  const { JUMPS, FALLS, HELPS, TURNED, SITS, WALKS, LAUGHS, RISES } = predawn;
  const { FIVES, LEAVE, LOOP: loop, PEEKS, ends } = predawn;
  const story = [
    START,
    SQUATS.from,
    ends(SQUATS),
    STARS.from,
    ends(STARS),
    COME,
    NOTICES,
    AGREES,
    SINK.from,
    ends(SINK),
    RAISE.from,
    ends(RAISE),
    JUMPS.from,
    FALLS,
    HELPS,
    TURNED,
    SITS,
    WALKS[0],
    LAUGHS,
    RISES,
    FIVES,
    LEAVE,
    loop,
  ];
  story.forEach((t, i) => assert.ok(!i || t > story[i - 1], `${i}: ${t}`));
  // The guest sees them in the leaves long before they run out.
  for (const t of Object.values(PEEKS))
    assert.ok(t > SQUATS.from && t < COME - 3);
  // The little one does not lie on its back for long.
  assert.ok(TURNED - FALLS < 6);
});

test("before dawn everybody comes from behind the edge and goes back there", () => {
  const { names, place, LOOP: loop } = predawn;
  for (const who of names) {
    for (const t of [0, loop - 1]) {
      const { x, size } = onPicture(place(who, t), 0, 0);
      assert.ok(x - 22 * size > 880, `${who} ${t}: ${x}`);
    }
    assert.ok(gap(place(who, 0), place(who, loop)) < 0.01, who);
  }
});

test("before dawn everybody stays out of the water, apart and off the crabs", () => {
  const { names, place, PLACES, ROW, LOOP: loop } = predawn;
  for (let t = 0; t < loop; t += 0.1) {
    const near = names
      .map((who) => [who, place(who, t)])
      .filter(([, p]) => p.x < 138);
    near.forEach(([who, p], i) => {
      assert.ok(p.x > shore(p.z) + 14, `${who} ${t}`);
      for (const [other, q] of near.slice(i + 1))
        assert.ok(gap(p, q) > 32.5, `${who} ${other} ${t}: ${gap(p, q)}`);
      // Nobody steps over the row: they stand behind it or beside it.
      for (const x of Object.values(PLACES))
        assert.ok(gap(p, { x, z: ROW }) > 30, `${who} ${t} ${x}`);
    });
  }
  for (const x of Object.values(PLACES)) assert.ok(x > shore(ROW) + 20, `${x}`);
});

test("hands and feet of those who train before dawn reach their places", () =>
  reaches(warmup, predawn.names, predawn.LOOP, predawn.plays));

test("a palm meets a claw and the little one is turned over by hand", () => {
  const { FIVES, HELPS, TURNED, PLACES } = predawn;
  const { claw, copies, palm } = warmup;
  for (const [who, crab] of [
    ["tea", "first"],
    ["five", "third"],
  ]) {
    const [hand, tip] = [palm(who, 1, FIVES + 0.05), claw(crab, -1)];
    const far = Math.hypot(hand.x - tip.x, hand.h - tip.h);
    assert.ok(far < 3.5, `${who}: ${far}`);
    // The claw is up at that moment.
    assert.ok(copies(crab, FIVES).left < 0, crab);
  }
  for (const t of [HELPS, HELPS + 0.3, TURNED]) {
    const { x, h } = palm("hero", 1, t);
    assert.ok(Math.abs(x - PLACES.little) < 20 && h < 28, `${t}: ${x} ${h}`);
  }
});

test("crabs repeat what people do: down together, and the little one later", () => {
  const { SINK, RAISE, crabs } = predawn;
  const lowest = (pose, from, to) => {
    let best = [0, -1];
    for (let t = from; t < to; t += 0.02)
      if (pose(t) > best[1] + 1e-6) best = [t, pose(t)];
    return best[0];
  };
  for (let i = 0; i < SINK.count; i++) {
    const from = SINK.from + i * SINK.beat;
    const she = lowest((t) => warmup.body("tea", t)[0], from, from + 1.5);
    for (const who of crabs) {
      const late =
        lowest((t) => warmup.copies(who, t).dip, from, from + SINK.beat + 0.4) -
        she;
      if (who === "little") assert.ok(late > 0.5 && late < 1, `${late}`);
      else assert.ok(late >= 0 && late < 0.35, `${who} ${i}: ${late}`);
    }
  }
  // A man lifts a leg, a crab all the legs of the same side.
  const top = RAISE.from + 0.95;
  const { liftRight, liftLeft, lean } = warmup.copies("first", top);
  assert.ok(liftRight > 30 && liftLeft === 0 && lean < 0);
});

test("a squat keeps the feet where they are", () => {
  const { DOWN, leg } = squat;
  for (let y = 0; y <= DOWN; y++)
    for (const s of [-1, 1]) assert.ok(leg(s, y).missed < 0.2, `${s} ${y}`);
});

test("a tour over the sand begins and ends in the same pose", () => {
  for (const kind of ["builds", "heaps"])
    for (const s of [-1, 1]) {
      const keys = squat.posed(s, squat.work(kind, 1, s));
      keys[0][1].angles.forEach((v, i) =>
        assert.ok(Math.abs(v - keys.at(-1)[1].angles[i]) < 0.01),
      );
    }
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
