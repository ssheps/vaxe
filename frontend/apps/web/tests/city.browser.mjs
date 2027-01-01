/* global window, document, localStorage, innerWidth */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pick } from "./pick.mjs";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const origin = "http://localhost:8080/";
const endpoint = "**/api/v2/*/cities/nha-trang/notes";
// A city starts empty, so the page with notes gets its own three.
const notes = require("./notes.json");
const serveNotes = (page) =>
  page.route(endpoint, (route) =>
    route.fulfill({ json: notes[route.request().url().split("/")[5]] }),
  );
let browser;
before(async () => {
  browser = await chromium.launch({
    args: ["--host-resolver-rules=MAP localhost:8080 nginx:80"],
  });
});
after(async () => browser?.close());

// Every visit asks for the city, and together the tests would hit the request
// limit, so each real answer is asked for once.
const seen = new Map();
async function located(route) {
  // Node does not use the browser's host mapping.
  const url = route.request().url().replace("localhost:8080", "nginx");
  const key = url + (route.request().postData() ?? "");
  if (!seen.has(key)) {
    // The server refuses a request that comes from another site.
    const headers = { ...route.request().headers(), origin: "http://nginx" };
    const response = await route.fetch({ url, headers });
    assert.equal(response.status(), 200, url);
    seen.set(key, await response.json());
  }
  return seen.get(key);
}

async function open(t, width = 390) {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  t.after(async () => {
    // A late request must not fail a test that is already over.
    await page.unrouteAll({ behavior: "ignoreErrors" });
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(8000);
  await page.route("**/locations/*", async (route) =>
    route.fulfill({ json: await located(route) }),
  );
  await serveNotes(page);
  // Real events have their own tests; here the city has none.
  await page.route("**/cities/*/events", (route) =>
    route.fulfill({ json: { events: [], yours: [] } }),
  );
  return page;
}

async function openNhaTrang(page) {
  await page.goto(origin);
  await pick(page, page.locator(".picker .select-field"), "Нячанг · Вьетнам");
  await page.locator(".picker").waitFor({ state: "hidden" });
}

async function scan(page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const issues = await page.evaluate(async () =>
    (await window.axe.run()).violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target),
    ]),
  );
  assert.deepEqual(issues, []);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
}

test("the opening star lands on the logo and respects reduced motion", async (t) => {
  const page = await open(t);
  const intro = page.locator(".brand-intro");
  await openNhaTrang(page);
  await page.locator(".story").first().waitFor();
  assert.equal(await intro.isVisible(), false);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload({ waitUntil: "commit" });
  await page.waitForFunction(() => {
    const flight = document
      .querySelector(".brand-intro svg")
      ?.getAnimations()[0];
    if (!flight) return false;
    flight.pause();
    flight.currentTime = 0;
    return true;
  });
  const star = intro.locator("svg");
  const start = await star.boundingBox();
  assert.ok(start);
  const { width, height } = page.viewportSize();
  assert.ok(Math.abs(start.x + start.width / 2 - width / 2) < 1);
  assert.ok(Math.abs(start.y + start.height / 2 - height / 2) < 1);
  await page.locator(".brand .asterisk").waitFor();
  await star.evaluate((el) => {
    const flight = el.getAnimations()[0];
    flight.currentTime = flight.effect.getComputedTiming().endTime;
  });
  const end = await star.boundingBox();
  const logo = await page.locator(".brand .asterisk").boundingBox();
  assert.ok(end && logo);
  for (const key of ["x", "y", "width", "height"]) {
    assert.ok(Math.abs(end[key] - logo[key]) < 1);
  }
  await star.evaluate((el) => el.getAnimations()[0].finish());
  await intro.waitFor({ state: "hidden" });
});

test("display type loads and English card titles fit at narrow widths", async (t) => {
  const page = await open(t, 320);
  await openNhaTrang(page);
  await pick(page, page.locator(".language .select-field"), "en");
  const titles = page.locator('.story-title[lang="en"]');
  await titles.first().waitFor();
  const family = (el) => window.getComputedStyle(el).fontFamily;
  const display = await page.locator("h1").evaluate(family);
  assert.equal(await titles.first().evaluate(family), display);
  assert.match(await page.locator(".intro p").evaluate(family), /^"Manrope/);
  const loaded = await page.evaluate(async (font) => {
    const faces = await document.fonts.load(
      "800 24px " + font,
      "Vaxe Нячанг ắng",
    );
    return faces.map((face) => face.family);
  }, display);
  assert.ok(loaded.some((name) => /vaxe/i.test(name)));
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const clipped = await titles.evaluateAll((nodes) =>
      nodes
        .filter((el) => {
          const line = parseFloat(window.getComputedStyle(el).lineHeight);
          return el.scrollHeight - el.clientHeight > line / 2;
        })
        .map((el) => el.textContent),
    );
    assert.deepEqual(clipped, []);
  }
});

