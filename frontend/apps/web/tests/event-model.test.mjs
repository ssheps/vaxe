import { test } from "node:test";
import assert from "node:assert/strict";
import {
  eventDays,
  ideas,
  kinds,
  lightAt,
  parseContact,
  parseEvent,
  usualTime,
} from "../features/city/event-model.ts";

const sun = {
  date: "2026-12-20",
  status: "normal",
  sunrise: 369,
  sunset: 1039,
  dawn: 345,
  dusk: 1063,
};
const zone = "Asia/Ho_Chi_Minh";

test("every hour offers all ideas and ends with the guest's own", () => {
  for (const order of Object.values(ideas)) {
    assert.deepEqual([...order].sort(), [...kinds].sort());
    assert.equal(order.at(-1), "own");
  }
});

test("an event starts on the next weekend that leaves time to reply", () => {
  const days = (now) => eventDays(zone, new Date(now));
  const next = ["2026-12-26", "2026-12-27"];
  assert.deepEqual(days("2026-12-20T05:00Z"), [...next, "2026-12-21"]);
  assert.deepEqual(days("2026-12-24T05:00Z"), [...next, "2026-12-25"]);
  // Friday: Saturday is tomorrow, so it is offered once.
  assert.deepEqual(days("2026-12-25T05:00Z"), [
    "2026-12-27",
    "2027-01-02",
    "2026-12-26",
  ]);
  // Late evening in UTC is already the next day in the city.
  assert.equal(days("2026-12-20T18:00Z")[2], "2026-12-22");
});

test("sunrise follows the sun of the city", () => {
  assert.equal(usualTime("dawn", sun), "05:45");
  assert.equal(usualTime("dawn", { ...sun, dawn: null }), "05:35");
  assert.equal(usualTime("dawn", null), "05:30");
  assert.equal(usualTime("games", null), "18:00");
});

test("the light of the chosen time", () => {
  for (const [time, light] of [
    ["05:00", "early"],
    ["05:45", "dusk"],
    ["07:00", "bright"],
    ["17:30", "dusk"],
    ["19:00", "dark"],
    ["", null],
  ])
    assert.equal(lightAt(sun, time), light, time);
  assert.equal(lightAt(null, "07:00"), null);
});

test("a contact is a username or a phone number", () => {
  for (const [network, raw, value] of [
    ["telegram", "@sergei_test", "sergei_test"],
    ["telegram", "https://t.me/sergei_test", "sergei_test"],
    ["telegram", "https://example.com/x", null],
    ["instagram", "instagram.com/some.one/", "some.one"],
    ["facebook", "https://www.facebook.com/some.one", "some.one"],
    ["whatsapp", "+84 (90) 123-45-67", "+84901234567"],
    ["zalo", "@name", null],
    ["telegram", "", null],
  ])
    assert.equal(parseContact(network, raw), value, raw);
});

test("a damaged event is rejected", () => {
  const event = {
    kind: "yoga",
    slug: "da-nang",
    title: "Йога",
    date: "2026-12-26",
    time: "07:00",
    place: "",
    published: true,
  };
  assert.deepEqual(parseEvent(JSON.stringify(event)), event);
  assert.equal(parseEvent(null), null);
  assert.equal(parseEvent("null"), null);
  for (const bad of [
    { kind: "quiz" },
    { title: "" },
    { date: "2026-13-45" },
    { time: "7" },
    { place: 5 },
  ])
    assert.throws(() => parseEvent(JSON.stringify({ ...event, ...bad })));
});
