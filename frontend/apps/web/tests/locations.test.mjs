import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cityFor,
  offer,
  parseNearest,
  measurement,
  parseDirectory,
  parseDecision,
  parseKept,
} from "../features/city/locations.ts";
const country = { name: "Vietnam", code: "VN" };
const city = {
  name: "Nha Trang",
  slug: "nha-trang",
  id: 42,
  timeZone: "Asia/Ho_Chi_Minh",
  autoDetect: true,
};
const approved = {
  source: "manual",
  decision: "approve",
  reason: null,
  country,
  city: {
    ...city,
    cover: {
      template: "A01",
      assetPath: "/media/city-views/" + "a".repeat(64) + ".webp",
    },
  },
};
test("manual decision validates city, source and public image paths", () => {
  assert.equal(parseDecision(approved, "manual").slug, city.slug);
  assert.throws(() => parseDecision(approved, "browser"));
  for (const assetPath of [
    "/nha-trang.webp",
    "//external.example/",
    "/media/city-views/../secret",
    "data:text/html,test",
  ]) {
    assert.throws(() =>
      parseDecision(
        {
          ...approved,
          city: { ...city, cover: { template: "A01", assetPath } },
        },
        "manual",
      ),
    );
  }
});
test("a refusal tells the place without vaxe from an unclear one", () => {
  const refuse = (reason) =>
    parseDecision(
      {
        source: "browser",
        decision: "decline",
        reason,
        country: null,
        city: null,
      },
      "browser",
    );
  assert.equal(refuse("outside_coverage"), "outside");
  assert.equal(refuse("low_accuracy"), "unsure");
  assert.equal(refuse("ambiguous_location"), "unsure");
});
test("a supported place wins, any other keeps the last supported city", () => {
  const [nhaTrang, daNang] = [{ id: 1 }, { id: 2 }];
  assert.equal(cityFor(daNang, nhaTrang), daNang);
  assert.equal(cityFor("outside", nhaTrang), nhaTrang);
  assert.equal(cityFor("outside", null), "outside");
  // An unclear reading says nothing about the place.
  assert.equal(cityFor("unsure", nhaTrang), "unsure");
});
test("a guest outside gets a few close cities, never the whole long list", () => {
  const cities = (count) =>
    Array.from({ length: count }, (_, i) => ({ id: i + 1 }));
  const shown = (count, nearest) => {
    const { cities: near, more } = offer(cities(count), nearest);
    return [near.map(({ id }) => id), more];
  };
  assert.deepEqual(shown(2, [2, 1]), [[2, 1], false]);
  // A city without an area is never close, but a short list shows it as well.
  assert.deepEqual(shown(3, [3]), [[3, 1, 2], false]);
  assert.deepEqual(shown(100, [70, 8, 31]), [[70, 8, 31], true]);
  // The directory may already be without a city that was close.
  assert.deepEqual(shown(100, [170, 8]), [[8], true]);
  assert.deepEqual(shown(100, []), [[], true]);
  assert.deepEqual(parseNearest({ nearest: [3, "4", 1, 2, 9] }), [3, 1, 2]);
  assert.deepEqual(parseNearest({}), []);
});
test("empty catalog, duplicates, invalid timezone and traversal", () => {
  assert.deepEqual(parseDirectory({ countries: [] }), []);
  const directory = (...cities) =>
    parseDirectory({ countries: [{ ...country, cities }] });
  assert.equal(directory(city).length, 1);
  assert.throws(() => directory(city, city));
  assert.throws(() => directory({ ...city, timeZone: "Bad/Zone" }));
  assert.throws(() => directory({ ...city, slug: "../notes" }));
});
test("round coordinates once, carry uncertainty and omit altitude", () => {
  assert.deepEqual(
    measurement({
      coords: {
        latitude: 12.24507,
        longitude: 109.19432,
        accuracy: 25,
        altitude: 12,
      },
      timestamp: 0,
    }),
    {
      source: "browser",
      latitude: 12.245,
      longitude: 109.194,
      accuracyMeters: 105,
      capturedAt: "1970-01-01T00:00:00.000Z",
    },
  );
});

test("a kept city opens the page, a spoiled cookie only asks again", () => {
  const sun = {
    status: "normal",
    date: "2026-12-26",
    sunrise: 372,
    sunset: 1042,
    dawn: 349,
    dusk: null,
  };
  const city = {
    id: 2,
    slug: "da-nang",
    name: "Дананг",
    country: "Вьетнам",
    timeZone: "Asia/Ho_Chi_Minh",
    asset: null,
    template: "A01",
    sun,
  };
  const kept = { city, quiet: true };
  assert.deepEqual(parseKept(JSON.stringify(kept)), kept);
  for (const raw of [
    undefined,
    "",
    "{",
    "null",
    JSON.stringify({ city }),
    JSON.stringify({ quiet: true, city: { ...city, slug: "../x" } }),
    JSON.stringify({ quiet: true, city: { ...city, timeZone: "Mars" } }),
    JSON.stringify({ quiet: true, city: { ...city, template: "B7" } }),
    JSON.stringify({ quiet: true, city: { ...city, asset: "//evil/x.webp" } }),
  ])
    assert.equal(parseKept(raw), null, raw);
  // Without a good sun the city is still there, only without the light.
  const dark = { quiet: true, city: { ...city, sun: { ...sun, sunset: "x" } } };
  assert.equal(parseKept(JSON.stringify(dark)).city.sun, null);
});