test("broken storage cannot prevent reading the real feed", async (t) => {
  const page = await open(t);
  await page.addInitScript(() => localStorage.setItem("vaxe.city.1.v1", "{}"));
  await openNhaTrang(page);
  await page.locator(".story").first().waitFor();
  await page.getByRole("status").filter({ hasText: "повреждены" }).waitFor();
});
test("malformed payload shows an error, retry loads real notes", async (t) => {
  const page = await open(t);
  await page.route(endpoint, (r) =>
    r.fulfill({
      json: {
        items: [
          {
            id: "a",
            locale: "ru",
            title: "A",
            idea: "B",
            paragraphs: ["C"],
            tags: [],
            illustration: "coffee",
          },
        ],
      },
    }),
  );
  await openNhaTrang(page);
  await page.getByRole("main").getByRole("alert").waitFor();
  await page.unrouteAll();
  await serveNotes(page);
  await page.getByText("Попробовать снова").click();
  await page.locator(".story").first().waitFor();
  assert.equal(await page.locator(".story").count(), 3);
});
test("empty feed is distinct from an HTTP error", async (t) => {
  const page = await open(t);
  await page.route(endpoint, (r) => r.fulfill({ status: 503 }));
  await openNhaTrang(page);
  await page.getByRole("main").getByRole("alert").waitFor();
  await page.route(endpoint, (r) => r.fulfill({ json: { items: [] } }));
  await page.getByText("Попробовать снова").click();
  await page.getByRole("button", { name: "Позвать меня" }).waitFor();
  assert.equal(await page.getByRole("main").getByRole("alert").count(), 0);
});
for (const width of [320, 768, 1440]) {
  test("real city journey " + width, async (t) => {
    const page = await open(t, width);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await openNhaTrang(page);
    await page.locator(".story").first().waitFor();
    assert.equal(await page.locator(".story").count(), 3);
    await scan(page);
    await click("Кофе");
    await click("Сохранить заметку");
    await page.reload();
    await click("Сохранённые");
    await page.locator(".story").waitFor();
    await click("Сбросить");
    await page.getByRole("searchbox").fill("байк");
    const story = page.locator(".story");
    await story.press("Enter");
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "detached" });
    assert.ok(await story.evaluate((el) => document.activeElement === el));
    await story.click();
    await click("Собрать компанию");
    await page.locator("form input").waitFor();
    await scan(page);
    await click("Войти в демо и создать сбор");
    await page.reload();
    await page.locator(".plans").waitFor();
    await click("Профиль");
    await click("Выйти и сбросить демо");
    await page.locator(".welcome").waitFor();
    await page.locator(".location").click();
    await click("10 км");
    await click("Создать первый сбор");
    assert.equal(await page.locator("form input").inputValue(), "");
  });
}

test("blocked storage keeps changes for the tab session", async (t) => {
  const page = await open(t);
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    }),
  );
  await openNhaTrang(page);
  await page.getByText(/Хранилище браузера недоступно/).waitFor();
  await page.getByRole("button", { name: "Сохранить заметку" }).first().click();
  await page.getByRole("button", { name: "Сохранённые" }).click();
  assert.equal(await page.locator(".story").count(), 1);
});

test("unfamiliar art, long content and repeated paragraphs", async (t) => {
  const page = await open(t, 320);
  const title = "А".repeat(200);
  await page.route(endpoint, (r) =>
    r.fulfill({
      json: {
        items: [
          {
            id: "long",
            locale: "ru",
            title,
            idea: "Кофе",
            tags: ["Новый"],
            paragraphs: [title, title],
            illustration: "unknown",
          },
        ],
      },
    }),
  );
  await openNhaTrang(page);
  await page.locator(".neutral .story").click();
  await page.getByRole("dialog").waitFor();
  assert.equal(await page.locator("dialog p").count(), 2);
  assert.ok(
    await page
      .locator("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await page.getByText("Собрать компанию").click();
  const interest = page.getByRole("combobox", { name: "Интерес" });
  assert.equal(await interest.textContent(), "Новый");
  // The list is open over the dialog, and Escape closes only the list.
  await interest.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Кофе" }).waitFor();
  await scan(page);
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("listbox").count(), 0);
  assert.equal(await page.getByRole("dialog").count(), 1);
  // A letter goes to the option, as in a native list.
  await interest.dispatchEvent("keydown", { key: "к" });
  await page.keyboard.press("Enter");
  assert.equal(await interest.textContent(), "Кофе");
  assert.equal(
    await interest.evaluate((el) => el === document.activeElement),
    true,
  );
});

for (const width of [320, 1440]) {
  test(
    "language persists without losing saved notes or plans " + width,
    async (t) => {
      const page = await open(t, width);
      await openNhaTrang(page);
      const language = page.locator(".language .select-field");
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).click();
      await page.locator(".story").first().waitFor();
      await click("Кофе");
      await click("Сохранить заметку");
      await pick(page, language, "en");
      await page.getByText("Coffee, ice and lots of condensed milk").waitFor();
      assert.equal(await page.locator(".story").count(), 1);
      assert.equal(await page.locator("html").getAttribute("lang"), "en");
      await page.waitForFunction(() => document.title === "Nha Trang · vaxe");
      await click("Saved");
      await page.locator(".story").click();
      await page.getByText(/Try a sip/).waitFor();
      await click("Start a group meetup");
      assert.equal(
        await page.locator("form input").inputValue(),
        "Meet over Vietnamese iced coffee",
      );
      await page.locator("form input").fill("Alex + Sam");
      await click("Sign in to demo and create meetup");
      await pick(page, language, "vi");
      await page.getByText("Cà phê, đá và thật nhiều sữa đặc").waitFor();
      await page.getByText("Chiều nay · Cà phê · Dùng thử").waitFor();
      await scan(page);
      const response = await page.reload();
      assert.match(await response.text(), /<html lang="vi"/);
      await page.getByText("Alex + Sam").waitFor();
      assert.match(await language.textContent(), /^VI/);
      await click("Đã lưu");
      await page.locator(".story").waitFor();
      await pick(page, language, "ru");
      await page.getByText("Кофе, лёд и много сгущёнки").waitFor();
      assert.equal(await page.locator(".story").count(), 1);
      await click("Сбросить");
      await page.getByText("Сегодня днём · Кофе · Демо").waitFor();
    },
  );
}
test("unknown cookie defaults to Russian and retry uses selected language", async (t) => {
  const page = await open(t);
  await page
    .context()
    .addCookies([{ name: "vaxe-locale", value: "unsupported", url: origin }]);
  await openNhaTrang(page);
  await page.getByText("Сейчас в городе тихо").waitFor();
  await page.route("**/api/v2/en/**", (r) => r.fulfill({ status: 503 }));
  await pick(page, page.locator(".language .select-field"), "en");
  await page.getByText("Couldn’t load the notes.").waitFor();
  await page.unrouteAll();
  await serveNotes(page);
  await page.getByText("Try again").click();
  await page.getByText("A day without the scooter").waitFor();
  await scan(page);
});

