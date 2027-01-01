/* global window, document, navigator */
// The first seconds: the place comes with the page, people come later. Every
// scene is also opened in the three engines, because they draw differently.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { connect, createServer } from "node:net";
import { pick } from "./pick.mjs";
import { chromium, firefox, webkit } from "playwright";

const engines = { chromium, webkit, firefox };
const TIMES = {
  night: "02:00",
  predawn: "05:45",
  sunrise: "06:20",
  day: "10:00",
  late: "16:00",
  golden: "17:05",
  evening: "19:30",
};
const open = {};
const seen = new Map();
let origin, bridge;

before(async () => {
  // Only Chromium can be told where a host is, so all go through this door.
  bridge = createServer((guest) => {
    const site = connect(80, "nginx");
    guest.pipe(site).pipe(guest);
    for (const end of [guest, site])
      end.on("error", () => (guest.destroy(), site.destroy()));
  });
  await new Promise((ready) => bridge.listen(0, "127.0.0.1", ready));
  origin = `http://localhost:${bridge.address().port}/`;
  await Promise.all(
    Object.entries(engines).map(async ([name, engine]) => {
      open[name] = await engine.launch();
    }),
  );
});
after(async () => {
  await Promise.all(Object.values(open).map((browser) => browser.close()));
  bridge.close();
});

async function visit(t, engine = "chromium", options = {}) {
  const context = await open[engine].newContext({
    viewport: { width: 390, height: 844 },
    ...options,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/hydration|didn.t match/i.test(m.text())) errors.push(m.text());
  });
  t.after(async () => {
    await page.unrouteAll({ behavior: "ignoreErrors" });
    await context.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(15000);
  // The addresses are limited per minute: each real answer is asked for once.
  await page.route("**/locations/*", async (route) => {
    const key = route.request().url() + (route.request().postData() ?? "");
    if (!seen.has(key)) seen.set(key, (await route.fetch()).json());
    await route.fulfill({ json: await seen.get(key) });
  });
  return page;
}
const at = (page, time) =>
  page.clock.setFixedTime(new Date(`2026-12-20T${time}:00+07:00`));
async function choose(page, label = "Дананг · Вьетнам") {
  await page.goto(origin);
  await pick(page, page.locator(".picker .select-field"), label);
  await page.locator(".idea").first().waitFor();
}

test("a returning guest gets the place and the words with the page itself", async (t) => {
  const page = await visit(t);
  await choose(page);
  await page.route("**/api/**", (route) => route.abort());
  await page.route("**/*.js*", (route) => route.abort());
  await page.reload({ waitUntil: "commit" });
  // No code and no answers from the server: only what is in the page.
  await page.locator(".backdrop .scenery").waitFor();
  await page.locator(".geo-plan h1").waitFor();
  // Ideas and events come from the server later; their place is already taken.
  assert.ok((await page.locator(".ev-wait").boundingBox()).height > 150);
  assert.match(
    await page.locator(".backdrop .blur").getAttribute("style"),
    /data:image\/webp/,
  );
  assert.equal(
    await page
      .locator(".brand-intro > span")
      .evaluate((el) => window.getComputedStyle(el).display),
    "none",
  );
  await page.waitForFunction(
    () => document.querySelector(".backdrop .scenery").naturalWidth > 0,
  );
});

test("the city stays when the server does not answer", async (t) => {
  const page = await visit(t);
  await choose(page);
  await page.route("**/api/**", (route) => route.abort());
  await page.reload();
  await page.locator(".da-nang[data-ready]").waitFor();
  await page.locator(".location").getByText("Дананг").waitFor();
});

test("a city that is no longer offered is forgotten", async (t) => {
  const page = await visit(t);
  await choose(page);
  await page.route("**/locations/supported", async (route) => {
    const all = await seen.get(route.request().url());
    const countries = all.countries.map((country) => ({
      ...country,
      cities: country.cities.filter((city) => city.slug !== "da-nang"),
    }));
    await route.fulfill({ json: { ...all, countries } });
  });
  await page.reload();
  await page.locator(".picker .select-field").waitFor();
  assert.ok(
    !(await page.context().cookies()).some((c) => c.name === "vaxe-city"),
  );
});

const NHA_TRANG = { latitude: 12.24507, longitude: 109.19432, accuracy: 25 };
const DA_NANG = { latitude: 16.06778, longitude: 108.22083, accuracy: 25 };
const BEIJING = { latitude: 39.904, longitude: 116.407, accuracy: 25 };
const from = (geolocation) => ({ permissions: ["geolocation"], geolocation });
const cityIs = (page, name) =>
  page.locator(".location").getByText(name).waitFor();
const kept = async (page) =>
  (await page.context().cookies()).find((c) => c.name === "vaxe-city");

test("an allowed place opens its city, and only the city is kept", async (t) => {
  const page = await visit(t, "chromium", from(NHA_TRANG));
  await page.goto(origin);
  await cityIs(page, "Нячанг");
  await page.locator(".idea").first().waitFor();
  const value = decodeURIComponent((await kept(page)).value);
  assert.match(value, /nha-trang/);
  assert.doesNotMatch(value, /12\.24|109\.19|latitude/);
});

test("on opening nobody is asked for the place", async (t) => {
  const page = await visit(t);
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = () => (window.asked = true);
  });
  await page.goto(origin);
  await page.locator(".picker .select-field:not(:disabled)").waitFor();
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.asked), undefined);
});

