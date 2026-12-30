/* global window, document, innerWidth, localStorage, fetch, URL, console */
// Real people, a real server and the demo sign-in: nothing here is stubbed but the
// city directory, which is limited per minute. Needs VAXE_DEMO=1.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const origin = "http://localhost:8080/";
let browser, demo;
before(async () => {
  demo = (await (await fetch("http://nginx/api/v2/me")).json()).demo;
  browser = await chromium.launch({
    args: ["--host-resolver-rules=MAP localhost:8080 nginx:80"],
  });
});
after(async () => browser?.close());

const seen = new Map();
/** Every person has a browser of their own, like a phone or a private window. */
async function person(t, width, path = "", city = "Дананг") {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  t.after(async () => {
    await page.unrouteAll({ behavior: "ignoreErrors" });
    if (!t.passed)
      console.log(page.url(), await page.locator("body").innerText());
    await context.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(8000);
  await page.route("**/locations/*", async (route) => {
    const url = route.request().url().replace("localhost:8080", "nginx");
    const key = url + (route.request().postData() ?? "");
    // The server refuses a request that comes from another site.
    const headers = { ...route.request().headers(), origin: "http://nginx" };
    if (!seen.has(key))
      seen.set(key, await (await route.fetch({ url, headers })).json());
    await route.fulfill({ json: seen.get(key) });
  });
  // The streets come from another company: the map has to work without them.
  await page.route("https://tiles.openfreemap.org/**", (route) =>
    route.abort(),
  );
  await page.goto(origin + path);
  if (!path) {
    await page
      .locator(".picker select")
      .selectOption({ label: city + " · Вьетнам" });
    await page.locator(".geo-plan h1 ~ *").first().waitFor();
  }
  return page;
}
async function scan(page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const issues = await page.evaluate(async () =>
    (await window.axe.run()).violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target + " " + n.failureSummary),
    ]),
  );
  assert.deepEqual(issues, []);
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > innerWidth ||
    [...document.querySelectorAll(".ev-dialog")].some(
      (el) => el.scrollWidth > el.clientWidth,
    )
      ? [...document.querySelectorAll("body *")]
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
          .map((el) => el.className || el.tagName)
      : null,
  );
  assert.equal(wide, null, innerWidthOf(page) + " px: something sticks out");
}
const innerWidthOf = (page) => page.viewportSize().width;
const button = (page, name) =>
  page.getByRole("button", { name, exact: true }).first();
/** Goes through the page that plays Google or Apple. */
async function pass(page, provider) {
  await button(page, "Продолжить с " + provider).click();
  await page.waitForURL("**/demo/" + provider.toLowerCase() + "?*");
  const account = page.locator(".idp li button").first();
  await account.waitFor();
  const email = await account.locator("small").textContent();
  await scan(page);
  await account.click();
  await scan(page);
  await button(page, "Продолжить").click();
  await welcome(page);
  return email;
}
/** The step of everybody new: a name and two ticks nobody has put in advance. */
async function welcome(page, name) {
  await page.getByRole("heading", { name: "Как тебя зовут?" }).waitFor();
  const field = page.getByLabel("Имя");
  if (name) await field.fill(name);
  else assert.notEqual(await field.inputValue(), "", "the provider told it");
  const ticks = page.locator(".ev-consent input");
  assert.equal(await ticks.count(), 2);
  for (const tick of await ticks.all()) {
    assert.equal(await tick.isChecked(), false);
    await tick.check();
  }
  await scan(page);
  await button(page, "Готово").click();
}
/** Any idea opens the form, in an empty city and in a lively one. */
async function begin(page) {
  await page
    .getByRole("button", {
      name: /^(Настолки \d\d:|Своё событие|Создать своё)/,
    })
    .first()
    .click();
}

