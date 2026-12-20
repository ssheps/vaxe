import { test } from "node:test";
import assert from "node:assert/strict";
import {
  measurement,
  parseDirectory,
  parseDecision,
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
  city: { ...city, cover: { template: "A01", assetPath: "/nha-trang.webp" } },
};
test("manual decision validates city, source and public image paths", () => {
  assert.equal(parseDecision(approved, "manual").slug, city.slug);
  assert.throws(() => parseDecision(approved, "browser"));
  for (const assetPath of [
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
