import { test } from "node:test";
import assert from "node:assert/strict";
import { firstDay, lightAt, usualTime } from "../features/city/event-model.ts";

const sun = {
  date: "2026-12-20",
  status: "normal",
  sunrise: 369,
  sunset: 1039,
  dawn: 345,
  dusk: 1063,
};

test("an event starts on the next weekend that leaves time to reply", () => {
  for (const [today, day] of [
    ["2026-12-20", "2026-12-26"],
    ["2026-12-24", "2026-12-26"],
    // Friday: Saturday is tomorrow, so Sunday is offered.
    ["2026-12-25", "2026-12-27"],
    ["2026-12-26", "2027-01-02"],
  ])
    assert.equal(firstDay(today), day);
});

test("sunrise follows the sun of the city", () => {
  assert.equal(usualTime("dawn", sun), 345);
  assert.equal(usualTime("dawn", { ...sun, dawn: null }), 335);
  assert.equal(usualTime("dawn", null), 330);
  assert.equal(usualTime("18:30", null), 1110);
});

test("the light of the chosen time", () => {
  for (const [at, light] of [
    [300, "early"],
    [345, "dusk"],
    [420, "bright"],
    [1050, "dusk"],
    [1140, "dark"],
  ])
    assert.equal(lightAt(sun, at), light, String(at));
  assert.equal(lightAt(null, 420), null);
});
