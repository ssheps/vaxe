/* global window, document, localStorage, innerWidth */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const origin = "http://localhost:8080/";
const endpoint = "**/api/v2/*/cities/nha-trang/notes";
let browser;
before(async () => {
  browser = await chromium.launch({
    args: ["--host-resolver-rules=MAP localhost:8080 nginx:80"],
  });
});
after(async () => browser?.close());

async function open(t, width = 390) {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(8000);
  return page;
}

async function openNhaTrang(page) {
  await page.goto(origin);
  await page
    .locator(".picker select")
    .selectOption({ label: "Нячанг · Вьетнам" });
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
  await page.locator(".language select").selectOption("en");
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
  await page.addInitScript(() =>
    localStorage.setItem("vaxe.nhatrang.preview-v1", "{}"),
  );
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
  await page.getByText("Подходящих заметок пока нет.").waitFor();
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
  assert.equal(await page.locator("form select").first().inputValue(), "Новый");
});

for (const width of [320, 1440]) {
  test(
    "language persists without losing saved notes or plans " + width,
    async (t) => {
      const page = await open(t, width);
      await openNhaTrang(page);
      const language = page.locator(".language select");
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).click();
      await page.locator(".story").first().waitFor();
      await click("Кофе");
      await click("Сохранить заметку");
      await language.selectOption("en");
      await page.getByText("Coffee, ice and lots of condensed milk").waitFor();
      assert.equal(await page.locator(".story").count(), 1);
      assert.equal(await page.locator("html").getAttribute("lang"), "en");
      assert.equal(await page.title(), "Nha Trang · vaxe");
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
      await language.selectOption("vi");
      await page.getByText("Cà phê, đá và thật nhiều sữa đặc").waitFor();
      await page.getByText("Chiều nay · Cà phê · Dùng thử").waitFor();
      await scan(page);
      const response = await page.reload();
      assert.match(await response.text(), /<html lang="vi"/);
      await page.getByText("Alex + Sam").waitFor();
      assert.equal(await language.inputValue(), "vi");
      await click("Đã lưu");
      await page.locator(".story").waitFor();
      await language.selectOption("ru");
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
  await page.getByText("В Нячанге пока тихо").waitFor();
  await page.route("**/api/v2/en/**", (r) => r.fulfill({ status: 503 }));
  await page.locator(".language select").selectOption("en");
  await page.getByText("Couldn’t load the notes.").waitFor();
  await page.unrouteAll();
  await page.getByText("Try again").click();
  await page.getByText("A day without the scooter").waitFor();
  await scan(page);
});

test("city directory, empty city and browser coordinates", async (t) => {
  const page = await open(t, 390);
  await page.goto(origin);
  await page.locator(".picker select:not(:disabled)").waitFor();
  await scan(page);
  await page
    .locator(".picker select")
    .selectOption({ label: "Дананг · Вьетнам" });
  await page.getByRole("heading", { name: "Дананг", exact: true }).waitFor();
  await page.getByRole("button", { name: "15 мин" }).click();
  await page.getByText("Три кадра", { exact: true }).waitFor();
  await page.locator(".location").click();
  await page.context().grantPermissions(["geolocation"], { origin });
  await page
    .context()
    .setGeolocation({ latitude: 12.24507, longitude: 109.19432, accuracy: 25 });
  await page.getByRole("button", { name: "Определить город" }).click();
  await page.locator(".story").first().waitFor();
  assert.equal(await page.locator(".story").count(), 3);
});