test("Nha Trang starts empty: its own light, its own beach, no old card", async (t) => {
  for (const [width, time, phase, scenes] of [
    [390, "02:00", "night", 1],
    [390, "10:00", "day", 1],
    [1440, "19:30", "evening", 0],
  ]) {
    const page = await open(t, width);
    await page.unroute(endpoint);
    await page.clock.setFixedTime(new Date(`2026-12-20T${time}:00+07:00`));
    await openNhaTrang(page);
    const card = page.locator(`.geo-plan[data-light="${phase}"]`);
    await card.locator(".backdrop[data-ready]").waitFor();
    const picture = await card
      .locator(".scenery")
      .evaluate((image) => image.currentSrc);
    const whole = width < 761 ? "-whole" : "";
    assert.ok(picture.endsWith(`/nha-trang-${phase}${whole}.webp`), picture);
    await page.locator(".idea").first().waitFor();
    assert.equal(await page.locator(".story, .reward").count(), 0);
    if (scenes) await card.locator(".promenade[data-ready]").waitFor();
    // Without a scene nothing moves, so there is nothing to stop.
    assert.equal(await page.locator(".promenade").count(), scenes);
    if (!scenes)
      assert.equal(await page.locator(".scene-pause").isVisible(), false);
    assert.equal(await page.title(), "Нячанг · vaxe");
    await scan(page);
  }
  const page = await open(t);
  assert.equal((await page.goto(origin + "day-zero")).status(), 404);
});

test("city directory, empty city and browser coordinates", async (t) => {
  const page = await open(t, 390);
  await page.goto(origin);
  await page.locator(".picker .select-field:not(:disabled)").waitFor();
  await scan(page);
  await pick(page, page.locator(".picker .select-field"), "Дананг · Вьетнам");
  await page.locator(".geo-plan[data-light] h1").waitFor();
  assert.equal(await page.locator(".idea").count(), 6);
  await page.locator(".location").click();
  await page.context().grantPermissions(["geolocation"], { origin });
  await page
    .context()
    .setGeolocation({ latitude: 12.24507, longitude: 109.19432, accuracy: 25 });
  await page.getByRole("button", { name: "Определить город" }).click();
  await page.locator(".story").first().waitFor();
  assert.equal(await page.locator(".story").count(), 3);
});