for (const [city, width, typed, house] of [
  ["Дананг", 1440, "144 nguyen van linh, da nang", "144 Nguyễn Văn Linh"],
  ["Нячанг", 390, "tran phu 60", "60 Trần Phú"],
])
  test(`an address gets hints, and the map a pin, ${city} ${width}`, async (t) => {
    const page = await person(t, width, "", city);
    await begin(page);
    const field = page.getByRole("combobox", { name: "Место" });
    const hints = page.locator(".ev-search");
    const pin = page.locator(".ev-pin");
    const note = page.locator(".ev-where .ev-note");
    const map = page.locator(".ev-map[data-state=off]");
    await map.getByText("Карта не загрузилась").waitFor();

    // The keyboard is enough: type, choose, close the hints without the form.
    await field.fill(typed);
    await hints.getByRole("option").first().waitFor();
    await scan(page);
    await field.press("Escape");
    assert.equal(await hints.getByRole("option").count(), 0);
    await field.fill(typed + " ");
    await hints.getByRole("option", { name: house }).first().waitFor();
    await field.press("ArrowDown");
    await field.press("Enter");
    assert.equal(await field.inputValue(), house);
    await pin.waitFor();
    await scan(page);

    // A floor keeps the pin, another address does not.
    await field.fill(house + ", этаж 2");
    assert.equal(await pin.count(), 1);
    await field.fill("Кафе без адреса на карте");
    await pin.waitFor({ state: "detached" });
    await note.getByText("Не нашли").waitFor();

    // The words of a person stay when they show the place with a finger.
    await map.scrollIntoViewIfNeeded();
    const box = await map.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + 90);
    await pin.waitFor();
    assert.equal(await field.inputValue(), "Кафе без адреса на карте");
    // Without them the point gets the name of what is under it.
    await field.fill("");
    await page.mouse.click(box.x + box.width / 2, box.y + 120);
    await page.waitForFunction(
      () =>
        !["", "Точка на карте"].includes(
          document.querySelector(".ev-search input").value,
        ),
    );
    await scan(page);
  });

for (const width of [320, 390, 1440])
  test(`a guest makes an event and another person joins it, ${width}`, async (t) => {
    if (!demo) return t.skip("VAXE_DEMO is off");
    const title = "Настолки у реки " + (Date.now() % 1e4);
    const eva = await person(t, width);
    await begin(eva);
    const form = eva.locator(".ev-new");
    await scan(eva);

    // Empty fields are named, and the first of them takes the focus.
    await eva.getByLabel("Название").fill("");
    await button(eva, "Создать").click();
    assert.equal(await form.locator("[aria-invalid=true]").count(), 2);
    await eva.waitForFunction(
      () => document.activeElement.tagName === "TEXTAREA",
    );
    await scan(eva);

    await eva.getByLabel("Название").fill(title);
    await eva
      .getByRole("textbox", { name: "Что будет" })
      .fill("Берём простые игры.");
    await eva.getByRole("button", { name: /^Открыть календарь/ }).click();
    await eva.locator(".ev-month button:enabled").nth(3).click();
    await eva.locator(".ev-month").waitFor({ state: "detached" });
    const time = eva.getByLabel("Время начала", { exact: true });
    await time.fill("1930");
    await time.blur();
    assert.equal(await time.inputValue(), "19:30");
    await eva.locator(".ev-where .ev-chips button").first().click();
    await eva.locator(".ev-pin").waitFor();
    await scan(eva);
    await button(eva, "Создать").click();

    await eva.getByRole("heading", { name: "Карточка готова" }).waitFor();
    await eva.locator(".ev-pick").nth(1).click();
    await scan(eva);
    const email = await pass(eva, "Google");
    await eva.getByRole("heading", { name: /^Спасибо!/ }).waitFor();
    await scan(eva);
    await button(eva, "Открыть событие").click();
    await eva.getByRole("heading", { name: title }).waitFor();
    await scan(eva);
    const id = new URL(eva.url()).searchParams.get("event");

    // The guest knows neither the place nor the talk.
    const minh = await person(t, width, "events/" + id);
    await minh.getByRole("heading", { name: title }).waitFor();
    assert.equal(await minh.locator(".ev-pin").count(), 0);
    await minh.getByText("Читать и писать можно после входа.").waitFor();
    await scan(minh);
    await button(minh, "Впишусь").click();
    const other = await pass(minh, "Apple");
    assert.notEqual(other, email, "another browser has other accounts");
    await minh.locator(".ev-yes").getByText("Ты идёшь").waitFor();
    await minh.locator(".ev-pin").waitFor();
    await minh.getByPlaceholder("Спроси что-нибудь первым").fill("Я с картами");
    await button(minh, "Отправить").click();
    await minh.locator(".ev-talk li").getByText("Я с картами").waitFor();
    await scan(minh);

    // The author hears about it and tells how to be recognised.
    await eva.reload();
    await eva.getByText("К тебе идут: 1. Как тебя узнать?").waitFor();
    await eva.getByLabel("Приметы").fill("Рыжая кепка");
    await button(eva, "Показать участникам").click();
    await eva.locator(".ev-tell").getByText("Рыжая кепка").waitFor();
    await eva.locator(".ev-company li").first().waitFor();
    await scan(eva);
    await minh.reload();
    await minh.getByText("Рыжая кепка").waitFor();

    // A newcomer has one event at a time, and frees the city from this test.
    await eva.goto(origin);
    await begin(eva);
    const busy = eva.getByRole("heading", { name: "Сначала первое событие" });
    await busy.waitFor();
    await scan(eva);
    await button(eva, "Открыть моё событие").click();
    await button(eva, "Отменить событие").click();
    await button(eva, "Да, отменить").click();
    await eva.getByText("Событие отменено").first().waitFor();
    await scan(eva);
  });

