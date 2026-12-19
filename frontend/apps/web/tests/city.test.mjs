import test from "node:test";
import assert from "node:assert/strict";
import {
  parseNotes,
  filterFeed,
  parseDemo,
  initial,
} from "../features/city/model.ts";
const note = {
  id: "abc",
  locale: "ru",
  title: "Кофе",
  tags: ["food"],
  paragraphs: ["Днём", "Днём"],
  idea: "Чай",
  illustration: "coffee",
};
test("note contract accepts empty feed and repeated paragraphs", () => {
  assert.deepEqual(parseNotes({ items: [] }), []);
  assert.deepEqual(parseNotes({ items: [note] }), [note]);
});
test("reject malformed collections before rendering", () => {
  for (const data of [
    null,
    {},
    [note],
    { items: [null] },
    { items: [note, note] },
    ...[
      { id: "" },
      { title: 3 },
      { locale: "fr" },
      { idea: null },
      { tags: [] },
      { tags: [false] },
      { paragraphs: [" "] },
      { illustration: 5 },
    ].map((p) => ({ items: [{ ...note, ...p }] })),
  ])
    assert.throws(() => parseNotes(data));
});
test("unknown art cannot inject class names", () => {
  assert.equal(
    parseNotes({ items: [{ ...note, illustration: "foo dismiss" }] })[0]
      .illustration,
    "neutral",
  );
});
test("old saved data and duplicate plans keep distinct identities", () => {
  const plan = { title: "ABC", tag: "Еда", when: "Сегодня днём" };
  const demo = parseDemo(
    JSON.stringify({ ...initial, saved: ["abc"], plans: [plan, plan] }),
  );
  assert.deepEqual(demo.saved, ["abc"]);
  assert.equal(demo.plans[0].tag, "food");
  assert.equal(demo.plans[0].when, "today");
  assert.notEqual(demo.plans[0].id, demo.plans[1].id);
  assert.deepEqual(parseDemo(JSON.stringify(demo)), demo);
});
test("invalid browser data is rejected", () => {
  for (const raw of [
    "{",
    "null",
    "{}",
    ...[
      { plans: [{}] },
      { radius: 42 },
      { member: "false" },
      { saved: [null] },
    ].map((p) => JSON.stringify({ ...initial, ...p })),
  ])
    assert.throws(() => parseDemo(raw));
});
test("search combines topic, text and bookmarks", () => {
  const demo = { ...initial, saved: ["abc"] };
  const notes = [note, { ...note, id: "b" }];
  const feed = filterFeed(notes, demo, {
    filter: "food",
    query: " #ДНЁМ ",
    onlySaved: true,
  });
  assert.deepEqual(feed.visible, [note]);
  assert.deepEqual(
    filterFeed(notes, demo, { filter: "sport", query: "", onlySaved: false })
      .visible,
    [],
  );
});

test("tag search uses translated labels and filters keep their codes", () => {
  for (const [locale, query] of [
    ["ru", "#еда"],
    ["en", "#food"],
    ["vi", "#ẩm thực"],
  ]) {
    const result = filterFeed(
      [note],
      initial,
      { filter: "food", query, onlySaved: false },
      locale,
    );
    assert.deepEqual(result.visible, [note]);
  }
});
