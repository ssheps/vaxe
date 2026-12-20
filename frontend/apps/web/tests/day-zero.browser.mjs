/* global window, document, localStorage, innerWidth */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const url = "http://localhost:8080/day-zero";
let browser;
before(async () => {
  browser = await chromium.launch({
    args: ["--host-resolver-rules=MAP localhost:8080 nginx:80"],
  });
});
after(async () => browser?.close());

async function open(t, width) {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/**", (route) => {
    errors.push(route.request().url());
    return route.abort();
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  return page;
}
async function scan(page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const failures = await page.evaluate(async () => {
    await document.fonts.ready;
    return (await window.axe.run()).violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target),
    ]);
  });
  assert.deepEqual(failures, []);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
}

for (const width of [320, 768, 1440]) {
  test("day zero without an API at " + width, async (t) => {
    const page = await open(t, width);
    await page.goto(url);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const dialog = page.getByRole("dialog");
    await scan(page);
    await button("15 мин").click();
    const openPlan = button("Открыть план");
    await openPlan.press("Enter");
    await dialog.getByRole("heading", { name: "Три кадра Нячанга" }).waitFor();
    await button("Сохранить план").click();
    await scan(page);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    assert.ok(await openPlan.evaluate((el) => el === document.activeElement));
    await page.reload();
    await button("Мои планы").click();
    await dialog.getByRole("button", { name: /^Три кадра/ }).click();
    await dialog.getByRole("button", { name: "Позвать друга" }).click();
    const draft = dialog.getByRole("textbox");
    assert.match(await draft.inputValue(), /15 минут/);
    await draft.fill("   ");
    assert.ok(await button("Скопировать текст").isDisabled());
    await button("Отмена").click();
    await dialog.getByRole("heading", { name: "Три кадра Нячанга" }).waitFor();
    await page.keyboard.press("Escape");
    await button("Мои планы").click();
    await dialog.getByRole("button", { name: /Убрать из моих планов/ }).click();
    await button("Выбрать план").click();
    await page.getByRole("button", { name: /Поменять языки/ }).click();
    await page.locator(".saying[lang=vi]").first().waitFor();
    await page.locator(".phrase").first().click();
    await button("Следующая фраза").click();
    await dialog.getByText("Chơi cùng nhau nhé?").waitFor();
    await page.keyboard.press("Escape");
    for (const language of ["en", "vi"]) {
      await page.getByRole("combobox").selectOption(language);
      await page.locator("html[lang=" + language + "]").waitFor();
      await scan(page);
    }
  });
}
test("a corrupt local list can be replaced without touching the other demo", async (t) => {
  const page = await open(t, 390);
  await page.addInitScript(() => {
    localStorage.setItem("vaxe.nhatrang.day-zero.plans-v1", "broken");
    localStorage.setItem("vaxe.nhatrang.preview-v1", "unchanged");
  });
  await page.goto(url);
  await page.getByText(/повреждены/).waitFor();
  await page.getByRole("button", { name: "Открыть план" }).click();
  await page.getByRole("button", { name: "Сохранить план" }).click();
  await page
    .getByText(/повреждены/)
    .first()
    .waitFor({ state: "detached" });
  assert.equal(
    await page.evaluate(() => localStorage.getItem("vaxe.nhatrang.preview-v1")),
    "unchanged",
  );
});
test("storage denied keeps plans in memory and clipboard failure allows manual copy", async (t) => {
  const page = await open(t, 390);
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    });
    Object.defineProperty(window.navigator, "clipboard", { value: undefined });
  });
  await page.goto(url);
  await page.getByText(/Хранилище браузера недоступно/).waitFor();
  await page.getByRole("button", { name: "Открыть план" }).click();
  await page.getByRole("button", { name: "Сохранить план" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Мои планы" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Кофе и прогулка/ })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Позвать друга" }).click();
  await dialog.getByRole("button", { name: "Скопировать текст" }).click();
  await dialog.getByText(/Текст выделен/).waitFor();
});