for (const width of [390, 1440])
  test(`threats and insults stay with their author, ${width}`, async (t) => {
    if (!demo) return t.skip("VAXE_DEMO is off");
    const page = await person(t, width);
    const about = page.getByRole("textbox", { name: "Что будет" });
    const refusal = page.getByText("Здесь есть угроза или оскорбление.");
    await begin(page);
    await page.getByLabel("Название").fill("Кофе без ссор");
    await about.fill("Я тебя ненавижу, пусть ты сдохнешь мразь!");
    await page.locator(".ev-where .ev-chips button").first().click();
    await button(page, "Создать").click();
    await pass(page, "Google");

    // Back in the form, at the words themselves, with everything kept.
    await refusal.waitFor();
    await page.waitForFunction(
      () => document.activeElement.tagName === "TEXTAREA",
    );
    assert.equal(await about.getAttribute("aria-invalid"), "true");
    await page.waitForTimeout(400);
    const box = await refusal.boundingBox();
    assert.ok(box.y > 0 && box.y < 844, "the refusal is on the screen");
    await scan(page);
    await about.fill("Кофе и разговоры.");
    assert.equal(await refusal.count(), 0);
    await button(page, "Создать").click();
    await page.getByRole("heading", { name: /^Спасибо!/ }).waitFor();
    await button(page, "Открыть событие").click();

    const say = page.getByPlaceholder("Спроси что-нибудь первым");
    await say.fill("Иди нахуй");
    await button(page, "Отправить").click();
    await refusal.waitFor();
    assert.equal(await say.inputValue(), "Иди нахуй");
    assert.equal(await page.locator(".ev-talk li").count(), 0);
    await scan(page);
    await button(page, "Отменить событие").click();
    await button(page, "Да, отменить").click();
    await page.getByText("Событие отменено").first().waitFor();
  });

