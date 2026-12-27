import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCityConfig, season } from "../features/admin/model.ts";

test("a season reads as ranges", () => {
  const year = Array.from({ length: 12 }, (_, i) => i + 1);
  for (const [months, text] of [
    [year, "Круглый год"],
    [[3, 4, 5, 6, 7, 8], "мар–авг"],
    [[5], "май"],
    [[1, 2, 6, 11, 12], "июн, ноя–фев"],
  ])
    assert.equal(season(months), text);
});

test("a city without a config is not a damaged answer", () => {
  const city = {
    slug: "hue",
    name: "Хюэ",
    country: "Вьетнам",
    timeZone: null,
    open: false,
    version: 0,
    updatedAt: null,
    month: 12,
    config: null,
  };
  assert.deepEqual(parseCityConfig(city), city);
  assert.throws(() => parseCityConfig({ ...city, config: { scene: null } }));
  assert.throws(() => parseCityConfig({ ...city, open: "yes" }));
});