test("a quiet city takes an address instead of promising company", async (t) => {
  const page = await open(t, 390);
  // Hold the first answer: the unknown city must not flash the empty-feed promises.
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route("**/cities/da-nang/notes", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(origin);
  await pick(page, page.locator(".picker .select-field"), "Дананг · Вьетнам");
  await page.getByRole("status").filter({ hasText: "Загружаем" }).waitFor();
  assert.equal(await page.getByText("Основатель района").count(), 0);
  release();

  const email = page.getByRole("textbox", { name: "Почта" });
  const send = page.getByRole("button", { name: "Позвать меня" });
  await email.waitFor();
  await page.unrouteAll();
  for (const width of [320, 768, 1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await scan(page);
  }

  await email.fill("nope");
  await email.press("Enter");
  await page.getByRole("alert").filter({ hasText: "Проверь адрес" }).waitFor();
  assert.equal(await email.getAttribute("aria-invalid"), "true");

  const address = "guest-" + Date.now() + "@example.com";
  await email.fill(address);
  for (const [status, text] of [
    [503, "Не удалось сохранить"],
    [429, "Слишком много"],
  ]) {
    await page.route("**/requests", (r) => r.fulfill({ status }));
    await send.click();
    await page.getByRole("alert").filter({ hasText: text }).waitFor();
    assert.equal(await email.inputValue(), address);
    await page.unrouteAll();
  }

  await send.click();
  await page.getByRole("heading", { name: "Договорились!" }).waitFor();
  await scan(page);
  await page.reload();
  await page.getByRole("heading", { name: "Договорились!" }).waitFor();
  assert.equal(await email.count(), 0);
  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  assert.equal(stored.includes("@"), false);

  // A failed reload in another language keeps the plan on screen.
  await page.route("**/cities/da-nang/notes", (r) =>
    r.fulfill({ status: 503 }),
  );
  await pick(page, page.locator(".language .select-field"), "en");
  await page.getByRole("heading", { name: "Deal!" }).waitFor();
  assert.equal(await page.getByText("District founder").count(), 0);
});

test("the first card follows the daylight of the city", async (t) => {
  const page = await open(t, 390);
  const sun = {
    date: "2026-12-20",
    status: "normal",
    sunrise: "2026-12-20T06:09:18+07:00",
    sunset: "2026-12-20T17:19:45+07:00",
    dawn: "2026-12-20T05:45:30+07:00",
    dusk: "2026-12-20T17:43:30+07:00",
  };
  let answer = sun;
  await page.route("**/locations/*", async (route) => {
    const body = await located(route);
    await route.fulfill({
      json: body.city ? { ...body, city: { ...body.city, sun: answer } } : body,
    });
  });
  const at = (time) =>
    page.clock.setFixedTime(new Date("2026-12-20T" + time + ":00+07:00"));
  const heading = (name) => page.getByRole("heading", { name, level: 1 });
  const strip = page.locator(".daylight");
  await at("16:00");
  await page.goto(origin);
  await pick(page, page.locator(".picker .select-field"), "Дананг · Вьетнам");

  await heading("Ещё светло").waitFor();
  await strip.getByText("Света осталось 1 ч 19 мин").waitFor();

  const opacity = (el) => window.getComputedStyle(el).opacity;
  const smile = strip.locator(".happy").first();
  assert.equal(await smile.evaluate(opacity), "0");
  await strip.hover();
  assert.equal(await smile.evaluate(opacity), "1");

  for (const [time, title, line, first] of [
    ["03:00", "Ночной город", "Рассвет в 06:09", "Встретить рассвет"],
    ["05:50", "Город просыпается", "До восхода 19 мин", "Встретить рассвет"],
    ["06:20", "Доброе утро", "Золотой свет ещё 20 мин", "Завтрак и кофе"],
    ["11:00", "День в городе", "Светло до 17:19", "Завтрак и кофе"],
    ["17:00", "Золотой час", "Золотой свет ещё 19 мин", "Посидеть вечером"],
    ["17:30", "Вечерний город", "Сумерки до 17:43", "Посидеть вечером"],
    ["19:30", "Вечерний город", "Рассвет в 06:09", "Посидеть вечером"],
  ]) {
    await at(time);
    await page.reload();
    await heading(title).waitFor();
    await strip.getByText(line).waitFor();
    await page.locator(".idea").first().getByText(first).waitFor();
    await page.locator(".brand-intro").waitFor({ state: "hidden" });
    await scan(page);
  }
  const face = strip.locator(".face");
  const turned = (el) => window.getComputedStyle(el).transform !== "none";
  await page.mouse.move(0, 0);
  assert.equal(await face.evaluate(turned), false);
  await strip.hover();
  assert.equal(await face.evaluate(turned), true);

  await at("16:00");
  await page.reload();
  await heading("Ещё светло").waitFor();
  for (const locale of ["vi", "en", "ru"]) {
    await pick(page, page.locator(".language .select-field"), locale);
    await page.locator('html[lang="' + locale + '"]').waitFor();
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await scan(page);
    }
  }

  answer = { ...sun, status: "polar_night", sunrise: null, sunset: null };
  await page.reload();
  await strip.getByText("Сегодня солнце не восходит").waitFor();
  answer = null;
  await page.reload();
  await heading("День в городе").waitFor();
  await strip.getByText("В городе 16:00").waitFor();
  assert.equal(await strip.locator(".sky").count(), 0);
});

/** The server knows the sun of today, these scenes need the sun of their own day. */
async function sunOf(page, sun) {
  await page.route("**/locations/*", async (route) => {
    const body = await located(route);
    await route.fulfill({
      json: body.city ? { ...body, city: { ...body.city, sun } } : body,
    });
  });
}

async function openDaNang(page) {
  await page.goto(origin);
  await pick(page, page.locator(".picker .select-field"), "Дананг · Вьетнам");
  await page.locator(".idea").first().waitFor();
  await page.locator(".brand-intro").waitFor({ state: "hidden" });
}

test("a first note needs an email and no contact", async (t) => {
  const page = await open(t, 390);
  await openDaNang(page);
  const block = page.locator(".first-note");
  const button = (name) => block.getByRole("button", { name });
  await button("Написать").click();
  await block.getByText("Напиши хотя бы пару слов.").waitFor();
  const field = block.getByRole("textbox");
  await field.fill("Рынок под крышей");
  await button("Другой вопрос").click();
  assert.equal(await field.inputValue(), "Рынок под крышей");
  await button("Написать").click();
  await block.getByText("Оставь почту, чтобы сохранить заметку").waitFor();
  await scan(page);
  await button("Назад").click();
  assert.equal(await field.inputValue(), "Рынок под крышей");
  await button("Написать").click();
  await block.getByLabel("Почта").fill("guest@example.com");
  await button("Сохранить заметку").click();
  await block.getByText("Рынок под крышей").waitFor();
  await scan(page);
});

test("the ideas move slowly until the guest touches them", async (t) => {
  const page = await open(t, 390);
  const list = page.locator(".ideas ul");
  const left = () => list.evaluate((el) => el.scrollLeft);
  await page.clock.install();
  await openDaNang(page);
  await page.clock.runFor(20000);
  assert.equal(await left(), 0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await page.locator(".idea").first().waitFor();
  await page.clock.runFor(6500);
  await page.waitForFunction(
    () => document.querySelector(".ideas ul").scrollLeft > 100,
  );
  await page.locator(".ideas").dispatchEvent("pointerdown");
  await page.locator(".ideas[data-still]").waitFor();
  await page.waitForFunction(
    () => {
      const now = document.querySelector(".ideas ul").scrollLeft;
      const same = window.seen === now;
      window.seen = now;
      return same;
    },
    undefined,
    { polling: 300 },
  );
  const rest = await left();
  await page.clock.runFor(20000);
  assert.equal(await left(), rest);
});

test("the walk by the sea changes with the light and can be stopped", async (t) => {
  const page = await open(t, 1440);
  const at = (time) =>
    page.clock.setFixedTime(new Date("2026-12-20T" + time + ":00+07:00"));
  const scene = page.locator(".promenade");
  const moving = () =>
    scene.evaluate(
      (el) =>
        el
          .getAnimations({ subtree: true })
          // The card itself fades in once, the rest never ends.
          .filter((a) => a.playState === "running" && a.effect.target !== el)
          .length,
    );
  await at("19:30");
  await openDaNang(page);
  assert.equal(await moving(), 0);
  assert.equal(await page.locator(".scene-pause").isVisible(), false);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const [time, passer] of [
    ["02:00", ".sweeper .broom"],
    ["05:45", ".near .silk"],
    ["06:20", ".neighbour .hat"],
    ["10:00", ".sitting .cup"],
    ["16:00", ".far .thigh"],
    ["17:05", ".lead .thigh"],
    ["19:30", ".pair .tell"],
  ]) {
    await at(time);
    await page.reload();
    await scene.locator(passer).first().waitFor();
  }
  // In the evening three friends walk into the dark and a cat runs by.
  await page.locator(".da-nang[data-ready]").waitFor();
  assert.equal(await scene.locator(".friend").count(), 3);
  assert.equal(await scene.locator(".cat").count(), 1);
  // At the end of the walk there is no light to tell the friends from the dark.
  const coats = async (time) => {
    await scene.evaluate((el, ms) => {
      for (const a of el.getAnimations({ subtree: true })) a.currentTime = ms;
    }, time);
    await page.waitForTimeout(600);
    return scene
      .locator(".friend .coat")
      .evaluateAll(
        (all) =>
          new Set(all.map((coat) => window.getComputedStyle(coat).fill)).size,
      );
  };
  assert.equal(await coats(3000), 3);
  assert.equal(await coats(66000), 1);
  await page.locator(".idea").first().waitFor();
  assert.ok((await moving()) > 10);

  const stop = page.getByRole("button", { name: "Остановить движение" });
  await stop.click();
  const play = page.getByRole("button", { name: "Включить движение" });
  await play.waitFor();
  assert.equal(await moving(), 0);
  await page.reload();
  await play.waitFor();
  assert.equal(await moving(), 0);
  await play.click();
  await stop.waitFor();
  assert.ok((await moving()) > 10);

  // The scene waits while the guest fills in the form.
  await page.locator(".idea").first().click();
  await page.locator(".ev-dialog").waitFor();
  assert.equal(await moving(), 0);
});

for (const [name, time] of [
  ["night", "02:00"],
  ["predawn", "05:45"],
  ["sunrise", "06:20"],
  ["day", "10:00"],
  ["late", "16:00"],
  ["golden", "17:05"],
  ["evening", "19:30"],
]) {
  test(`the ${name} stays calm when its picture does not load`, async (t) => {
    const page = await open(t, 1440);
    await page.route(`**/da-nang-${name}*.webp`, (route) => route.abort());
    await page.clock.setFixedTime(new Date(`2026-12-20T${time}:00+07:00`));
    await openDaNang(page);
    await page.locator(".panorama:not(.promenade, .place)").waitFor();
    assert.equal(await page.locator(".da-nang, .friend").count(), 0);
    assert.equal(await page.locator(".scene-pause").isVisible(), false);
    await page.locator(".idea").first().waitFor();
  });
}

for (const [width, height] of [
  [320, 568],
  [390, 664],
  [430, 740],
  [740, 420],
]) {
  test(`on a phone the scene fills the first screen, clock in its sky, ${width}x${height}`, async (t) => {
    const page = await open(t, width);
    await page.setViewportSize({ width, height });
    const pictures = [];
    page.on("request", (request) => {
      const name = request.url().match(/da-nang-[a-z-]+\.webp/)?.[0];
      if (name) pictures.push(name);
    });
    // The longest line about the light, in each language.
    await page.clock.setFixedTime(new Date("2026-12-20T16:00:00+07:00"));
    await openDaNang(page);
    for (const language of ["ru", "en", "vi"]) {
      await pick(page, page.locator(".language .select-field"), language);
      await page.locator(`html[lang="${language}"]`).waitFor();
      await page.locator(".da-nang[data-ready]").waitFor();
      const at = await page.evaluate(() => {
        const box = (name) =>
          document.querySelector(name).getBoundingClientRect().toJSON();
        return {
          card: box(".geo-plan"),
          scene: box(".panorama"),
          person: box(".da-nang .company"),
          clock: box(".daylight > div"),
          title: box(".geo-plan h1"),
          idea: box(".idea"),
          wide: document.documentElement.scrollWidth,
        };
      });
      assert.ok(at.wide <= width, language);
      assert.ok(Math.abs(at.scene.width - at.card.width) < 2);
      assert.ok(Math.abs(at.scene.top - at.card.top) < 2);
      // The painted water starts at 385 of 880: nothing is empty on the left.
      const stage = await page.locator(".da-nang .stage").boundingBox();
      assert.ok(stage.x + (stage.width * 385) / 880 <= at.card.left + 1);
      assert.ok(at.person.height > 60, `a person is ${at.person.height}px`);
      // The clock stays in the sky, left of the palm and above the bridge.
      assert.ok(at.clock.top > at.scene.top);
      assert.ok(at.clock.bottom < at.scene.top + at.scene.height * 0.45);
      assert.ok(at.clock.right < at.scene.left + at.scene.width * 0.62);
      assert.ok(at.title.top > at.scene.bottom - 24);
      if (height > 500) assert.ok(at.idea.top + 40 < height, "cards peek in");
    }
    // Only the phone's own picture is loaded, not both.
    assert.deepEqual([...new Set(pictures)].sort(), [
      "da-nang-late-front.webp",
      "da-nang-late-whole.webp",
    ]);
  });
}

test("the closer the sunset, the more people dance and the longer the dragon shines", async (t) => {
  const page = await open(t, 1440);
  await sunOf(page, {
    date: "2026-12-20",
    status: "normal",
    dawn: "2026-12-20T05:45:30+07:00",
    sunrise: "2026-12-20T06:09:18+07:00",
    sunset: "2026-12-20T17:19:45+07:00",
    dusk: "2026-12-20T17:43:30+07:00",
  });
  await page.clock.setFixedTime(new Date("2026-12-20T16:52:00+07:00"));
  await openDaNang(page);
  const seen = async () => {
    await page.locator(".golden[data-ready]").waitFor();
    return {
      people: await page.locator(".golden .company").count(),
      share: await page
        .locator(".alight")
        .evaluate((el) => +el.style.getPropertyValue("--share")),
    };
  };
  const found = [await seen()];
  for (const time of ["17:04", "17:15"]) {
    await page.clock.setFixedTime(new Date(`2026-12-20T${time}:00+07:00`));
    await page.reload();
    found.push(await seen());
  }
  assert.deepEqual(
    found.map(({ people }) => people),
    [2, 3, 5],
  );
  assert.ok(found[0].share < 0.3 && found[2].share > 0.8);
  assert.ok(found[0].share < found[1].share);
});

test("at sunrise in Nha Trang the still picture tells the story", async (t) => {
  const page = await open(t, 390);
  await page.unroute(endpoint);
  await page.clock.setFixedTime(new Date("2026-12-23T06:15:00+07:00"));
  await openNhaTrang(page);
  const scene = page.locator(".nha-trang-sunrise[data-ready]");
  await scene.waitFor();
  assert.equal(await scene.locator(".company").count(), 4);
  // He stands in the sea and does not dare, both sandals wait on the sand.
  const shown = await scene.evaluate((el) => {
    const seen = (name) =>
      window.getComputedStyle(el.querySelector(name)).opacity === "1";
    return {
      sandals: [".sandals .slipper.a", ".sandals .slipper.b"].filter(seen),
      others: [".hero .slipper.a", ".loot", ".dropped", ".drops"].filter(seen),
      heads: [".ahead", ".seaward", ".landward"].filter(seen),
    };
  });
  assert.deepEqual(shown, {
    sandals: [".sandals .slipper.a", ".sandals .slipper.b"],
    others: [],
    heads: [".seaward"],
  });
  const box = (name) => scene.locator(name).first().boundingBox();
  // No crab yet: it is behind the bush.
  const [crab, bush] = [await box(".crab"), await box(".bush")];
  assert.ok(crab.x > bush.x);
});

test("by day in Nha Trang the still picture shows a whole mermaid", async (t) => {
  const page = await open(t, 390);
  await page.unroute(endpoint);
  await page.clock.setFixedTime(new Date("2026-12-23T10:00:00+07:00"));
  await openNhaTrang(page);
  const scene = page.locator(".nha-trang-day[data-ready]");
  await scene.waitFor();
  assert.equal(await scene.locator(".company").count(), 3);
  assert.equal(
    await scene.evaluate((el) =>
      [".hero .walks", ".hero .works"]
        .map((one) => window.getComputedStyle(el.querySelector(one)).opacity)
        .join(),
    ),
    "0,1",
  );
  const box = (name) => scene.locator(name).first().boundingBox();
  const [fin, hero, crab, buried] = [
    await box(".grows"),
    await box(".hero .works"),
    await box(".crab"),
    await box(".buried .people"),
  ];
  assert.ok(fin.height > 12 && fin.x + fin.width < hero.x + 12);
  // The crab is on the belly, and the whole mermaid is in the picture.
  assert.ok(crab.y + crab.height < buried.y + buried.height - 4);
  assert.ok(buried.x > 40 && hero.x + hero.width < 380);
});

test("at night in Nha Trang the still picture shows the training", async (t) => {
  const page = await open(t, 390);
  await page.unroute(endpoint);
  await page.clock.setFixedTime(new Date("2026-12-23T02:00:00+07:00"));
  await openNhaTrang(page);
  const scene = page.locator(".nha-trang-night[data-ready]");
  await scene.waitFor();
  assert.equal(await scene.locator(".athlete").count(), 9);
  assert.equal(await scene.locator(".friend").count(), 0);
  // Every crab throws a shadow of its own shape.
  assert.equal(await scene.locator(".athlete > svg > .shade").count(), 9);
  const boxes = await scene.locator(".athlete").evaluateAll((all) =>
    all.map((one) => {
      const { x, y, right, bottom } = one.getBoundingClientRect();
      const seen = (name, how) => {
        const el = one.querySelector(name);
        return el && window.getComputedStyle(el)[how];
      };
      return {
        x,
        y,
        right,
        bottom,
        faces: seen(".faces", "opacity"),
        runs: seen(".runs", "visibility"),
      };
    }),
  );
  const card = await page.locator(".geo-plan").boundingBox();
  for (const { x, right, faces, runs } of boxes) {
    assert.ok(x > card.x && right < card.x + card.width + 4, `${x} ${right}`);
    assert.equal(runs, "hidden");
    assert.ok(faces === null || faces === "0");
  }
  // The coach is the first one and the biggest but for those in front.
  assert.ok(boxes[0].right - boxes[0].x > 45);
});

test("an upright tablet has the scene on top, a lying one beside the text", async (t) => {
  const page = await open(t, 820);
  await page.unroute(endpoint);
  await page.clock.setFixedTime(new Date("2026-12-23T06:15:00+07:00"));
  for (const [width, height, top] of [
    [768, 1024, true],
    [1000, 1180, true],
    [900, 700, false],
    [1024, 1366, false],
  ]) {
    await page.setViewportSize({ width, height });
    if (page.url() === "about:blank") await openNhaTrang(page);
    else await page.reload();
    await page.locator(".promenade[data-ready]").waitFor();
    const name = `${width}x${height}`;
    const picture = await page
      .locator(".scenery")
      .evaluate((image) => image.currentSrc);
    assert.equal(picture.endsWith("-whole.webp"), top, name);
    const box = (one) => page.locator(one).first().boundingBox();
    const [title, card, hero] = [
      await box(".geo-plan h1"),
      await box(".geo-plan"),
      await box(".nha-trang-sunrise .hero .coat"),
    ];
    assert.equal(title.y > hero.y + hero.height, top, name);
    if (top) {
      // The title and the first ideas are seen without scrolling.
      const idea = await box(".idea");
      assert.ok(idea.y + idea.height < height, name);
      assert.ok(hero.x > card.x + 60, name);
    }
    await scan(page);
  }
  // The form opens over the scene.
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.locator(".idea").first().click();
  await page.locator(".ev-new").waitFor();
  await scan(page);
});

test("the closer the sunset in Nha Trang, the more builders and the higher the tower", async (t) => {
  const page = await open(t, 1440);
  // With notes it is not an empty city.
  await page.unroute(endpoint);
  await sunOf(page, {
    date: "2026-12-23",
    status: "normal",
    dawn: "2026-12-23T05:36:58+07:00",
    sunrise: "2026-12-23T05:59:54+07:00",
    sunset: "2026-12-23T17:24:23+07:00",
    dusk: "2026-12-23T17:47:19+07:00",
  });
  const found = [];
  for (const time of ["17:01", "17:11", "17:21"]) {
    await page.clock.setFixedTime(new Date(`2026-12-23T${time}:00+07:00`));
    if (found.length) await page.reload();
    else await openNhaTrang(page);
    await page.locator(".nha-trang-golden[data-ready]").waitFor();
    found.push({
      people: await page.locator(".nha-trang-golden .company").count(),
      top: await page
        .locator(".tower:has(.crab)")
        .evaluate((el) => +el.style.getPropertyValue("--top")),
    });
  }
  assert.deepEqual(
    found.map(({ people }) => people),
    [2, 3, 5],
  );
  assert.ok(found[0].top < found[1].top && found[1].top < found[2].top);
});

// The empty promenade moves its things on a phone; it must not move a head.
for (const [city, scene, time] of [
  ["Нячанг · Вьетнам", ".nha-trang-golden", "17:11"],
  ["Дананг · Вьетнам", ".golden", "16:57"],
  ["Дананг · Вьетнам", ".day", "10:00"],
])
  test(`on a phone heads stay on the bodies, ${scene}`, async (t) => {
    const page = await open(t, 390);
    await page.unroute(endpoint);
    await page.clock.setFixedTime(new Date(`2026-12-23T${time}:00+07:00`));
    await page.goto(origin);
    await pick(page, page.locator(".picker .select-field"), city);
    await page.locator(`${scene}[data-ready]`).waitFor();
    const off = await page.locator(`${scene} .aside`).evaluateAll((heads) =>
      heads.map((head) => {
        const middle = (el) => {
          const { x, width } = el.getBoundingClientRect();
          return x + width / 2;
        };
        const coat = head.closest(".friend").querySelector(".coat");
        return Math.abs(middle(head) - middle(coat));
      }),
    );
    assert.ok(off.length > 0);
    for (const far of off) assert.ok(far < 16, `${far}px`);
  });

test("a place without a checked coast keeps the sketchbook", async (t) => {
  const page = await open(t, 390);
  await page.route("**/locations/resolve", async (route) => {
    const body = await located(route);
    const { city } = body;
    const cover = { ...city.cover, template: "A00" };
    await route.fulfill({ json: { ...body, city: { ...city, cover } } });
  });
  await openDaNang(page);
  assert.equal(await page.locator(".promenade, .scene-pause").count(), 0);
  assert.match(
    await page
      .locator(".panorama")
      .evaluate((el) => window.getComputedStyle(el).backgroundImage),
    /sketchbook/,
  );
});

test("the debug panel puts the guest into any city", async (t) => {
  const page = await open(t, 390);
  await page.goto(origin);
  await page.locator(".picker .select-field:not(:disabled)").waitFor();
  const toggle = page.getByRole("button", { name: /^Панель отладки/ });
  if (!(await toggle.count())) return t.skip("VAXE_DEBUG is off");
  await toggle.click();
  const place = page.getByRole("combobox", { name: "Город или страна" });
  const go = async (words) => {
    await place.click();
    await page.keyboard.type(words);
    await page.keyboard.press("Enter");
  };
  const here = page.locator(".location");
  const far = page.getByRole("heading", { name: "Сюда мы ещё не доехали" });
  await place.click();
  await scan(page);
  await page.keyboard.type("нячанг");
  assert.equal(await page.getByRole("option").count(), 1);
  await page.keyboard.press("Enter");
  await here.getByText("Нячанг").waitFor();
  await place.click();
  await page.keyboard.type("абракадабра");
  await page.getByText("Такого места в списке нет").waitFor();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  assert.equal(await place.inputValue(), "Нячанг · Вьетнам");
  // A country shows its cities.
  await place.click();
  await page.keyboard.type("китай");
  await page.getByRole("option", { name: "Шанхай" }).waitFor();
  await page.getByRole("option", { name: "Пекин" }).click();
  await far.waitFor();
  await scan(page);
  // The same trip of somebody who has been in a supported city.
  await go("Дананг");
  await here.getByText("Дананг").waitFor();
  await page.getByLabel("Уже был в нашем городе").check();
  await go("Пекин");
  await page.getByText("Показываем последний город: Дананг").waitFor();
  assert.equal(await far.count(), 0);
  await scan(page);
  // The browser remembers nothing of this game.
  const cookies = await page.context().cookies();
  assert.ok(!cookies.some((c) => c.name === "vaxe-city"));
  await page.getByRole("button", { name: "Вернуть настоящее место" }).click();
  await page.getByRole("button", { name: "Определить город" }).waitFor();
});

test("the debug panel remembers the place only when asked", async (t) => {
  const page = await open(t, 390);
  await page.goto(origin);
  await page.locator(".picker .select-field:not(:disabled)").waitFor();
  const toggle = page.getByRole("button", { name: /^Панель отладки/ });
  if (!(await toggle.count())) return t.skip("VAXE_DEBUG is off");
  const place = page.getByRole("combobox", { name: "Город или страна" });
  const keep = page.getByLabel("Запомнить место");
  const far = page.getByRole("heading", { name: "Сюда мы ещё не доехали" });
  await toggle.click();
  await place.click();
  await page.keyboard.type("Пекин");
  await page.keyboard.press("Enter");
  await far.waitFor();
  await keep.check();
  await page.reload();
  await far.waitFor();
  await toggle.click();
  assert.equal(await place.inputValue(), "Пекин · Китай");
  assert.equal(await keep.isChecked(), true);
  await keep.uncheck();
  // The place is forgotten for the next time, but stays for now.
  assert.equal(await place.inputValue(), "Пекин · Китай");
  await page.reload();
  await page.getByRole("button", { name: "Определить город" }).waitFor();
  assert.equal(await far.count(), 0);
});

test("the debug panel shows any part of the day", async (t) => {
  const page = await open(t, 390);
  await openDaNang(page);
  const toggle = page.getByRole("button", { name: /^Панель отладки/ });
  if (!(await toggle.count())) return t.skip("VAXE_DEBUG is off");
  const card = page.locator(".geo-plan");
  const phase = () => card.getAttribute("data-light");
  const click = (name) =>
    page
      .getByRole("complementary", { name: "Отладка" })
      .getByRole("button", { name, exact: true })
      .click();
  await toggle.click();
  for (const [name, light] of [
    ["Ночь", "night"],
    ["Перед рассветом", "predawn"],
    ["Рассвет", "sunrise"],
    ["День", "day"],
    ["До заката", "late"],
    ["Закат", "golden"],
    ["Вечер", "evening"],
  ]) {
    await click(name);
    assert.equal(await phase(), light);
  }
  await scan(page);
  await page.getByRole("slider").fill("180");
  await card.getByText("В городе 03:00").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".debug-body").waitFor({ state: "detached" });
});