test("after a meeting the author may choose who comes", async (t) => {
  if (!demo) return t.skip("VAXE_DEMO is off");
  const eva = await person(t, 390);
  const fill = async (title) => {
    await eva.getByLabel("Название").fill(title);
    await eva.locator(".ev-where .ev-chips button").nth(1).click();
  };
  await begin(eva);
  await fill("Кофе со своей фотографией");
  await button(eva, "Создать").click();
  await eva.locator(".ev-ready input[type=file]").setInputFiles({
    name: "own.webp",
    mimeType: "image/webp",
    buffer: readFileSync(
      new URL("../public/da-nang-day.webp", import.meta.url),
    ),
  });
  await eva.locator(".ev-pick.photo[aria-pressed=true]").waitFor();
  await scan(eva);
  await pass(eva, "Apple");
  await button(eva, "Открыть событие").click();
  await eva.locator(".ev-cover .photo").waitFor();
  assert.match(
    await eva.locator(".ev-cover .photo").getAttribute("style"),
    /\/api\/v2\/photos\//,
  );
  const first = new URL(eva.url()).searchParams.get("event");

  const minh = await person(t, 1440, "events/" + first);
  await button(minh, "Впишусь").click();
  await pass(minh, "Google");
  await minh.locator(".ev-yes").waitFor();

  // The demo moves the meeting to yesterday, and both are asked about it.
  await eva.reload();
  await eva.locator(".ev-dialog .demo-toggle").click();
  await button(eva, "Перемотать моё событие во вчера").click();
  await eva.getByText("Готово: встреча была вчера").waitFor();
  await minh.reload();
  await minh.getByText("Встреча состоялась?").waitFor();
  await scan(minh);
  await button(minh, "Да, встретились").click();
  await minh.getByText("Встреча состоялась?").waitFor({ state: "detached" });

  await eva.goto(origin);
  await begin(eva);
  await fill("Кофе по заявкам");
  await eva.getByLabel(/^Подтверждать/).check();
  await scan(eva);
  await button(eva, "Создать").click();
  await button(eva, "Открыть событие").click();
  await eva.getByRole("heading", { name: "Кофе по заявкам" }).waitFor();
  const second = new URL(eva.url()).searchParams.get("event");
  await minh.goto(origin + "events/" + second);
  await button(minh, "Попроситься").click();
  await minh.locator(".ev-yes").waitFor();
  assert.equal(await minh.locator(".ev-pin").count(), 0);
  await eva.reload();
  await scan(eva);
  await eva.getByRole("button", { name: /^Принять/ }).click();
  await minh.reload();
  await minh.locator(".ev-pin").waitFor();
  await eva.reload();
  await button(eva, "Отменить событие").click();
  await button(eva, "Да, отменить").click();
  await eva.getByText("Событие отменено").first().waitFor();
});

test("a guest signs in with a code from a letter and gets a name", async (t) => {
  if (!demo) return t.skip("VAXE_DEMO is off");
  const page = await person(t, 390);
  await button(page, "Войти").click();
  await page.getByLabel("Или по почте").fill("nope");
  await button(page, "Получить код").click();
  await page.getByRole("alert").filter({ hasText: /\S/ }).waitFor();
  await scan(page);
  await page
    .getByLabel("Или по почте")
    .fill("guest-" + Date.now() + "@example.com");
  await button(page, "Получить код").click();
  await page.getByRole("heading", { name: "Введи код из письма" }).waitFor();
  // The letter lies in the demo tray over the dialog.
  const tray = page.locator(".ev-dialog .demo");
  await tray.locator(".demo-toggle").click();
  const code = /\d{6}/.exec(
    await tray.locator("li strong").first().innerText(),
  )[0];
  await scan(page);
  await tray.locator(".demo-toggle").click();
  await page.getByLabel("Код из письма").fill("000000");
  if (code !== "000000")
    await page.getByRole("alert").filter({ hasText: /\S/ }).waitFor();
  await page.getByLabel("Код из письма").fill(code);
  await welcome(page, "Лена");
  await button(page, "Лена").click();
  await button(page, "Выйти").click();
  await button(page, "Войти").waitFor();
});

