/* global Response */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRequests, requestCity } from "../features/city/request-city.ts";

test("city requests keep only valid city codes", () => {
  assert.deepEqual(parseRequests(null), []);
  assert.deepEqual(parseRequests('["da-nang"]'), ["da-nang"]);
  for (const raw of ["{}", "{", "[1]", '["guest@example.com"]'])
    assert.throws(() => parseRequests(raw));
});

test("only a confirmed answer counts as accepted", async (t) => {
  const answer = (status, body) =>
    t.mock.method(globalThis, "fetch", async () =>
      Response.json(body, { status }),
    );
  for (const [status, body, expected] of [
    [200, { status: "accepted" }, "accepted"],
    [200, {}, "failed"],
    [422, { code: "http_422" }, "invalid"],
    [429, { code: "rate_limited" }, "limited"],
    [404, { code: "city_not_found" }, "failed"],
  ]) {
    answer(status, body);
    assert.equal(await requestCity("ru", "da-nang", "a@example.com"), expected);
  }
  t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("offline");
  });
  assert.equal(await requestCity("ru", "da-nang", "a@example.com"), "failed");
});
