/* global window, document, innerWidth, URL */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { chromium } from "playwright";

// The answers are simulated: the test does not know the key of the stand.
const require = createRequire(import.meta.url);
const url = "http://localhost:8080/admin";
let browser;
before(async () => {
  browser = await chromium.launch({
    args: ["--host-resolver-rules=MAP localhost:8080 nginx:80"],
  });
});
after(async () => browser?.close());

const text = (ru) => ({ ru, en: ru + " en", vi: ru + " vi" });
const template = (code, name, months) => ({
  code,
  icon: code,
  time: code === "dawn" ? "dawn" : "18:00",
  light: false,
  months,
  label: text(name),
  title: text("Го: " + name),
  phrases: [text("Фраза про " + name)],
});
const year = Array.from({ length: 12 }, (_, i) => i + 1);
const codes = ["games", "sup"];
const daNang = {
  slug: "da-nang",
  name: "Дананг",
  country: "Вьетнам",
  timeZone: "Asia/Ho_Chi_Minh",
  open: true,
  version: 3,
  updatedAt: "2026-12-23T17:00:00Z",
  month: 12,
  config: {
    scene: "da-nang",
    templates: [
      template("games", "Настолки", year),
      template("sup", "Сапы", [3, 4, 5]),
    ],
    order: { morning: codes, evening: codes, night: codes },
    places: [{ name: text("Мост Дракона"), lat: 16.06, lng: 108.22 }],
    custom: [],
  },
};
const hue = { ...daNang, slug: "hue", name: "Хюэ", open: false, version: 0 };
Object.assign(hue, { updatedAt: null, config: null });

for (const width of [320, 1280]) {
  test(
    "an editor signs in and looks through the cities at " + width,
    async (t) => {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      t.after(() => page.close());
      page.setDefaultTimeout(8000);
      let state = "locked";
      await page.route("**/api/admin/v1/**", async (route) => {
        const path = new URL(route.request().url()).pathname.slice(13);
        if (path === "/session") {
          const right = route.request().postDataJSON().token === "right";
          if (right) state = "open";
          return route.fulfill({ status: right ? 200 : 401, json: {} });
        }
        if (state !== "open")
          return route.fulfill({
            status: { locked: 401, off: 404, down: 500 }[state],
            json: {},
          });
        if (path === "/cities")
          return route.fulfill({ json: { items: [hue, daNang] } });
        const found = [hue, daNang].find((c) =>
          path.includes("/" + c.slug + "/"),
        );
        return route.fulfill(
          found ? { json: found } : { status: 404, json: {} },
        );
      });
      const scan = async () => {
        await page.addScriptTag({
          path: require.resolve("axe-core/axe.min.js"),
        });
        const issues = await page.evaluate(async () =>
          (await window.axe.run()).violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.target),
          ]),
        );
        assert.deepEqual(issues, []);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      };
      const heading = (name) => page.getByRole("heading", { name, level: 1 });

      await page.goto(url);
      await heading("Админка vaxe").waitFor();
      await scan();
      await page.getByLabel("Ключ доступа").fill("wrong");
      await page.getByRole("button", { name: "Войти" }).click();
      await page.getByText("Ключ не подошёл.").waitFor();
      await page.getByLabel("Ключ доступа").fill("right");
      await page.getByRole("button", { name: "Войти" }).click();

      // The first city with a config opens by itself.
      await heading("Дананг").waitFor();
      await page.getByText("Сейчас скрыт: не сезон").waitFor();
      assert.equal(
        await page.locator(".admin-order").getByText("Настолки").count(),
        3,
      );
      assert.equal(
        await page.locator(".admin-order").getByText("Сапы").count(),
        0,
      );
      await page.getByRole("cell", { name: "Фраза про Сапы vi" }).waitFor();
      assert.match(
        await page
          .getByRole("link", { name: "1. На карте: Мост Дракона" })
          .getAttribute("href"),
        /mlat=16.06&mlon=108.22/,
      );
      await page.getByText("Исходный JSON").click();
      await scan();

      await page.getByRole("link", { name: /Хюэ/ }).click();
      await heading("Хюэ").waitFor();
      await page.getByText("Конфига нет").waitFor();
      await scan();
      await page.goBack();
      await heading("Дананг").waitFor();

      state = "locked";
      await page.getByRole("button", { name: "Обновить" }).click();
      await page.getByLabel("Ключ доступа").waitFor();
      state = "down";
      await page.reload();
      await page.getByText("Не удалось загрузить города.").waitFor();
      state = "off";
      await page.getByRole("button", { name: "Повторить" }).click();
      await heading("Админка выключена").waitFor();
    },
  );
}
