import { test } from "node:test";
import assert from "node:assert/strict";
import { check } from "../art/anatomy.mjs";
import { pose } from "../features/city/da-nang/camera.ts";

const STEP = 0.05;
/** A walker in the light who takes a step twice in 1.12 s and holds a cup. */
function walker(spoil = {}) {
  const rows = Array.from({ length: 200 }, (_, n) => {
    const t = n * STEP;
    const { size, shift } = pose({ x: -120, z: 1000 + 80 * t });
    const phase = (t % 1.12) / 1.12;
    const row = {
      t,
      lit: { guest: 1 },
      stands: { guest: false },
      companies: [{ size, shift }],
      pets: [{ seen: 1, size: 0.5, x: 0, y: 0, paw: 0 }],
      sinks: [0],
      legs: [
        { seen: 1, bent: phase < 0.4 ? 0.88 : 1 },
        { seen: 1, bent: phase > 0.5 && phase < 0.9 ? 0.88 : 1 },
      ],
      arms: [
        {
          seen: 1,
          upper: 10,
          fore: -90,
          bones: [1, 1],
          shoulder: 0,
          palm: { x: 0, y: -60 },
          cup: { seen: 1, tilt: 0 },
          held: 0,
        },
      ],
    };
    spoil.row?.(row, n);
    if (spoil.arm) Object.assign(row.arms[0], spoil.arm(t, n));
    return row;
  });
  return {
    step: STEP,
    names: {
      arms: [{ company: "guest", who: "guest .holds", side: -1 }],
      legs: [{ company: "guest" }, { company: "guest" }],
      companies: ["guest"],
      sinks: [{ who: "guest .sinks" }],
      pets: [{ who: "cat" }],
    },
    rows,
  };
}
const found = (spoil) => [
  ...new Set(check(walker(spoil)).map(({ what }) => what)),
];

test("a calm walk with a cup is fine", () => {
  assert.deepEqual(found(), []);
});

const arms = {
  "elbow folds too far": () => ({ fore: 175 }),
  "upper arm goes through the chest": () => ({ upper: -80 }),
  "bone gets longer": () => ({ bones: [1.2, 1] }),
  "arm leaves the body": () => ({ shoulder: 5 }),
  "cup spills": () => ({ cup: { seen: 1, tilt: 80 } }),
  "hand is off the thing it holds": () => ({ held: 6 }),
  "shoulder is too fast": (t) => ({ upper: t < 5 ? 0 : 90 }),
  "elbow is too fast": (t) => ({ fore: t < 5 ? -20 : -120 }),
  "hand is too fast": (t) => ({ palm: { x: t < 5 ? 0 : 20, y: -60 } }),
};
for (const [what, arm] of Object.entries(arms))
  test(`noticed: ${what}`, () => {
    assert.deepEqual(found({ arm }), [what]);
  });

test("noticed: feet wait while the body goes, or go while it waits", () => {
  const still = (row) => row.legs.forEach((leg) => (leg.bent = 1));
  assert.deepEqual(found({ row: still }), ["slides without a step"]);
  const stays = (row) => (row.companies[0] = pose({ x: -120, z: 1000 }));
  assert.ok(found({ row: stays }).includes("steps when it stands"));
});

test("noticed: someone minces", () => {
  const slow = (row) =>
    (row.companies[0] = pose({ x: -120, z: 1000 + 35 * row.t }));
  assert.deepEqual(found({ row: slow }), ["minces"]);
});

test("noticed: someone jumps to another place", () => {
  const jumps = (row, n) => {
    if (n > 100) row.companies[0] = pose({ x: 60, z: 1000 + 80 * row.t });
  };
  assert.ok(found({ row: jumps }).includes("walks too fast"));
});

test("noticed: someone drops on the bench", () => {
  const drops = (seconds) => (row) => {
    row.sinks[0] = 17 * Math.min(1, Math.max(0, (row.t - 4) / seconds));
  };
  assert.deepEqual(found({ row: drops(0.5) }), ["sits or stands up too fast"]);
  assert.deepEqual(found({ row: drops(1.6) }), []);
});

test("noticed: a pet runs faster than its paws", () => {
  const runs = (step, speed) => (row) =>
    Object.assign(row.pets[0], {
      x: speed * row.t,
      paw: 30 * Math.cos((Math.PI * row.t) / step),
    });
  assert.deepEqual(found({ row: runs(0.17, 70) }), []);
  assert.deepEqual(found({ row: runs(0.85, 70) }), ["paws are too slow"]);
  assert.deepEqual(found({ row: runs(0.17, 12) }), ["paws are too fast"]);
});

test("a folded arm that goes away from the viewer is not broken", () => {
  assert.deepEqual(
    found({ arm: () => ({ fore: 175, bones: [0.7, 0.6] }) }),
    [],
  );
});

test("nobody looks at the elbow in the dark", () => {
  const dark = (row) => (row.lit.guest = 0);
  assert.deepEqual(found({ row: dark, arm: () => ({ fore: 175 }) }), []);
});
