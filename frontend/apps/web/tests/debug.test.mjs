import { test } from "node:test";
import assert from "node:assert/strict";
import { debugMinutes, real } from "../features/debug/debug.ts";
import { pack, parseKeptSpot, unpack } from "../features/debug/kept-spot.ts";
import { spotOf, world } from "../features/debug/world.ts";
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
  const polar = { status: "polar_day", date: "2026-06-21" };
  assert.equal(debugMinutes({ ...real, clock: "golden" }, polar, 600), 600);
});

test("the panel knows every country, and each city has a point on the map", () => {
  assert.ok(world.length > 190);
  assert.equal(new Set(world.map((c) => c.code)).size, world.length);
  for (const { code, name, cities } of world) {
    assert.match(code, /^[A-Z]{2}$/);
    assert.notEqual(name, code);
    assert.ok(cities.length, name);
    assert.equal(new Set(cities.map((c) => c.name)).size, cities.length, name);
    for (const city of cities) {
      assert.match(city.name, /^\p{Lu}[\p{L}\- ]+$/u);
      assert.ok(Math.abs(city.latitude) <= 90, city.name);
      assert.ok(Math.abs(city.longitude) <= 180, city.name);
    }
  }
  const china = world.find((c) => c.code === "CN");
  assert.deepEqual(china.cities[0], {
    name: "Пекин",
    latitude: 39.904,
    longitude: 116.407,
  });
});

test("a remembered place comes back the same, a broken one is dropped", () => {
  const played = { spot: spotOf("CN Пекин"), returning: true };
  assert.equal(played.spot?.name, "Пекин");
  const raw = JSON.stringify(pack(played));
  assert.ok(!raw.includes("39."));
  assert.equal(unpack(parseKeptSpot(raw)).spot, played.spot);
  assert.equal(unpack(parseKeptSpot(raw)).returning, true);
  assert.equal(parseKeptSpot(null), null);
  assert.equal(parseKeptSpot("null"), null);
  assert.deepEqual(parseKeptSpot('{"place":"XX Нигде","returning":1}'), {
    place: null,
    returning: false,
  });
});
