import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clockText,
  daylight,
  finish,
  minutesIn,
  parseSun,
} from "../features/city/sun-model.ts";

const raw = {
  date: "2026-12-20",
  status: "normal",
  sunrise: "2026-12-20T06:09:18+07:00",
  sunset: "2026-12-20T17:19:45+07:00",
  dawn: "2026-12-20T05:45:30+07:00",
  dusk: "2026-12-20T17:43:30+07:00",
};
const sun = parseSun(raw);

test("sun times keep the city wall clock", () => {
  assert.deepEqual(sun, {
    date: raw.date,
    status: "normal",
    sunrise: 369,
    sunset: 1039,
    dawn: 345,
    dusk: 1063,
  });
  assert.equal(minutesIn("Asia/Ho_Chi_Minh", new Date("2026-12-20T17:00Z")), 0);
  assert.equal(clockText(1444), "00:04");
});

test("missing or broken sun data is dropped", () => {
  for (const bad of [
    undefined,
    null,
    "sun",
    {},
    { ...raw, sunrise: null },
    { ...raw, sunset: raw.sunrise },
    { ...raw, sunset: "2027-12-20T17:19:45+07:00" },
    { ...raw, status: "eclipse" },
  ])
    assert.equal(parseSun(bad), null);
  assert.equal(parseSun({ ...raw, dawn: undefined, dusk: "late" }).dusk, null);
});

test("each part of the day has its own light", () => {
  const phases = {
    180: "night",
    308: "night",
    309: "predawn",
    369: "sunrise",
    399: "sunrise",
    400: "day",
    918: "day",
    919: "late",
    1007: "late",
    1008: "golden",
    1038: "golden",
    1039: "evening",
    1379: "evening",
    1380: "night",
  };
  for (const [clock, phase] of Object.entries(phases))
    assert.equal(daylight(sun, Number(clock)).phase, phase, clock);
  assert.equal(daylight(sun, 960).left, 79);
});

test("unknown and polar light never invents a sunset", () => {
  assert.equal(daylight(null, 180).phase, "night");
  assert.equal(daylight(null, 1100).phase, "day");
  const polar = (status) => parseSun({ date: raw.date, status });
  assert.equal(daylight(polar("polar_day"), 60).phase, "day");
  assert.equal(daylight(polar("polar_night"), 720).phase, "evening");
  const white = { ...sun, sunrise: 175, sunset: 1444, dawn: null, dusk: null };
  assert.equal(daylight(white, 2).phase, "golden");
  assert.equal(daylight(white, 2).left, 2);
});

test("a walk is compared with the remaining light", () => {
  assert.equal(finish(sun, 79, 45), "light");
  assert.equal(finish(sun, 79, 120), "dark");
  assert.equal(finish(sun, 31, 45), "dusk");
});