test("a hundred cities: the closest three as buttons, the rest by typing", async (t) => {
  const page = await open(t, 390);
  const city = (id, name, slug) => ({
    id,
    name,
    slug,
    timeZone: "Asia/Ho_Chi_Minh",
    autoDetect: true,
  });
  await page.route("**/locations/supported", async (route) => {
    const { countries } = JSON.parse(JSON.stringify(await located(route)));
    const made = Array.from({ length: 98 }, (_, i) =>
      city(1000 + i, `Город ${i + 1}`, `city-${i + 1}`),
    );
    countries[0].cities.push(...made.slice(0, 49));
    countries.push({ code: "GE", name: "Грузия", cities: made.slice(49) });
    await route.fulfill({ json: { countries } });
  });
  await page.route("**/locations/resolve", async (route) => {
    if (route.request().postDataJSON().source === "manual")
      return route.fallback();
    await route.fulfill({
      json: {
        decision: "decline",
        reason: "outside_coverage",
        source: "browser",
        country: null,
        city: null,
        nearest: [1007, 1055, 1003],
      },
    });
  });
  await page.context().grantPermissions(["geolocation"], { origin });
  await page
    .context()
    .setGeolocation({ latitude: 39.904, longitude: 116.407, accuracy: 25 });
  await page.goto(origin);
  const card = page.locator(".far");
  await card.getByRole("heading", { name: "Ближайшие к тебе" }).waitFor();
  assert.deepEqual(
    await card.locator(".geo-actions .primary").allInnerTexts(),
    ["Город 8", "Город 56", "Город 4"],
  );
  const field = card.getByRole("combobox", { name: "Найти другой город" });
  await field.click();
  assert.equal(await page.getByRole("option").count(), 100);
  await scan(page);
  await page.keyboard.type("атлантида");
  await page.getByText("Такого города у нас пока нет").waitFor();
  await field.fill("danang");
  assert.deepEqual(await page.getByRole("option").allInnerTexts(), [
    "Дананг\nВьетнам",
  ]);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      `${width}`,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await field.press("Enter");
  await page.locator(".location").getByText("Дананг").click();
  // Without a place the same list is searched from the first screen.
  await page.getByRole("combobox", { name: "Найти город" }).click();
  await page.keyboard.type("грузия");
  assert.equal(await page.getByRole("option").count(), 49);
});
