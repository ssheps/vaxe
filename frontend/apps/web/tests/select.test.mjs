import { test } from "node:test";
import assert from "node:assert/strict";
import { jump, match } from "../features/select/match.ts";
import { places } from "../features/debug/world.ts";

const cities = places.map(({ key, spot, country }) => ({
  value: key,
  label: spot.name,
  detail: country,
}));
const names = (query) => match(cities, query).map((city) => city.label);

test("a city is found by its first letters, in any case", () => {
  assert.deepEqual(names("Нячанг"), ["Нячанг"]);
  assert.deepEqual(names("  нячан"), ["Нячанг"]);
  assert.equal(names("пек")[0], "Пекин");
});

test("a country gives its cities, two words narrow the search", () => {
  const vietnam = names("вьетнам");
  assert.ok(vietnam.includes("Дананг") && vietnam.includes("Нячанг"));
  assert.deepEqual(names("китай пекин"), ["Пекин"]);
  assert.deepEqual(names("нью йорк"), ["Нью-Йорк"]);
});

test("the closest name goes first, nothing fits nonsense", () => {
  const options = ["Старый Рим", "Крим", "Рим"].map((label) => ({
    value: label,
    label,
  }));
  assert.deepEqual(
    match(options, "рим").map((o) => o.label),
    ["Рим", "Старый Рим", "Крим"],
  );
  assert.deepEqual(names("абракадабра"), []);
  assert.equal(match(cities, " - ").length, cities.length);
});

test("accents and ё may be skipped", () => {
  const options = ["Đà Nẵng", "Королёв"].map((label) => ({
    value: label,
    label,
  }));
  assert.equal(match(options, "da nang")[0]?.label, "Đà Nẵng");
  assert.equal(match(options, "королев")[0]?.label, "Королёв");
});

test("a letter walks through the options that start with it", () => {
  const options = ["Кофе", "Море", "Кино"].map((label) => ({
    value: label,
    label,
  }));
  assert.equal(jump(options, "к", -1), 0);
  assert.equal(jump(options, "к", 0), 2);
  assert.equal(jump(options, "к", 2), 0);
  assert.equal(jump(options, "ки", 0), 2);
  assert.equal(jump(options, "я", 0), -1);
});

test("another spelling finds the option, also without the space", () => {
  const options = [
    { value: 1, label: "Нячанг", detail: "Вьетнам", also: "nha-trang" },
    { value: 2, label: "Дананг", detail: "Вьетнам", also: "da-nang" },
  ];
  for (const query of ["da nang", "Danang", "dan", "дана", "Đà Nẵng"])
    assert.deepEqual(
      match(options, query).map((o) => o.value),
      [2],
      query,
    );
});