test("a newcomer outside sees where vaxe is already open", async (t) => {
  const page = await visit(t, "chromium", from(BEIJING));
  await page.goto(origin);
  await page.getByRole("heading", { name: "Сюда мы ещё не доехали" }).waitFor();
  assert.equal(await kept(page), undefined);
  await page.getByRole("button", { name: "Дананг" }).click();
  await cityIs(page, "Дананг");
  // A city chosen by hand is not taken away by the real place.
  await page.context().setGeolocation(NHA_TRANG);
  await page.reload();
  await page.locator(".idea").first().waitFor();
  await page.waitForTimeout(1500);
  await cityIs(page, "Дананг");
});

test("a hurried guest outside still gets the cities", async (t) => {
  const page = await visit(t, "chromium", {
    ...from(BEIJING),
    permissions: [],
  });
  await page.addInitScript(() => {
    navigator.permissions.query = async () => ({ state: "prompt" });
  });
  await page.context().grantPermissions(["geolocation"]);
  let asked = 0;
  await page.route("**/locations/supported", async (route) => {
    // The first list never comes: the button is pressed before it.
    if (asked++) await route.fallback();
  });
  await page.goto(origin);
  await page.getByRole("button", { name: "Определить город" }).click();
  await page.getByRole("button", { name: "Дананг" }).waitFor();
  await page.getByRole("heading", { name: "Сюда мы ещё не доехали" }).waitFor();
});

test("a trip or a VPN keeps the last city, a supported place replaces it", async (t) => {
  const page = await visit(t, "chromium", from(NHA_TRANG));
  await page.goto(origin);
  await cityIs(page, "Нячанг");
  await page.locator(".idea").first().waitFor();
  await page.context().setGeolocation(BEIJING);
  const refused = page.waitForResponse(async (r) =>
    (await r.text().catch(() => "")).includes("outside_coverage"),
  );
  await page.reload();
  await refused;
  await cityIs(page, "Нячанг");
  // Asked directly, the page explains why the city is still the same.
  await page.locator(".location").click();
  await page.getByRole("button", { name: "Определить город" }).click();
  await page.getByText("Показываем последний город: Нячанг").waitFor();
  await page.context().setGeolocation(DA_NANG);
  await page.reload();
  await cityIs(page, "Дананг");
});