for (const width of [320, 1440])
  test(`nothing is written until the documents are accepted, ${width}`, async (t) => {
    if (!demo) return t.skip("VAXE_DEMO is off");
    const page = await person(t, width);
    await begin(page);
    await page.getByLabel("Название").fill("Кофе после согласия");
    await page.locator(".ev-where .ev-chips button").first().click();
    await button(page, "Создать").click();
    await button(page, "Продолжить с Google").click();
    await page.locator(".idp li button").first().click();
    await button(page, "Продолжить").click();
    await page.getByRole("heading", { name: "Как тебя зовут?" }).waitFor();

    // Both omissions are named, and nothing goes to the server.
    const sent = [];
    page.on("request", (request) => {
      if (/PATCH|PUT|POST/.test(request.method())) sent.push(request.url());
    });
    await button(page, "Готово").click();
    await page.getByText("Без Соглашения можно только смотреть").waitFor();
    await page.getByText("аккаунт не заработает").waitFor();
    await scan(page);
    await page.locator(".ev-consent input").first().check();
    await button(page, "Готово").click();
    assert.equal(await page.getByText("Без Соглашения").count(), 0);
    assert.deepEqual(sent, []);

    // The document opens apart from the form.
    const [text] = await Promise.all([
      page.context().waitForEvent("page"),
      page.getByRole("link", { name: "Соглашение" }).click(),
    ]);
    await text.getByRole("heading", { name: /^Соглашение/ }).waitFor();
    assert.match(text.url(), /\/legal\/terms\/\d+$/);
    await scan(text);
    await text.close();

    // "Not now" leaves a guest with the draft.
    await button(page, "Не сейчас").click();
    await button(page, "Продолжить с Google").waitFor();
    const me = await page.evaluate(async () =>
      (await fetch("/api/v2/me")).json(),
    );
    assert.equal(me.account, null);
    await page.keyboard.press("Escape");
    await page.locator(".ev-mine strong").getByText("Кофе после").waitFor();
  });

test("a draft waits for the guest, and a full city becomes a feed", async (t) => {
  const page = await person(t, 390);
  await begin(page);
  await page.getByLabel("Название").fill("Черновик");
  await page.getByRole("textbox", { name: "Что будет" }).fill("Потом допишу");
  await page.keyboard.press("Escape");
  await page.reload();
  await page.locator(".ev-mine strong").getByText("Черновик").waitFor();
  await scan(page);
  await button(page, "Продолжить").click();
  assert.equal(
    await page.getByRole("textbox", { name: "Что будет" }).inputValue(),
    "Потом допишу",
  );
  await page.keyboard.press("Escape");
  await button(page, "Удалить черновик").click();
  await page.locator(".ev-mine").waitFor({ state: "detached" });
  assert.equal(
    await page.evaluate(() => localStorage.getItem("vaxe.draft.v1") ?? "null"),
    "null",
  );

  for (const [count, scene, feed] of [
    [2, 2, 0],
    [3, 3, 0],
    [6, 0, 6],
  ]) {
    const events = Array.from({ length: count }, (_, i) => ({
      id: `01a2b24e-cb55-780d-a00d-f646c1f0ca0${i}`,
      kind: "games",
      title: "Событие с длинным названием номер " + i,
      date: "2027-01-0" + (i + 1),
      time: "18:00",
      phase: "upcoming",
      status: "published",
      area: "Центр, у реки Хан",
      picture: ["dice", "cards", "night", "pho", "day", "tower"][i],
      photo: null,
      going: i,
      comments: i,
      likes: i,
      approve: false,
      mine: false,
      joined: null,
      liked: false,
    }));
    await page.route("**/cities/*/events", (route) =>
      route.fulfill({ json: { events, yours: [] } }),
    );
    await page.reload();
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.locator(".ev-card").first().waitFor();
      assert.equal(await page.locator(".geo-plan .ev-card").count(), scene);
      assert.equal(await page.locator(".ev-feed .ev-card").count(), feed);
      await scan(page);
    }
    await page.unroute("**/cities/*/events");
  }
});
