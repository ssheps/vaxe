import { test } from "node:test";
import assert from "node:assert/strict";
import { ideasFor, parseConfig } from "../features/city/city-config.ts";

const template = (code, more) => ({
  code,
  icon: code,
  time: "18:00",
  light: false,
  label: "Label",
  title: "Title",
  phrases: ["Phrase"],
  ...more,
});
const config = {
  version: 3,
  scene: "da-nang",
  templates: [template("sit"), template("dawn", { time: "dawn" })],
  order: {
    morning: ["sit", "dawn"],
    evening: ["sit", "dawn"],
    night: ["dawn", "sit"],
  },
  places: [{ name: "Cầu Rồng", lat: 16.0606, lng: 108.224 }],
  areas: [{ code: "river", name: "У реки", lat: 16.06, lng: 108.22 }],
  limits: { leadMinutes: 120, days: 14, title: 70, about: 500, comment: 300 },
  bounds: [108.15, 15.99, 108.3, 16.14],
};

test("the hour chooses the order of the ideas", () => {
  const parsed = parseConfig(config);
  const codes = (phase) => ideasFor(parsed, phase).map((t) => t.code);
  assert.deepEqual(codes("predawn"), ["dawn", "sit"]);
  assert.deepEqual(codes("golden"), ["sit", "dawn"]);
});

test("a city without a config is valid and empty", () => {
  const order = { morning: [], evening: [], night: [] };
  const { limits } = config;
  const empty = {
    scene: null,
    templates: [],
    order,
    places: [],
    areas: [],
    limits,
    bounds: config.bounds,
  };
  assert.deepEqual(parseConfig({ version: 0, ...empty }), empty);
});

test("a damaged config is rejected", () => {
  for (const bad of [
    { scene: 5 },
    { templates: null },
    { templates: [template("sit"), template("sit")] },
    { templates: [template("sit"), template("dawn", { time: "25:00" })] },
    { templates: [template("sit"), template("dawn", { title: "" })] },
    { order: { ...config.order, night: ["dawn"] } },
    { order: { ...config.order, night: ["dawn", "dawn"] } },
    { places: [{ name: "Nowhere", lat: 91, lng: 0 }] },
    { areas: [{ name: "Nowhere", lat: 91, lng: 0 }] },
    { limits: { ...config.limits, days: 0 } },
    { bounds: [108.3, 15.99, 108.15, 16.14] },
    { bounds: [1, 2] },
  ])
    assert.throws(
      () => parseConfig({ ...config, ...bad }),
      JSON.stringify(bad),
    );
});