test("while the picture is on its way the guest sees its blur and no people", async (t) => {
  const page = await visit(t);
  await at(page, "17:05");
  let send;
  const later = new Promise((go) => (send = go));
  await page.route("**/da-nang-golden-whole.webp", async (route) => {
    await later;
    await route.continue();
  });
  await choose(page);
  const people = page.locator(".da-nang");
  await people.waitFor({ state: "attached" });
  const state = () =>
    page.evaluate(() => {
      const look = (name) =>
        window.getComputedStyle(document.querySelector(name)).opacity;
      return [look(".backdrop .blur"), look(".da-nang")];
    });
  const moving = () =>
    people.evaluate(
      (el) =>
        el
          .getAnimations({ subtree: true })
          .filter((a) => a.playState === "running").length,
    );
  // The colour of loading fades away first.
  await page.waitForTimeout(1000);
  assert.deepEqual(await state(), ["1", "0"]);
  assert.equal(await moving(), 0);
  assert.equal(await page.locator(".scene-pause").isVisible(), false);
  send();
  await page.locator(".da-nang[data-ready]").waitFor();
  await page.waitForTimeout(1000);
  assert.deepEqual(await state(), ["0", "1"]);
  assert.ok((await moving()) > 10);
  // The people stand exactly on the picture.
  const box = (name) => page.locator(name).boundingBox();
  assert.deepEqual(await box(".da-nang .stage"), await box(".backdrop .stage"));
});

test("the place stays without people when the code of the scene does not come", async (t) => {
  const page = await visit(t);
  await page.goto(origin);
  await page.locator(".picker .select-field:not(:disabled)").waitFor();
  let lost = 0;
  await page.route("**/*.js*", (route) => (lost++, route.abort()));
  await pick(page, page.locator(".picker .select-field"), "Дананг · Вьетнам");
  await page.locator(".backdrop[data-ready]").waitFor();
  await page.locator(".idea").first().waitFor();
  await page.waitForTimeout(1000);
  assert.ok(lost > 0);
  assert.equal(await page.locator(".da-nang").count(), 0);
  assert.equal(await page.locator(".scene-pause").isVisible(), false);
  assert.equal(await page.locator(".backdrop .scenery").isVisible(), true);
});

test("a guest who saves traffic gets the place without the scene", async (t) => {
  const page = await visit(t);
  await page.addInitScript(() =>
    Object.defineProperty(window.navigator, "connection", {
      value: { saveData: true },
    }),
  );
  await choose(page);
  await page.locator(".backdrop[data-ready]").waitFor();
  assert.equal(await page.locator(".da-nang").count(), 0);
});

for (const engine of Object.keys(engines))
  test(`all parts of the day in ${engine}`, async (t) => {
    const page = await visit(t, engine);
    await at(page, "10:00");
    await choose(page);
    for (const [phase, time] of Object.entries(TIMES)) {
      await at(page, time);
      await page.reload();
      const scene = page.locator(`.da-nang.${phase}[data-ready]`);
      await scene.waitFor();
      assert.ok(
        await scene.evaluate(
          (el) =>
            el
              .getAnimations({ subtree: true })
              .filter((a) => a.playState === "running").length > 10,
        ),
        `${phase} moves`,
      );
      if (["night", "predawn", "evening"].includes(phase))
        await moonShows(page, phase);
    }
  });

for (const engine of Object.keys(engines))
  test(`Nha Trang at all parts of the day in ${engine}`, async (t) => {
    const page = await visit(t, engine);
    await at(page, "10:00");
    await choose(page, "Нячанг · Вьетнам");
    for (const [phase, time] of Object.entries(TIMES)) {
      await at(page, time);
      await page.reload();
      await page
        .locator(`.geo-plan[data-light="${phase}"] .backdrop[data-ready]`)
        .waitFor();
      if (!["night", "sunrise", "day", "golden"].includes(phase)) continue;
      const scene = page.locator(`.nha-trang-${phase}[data-ready]`);
      await scene.waitFor();
      const moves = await scene.evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.playState === "running").length,
      );
      assert.ok(moves > 10);
    }
  });

/** The face is on the back of the moon and shows only when the guest touches it. */
async function moonShows(page, phase) {
  await page.locator(".brand-intro").waitFor({ state: "hidden" });
  const moon = page.locator(".moon");
  const only = async (side) => {
    const rule = `.moon svg:not(:${side}-child) { display: none }`;
    const tag = await page.addStyleTag({ content: rule });
    const look = await moon.screenshot();
    await tag.evaluate((el) => el.remove());
    return look;
  };
  const front = await only("first");
  const all = await moon.screenshot();
  const back = await only("last");
  assert.ok(all.equals(front), `${phase}: the moon has no face`);
  assert.ok(!front.equals(back), `${phase}: there is a moon`);
}
