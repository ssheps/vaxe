import { test } from "node:test";
import assert from "node:assert/strict";
import { debugMinutes, debugSun, real } from "../features/debug/debug.ts";
import { daylight } from "../features/city/sun-model.ts";

const sun = {
  date: "2026-12-20",
  status: "normal",
  sunrise: 369,
  sunset: 1039,
  dawn: 345,
  dusk: 1063,
};

test("without the panel nothing is replaced", () => {
  assert.equal(debugSun(real, sun), sun);
  assert.equal(debugMinutes(real, sun, 600), 600);
});

test("every part of the day gets a minute that belongs to it", () => {
  for (const clock of [
    "night",
    "predawn",
    "sunrise",
    "day",
    "late",
    "golden",
    "evening",
  ]) {
    const minute = debugMinutes({ ...real, clock }, sun, 600);
    assert.equal(daylight(sun, minute).phase, clock);
  }
  assert.equal(debugMinutes({ ...real, clock: 0 }, sun, 600), 0);
});

test("a part of the day that never comes keeps the real clock", () => {
  const polar = debugSun({ ...real, sun: "polar_day" }, sun);
  assert.equal(polar.status, "polar_day");
  assert.equal(debugMinutes({ ...real, clock: "golden" }, polar, 600), 600);
  assert.equal(debugSun({ ...real, sun: "none" }, sun), null);
});
