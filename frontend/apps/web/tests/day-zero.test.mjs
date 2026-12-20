import test from "node:test";
import assert from "node:assert/strict";
import { planIds, parsePlans } from "../features/day-zero/model.ts";
import { ideas, phrases } from "../features/day-zero/ideas.ts";

test("day zero bookmarks use known unique plan IDs and keep insertion order", () => {
  assert.deepEqual(parsePlans(null), []);
  assert.deepEqual(parsePlans("[]"), []);
  assert.deepEqual(parsePlans('["walk","photo","coffee"]'), [
    "walk",
    "photo",
    "coffee",
  ]);
  for (const input of [
    "{",
    "false",
    "null",
    "{}",
    '["__proto__"]',
    "[{}]",
    '[["walk"]]',
    "[1]",
    '["photo","photo"]',
    '["coffee","walk","photo","coffee"]',
  ]) {
    assert.throws(() => parsePlans(input));
  }
});

test("each local itinerary fits the time promised in all three languages", () => {
  const minutes = { photo: 15, coffee: 45, walk: 120 };
  for (const lang of ["ru", "vi", "en"]) {
    for (const id of planIds) {
      const plan = ideas[lang][id];
      assert.equal(
        plan.steps.reduce((total, [length]) => total + length, 0),
        minutes[id],
      );
      assert.ok(
        plan.invitation.trim().length > 0 && plan.invitation.length <= 500,
      );
    }
    assert.ok(phrases.every((phrase) => phrase[lang].trim()));
  }
});
