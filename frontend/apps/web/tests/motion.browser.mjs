import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { check, told } from "../art/anatomy.mjs";
import { SCENES, launch, sample } from "../art/watch.mjs";

let browser;
before(async () => {
  browser = await launch();
});
after(async () => browser?.close());

for (const scene of Object.keys(SCENES))
  test(`bodies in the ${scene} move as bodies can`, async () => {
    const samples = await sample(browser, scene);
    assert.ok(samples.rows.length > 1000);
    assert.ok(samples.names.arms.length > 3 && samples.names.legs.length > 1);
    assert.deepEqual(check(samples).map(told), []);
  });
