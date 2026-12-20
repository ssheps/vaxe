/* global window, document, innerWidth, URL */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { chromium } from "playwright";

// The API is simulated on purpose: these tests must never write to a real knowledge base.
const require = createRequire(import.meta.url);
const url = "http://localhost:8080/admin/docs";
let browser;
before(async () => {
  browser = await chromium.launch({
    args: ["--host-resolver-rules=MAP localhost:8080 nginx:80"],
  });
});
after(async () => browser?.close());

const time = "2026-12-20T10:00:00Z";
const entry = (id, fields) => ({
  id,
  parentId: null,
  slug: id,
  title: id,
  body: "",
  type: "page",
  status: "active",
  tags: [],
  position: 0,
  version: 1,
  createdAt: time,
  updatedAt: time,
  archivedAt: null,
  ...fields,
});

function fakeApi(seed = []) {
  const state = {
    signedIn: true,
    documents: new Map(seed.map((item) => [item.id, item])),
    revisions: [],
    fail: null,
    writes: 0,
  };
  const save = (item) => {
    state.documents.set(item.id, item);
    state.revisions.push({ ...item });
    return [200, item];
  };
  seed.forEach((item) => state.revisions.push({ ...item }));
  state.answer = (method, path, query, body) => {
    if (path === "/session") {
      state.signedIn = body.token === "right";
      return state.signedIn ? [200, { expiresAt: 1 }] : [401, {}];
    }
    if (state.fail) return state.fail;
    if (!state.signedIn) return [401, { code: "unauthorized", fields: [] }];
    const all = [...state.documents.values()];
    if (path === "/tags")
      return [
        200,
        {
          items: [...new Set(all.flatMap((item) => item.tags))].map((code) => ({
            code,
            documents: 1,
          })),
        },
      ];
    if (path === "/documents" && method === "GET") {
      const q = (query.get("q") ?? "").toLowerCase();
      const tag = query.get("tag");
      const items = all.filter(
        (item) =>
          Boolean(item.archivedAt) === (query.get("archived") === "true") &&
          (item.title + item.body).toLowerCase().includes(q) &&
          (!tag || item.tags.includes(tag)),
      );
      return [200, { items, total: items.length }];
    }
    if (method !== "GET") state.writes += 1;
    if (path === "/documents")
      return save(entry("new-" + state.writes, { ...body }));
    const [, , id, action, version] = path.split("/");
    const item = state.documents.get(id);
    if (!item) return [404, { code: "document_not_found", fields: [] }];
    if (action === "revisions") {
      const own = state.revisions.filter((revision) => revision.id === id);
      return version
        ? [200, own.find((revision) => String(revision.version) === version)]
        : [
            200,
            {
              items: own
                .map((revision) => ({ ...revision, archived: false }))
                .reverse(),
            },
          ];
    }
    if (method === "GET") return [200, item];
    if (body.version !== item.version)
      return [409, { code: "version_conflict", fields: [] }];
    const next = { ...item, version: item.version + 1 };
    if (action) next.archivedAt = action === "archive" ? time : null;
    else Object.assign(next, body.document);
    return save(next);
  };
  return state;
}

async function open(t, api, { width = 1280, path = "" } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  const errors = [];
  page.setDefaultTimeout(10000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/docs/v1/**", async (route) => {
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    const [status, body] = api.answer(
      request.method(),
      pathname.replace("/api/docs/v1", ""),
      searchParams,
      request.postDataJSON(),
    );
    await route.fulfill({ status, json: body });
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.goto(url + path);
  return page;
}
async function scan(page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const failures = await page.evaluate(async () => {
    await document.fonts.ready;
    return (await window.axe.run()).violations.map((violation) => [
      violation.id,
      violation.nodes.map((node) => node.target),
    ]);
  });
  assert.deepEqual(failures, []);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}
const button = (page, name) => page.getByRole("button", { name, exact: true });
const heading = (page, name) => page.getByRole("heading", { name, level: 1 });

test("sign in, then create, edit, restore an old version and archive", async (t) => {
  const api = fakeApi();
  api.signedIn = false;
  const page = await open(t, api);
  await page.getByLabel("Ключ доступа").fill("wrong");
  await button(page, "Войти").click();
  await page.getByText("Ключ не подошёл.").waitFor();
  await scan(page);
  await page.getByLabel("Ключ доступа").fill("right");
  await button(page, "Войти").press("Enter");
  await page.getByText("Документов пока нет.").waitFor();

  await button(page, "Создать").click();
  await page.getByLabel("Название").fill("Правила бэкенда");
  assert.equal(await page.getByLabel("Адрес").inputValue(), "pravila-bekenda");
  await page.getByLabel("Теги через запятую").fill("PHP, api");
  await page.getByLabel("Текст в Markdown").fill("Первый текст");
  await scan(page);
  await button(page, "Сохранить").click();
  await heading(page, "Правила бэкенда").waitFor();
  await page.getByText("#php").waitFor();

  await button(page, "Изменить").click();
  await page.getByLabel("Текст в Markdown").fill("Второй текст");
  await button(page, "Сохранить").click();
  await page.getByText("Второй текст").waitFor();
  await page.getByText("История версий").click();
  await button(page, "Версия 1").click();
  await button(page, "Открыть версию 1 в редакторе").click();
  assert.equal(
    await page.getByLabel("Текст в Markdown").inputValue(),
    "Первый текст",
  );
  await button(page, "Сохранить").click();
  await page.getByText(/^Версия 3,/).waitFor();

  await button(page, "В архив").click();
  await button(page, "Восстановить").waitFor();
  await page.getByText("Документов пока нет.").waitFor();
  await button(page, "Восстановить").click();
  await page.getByRole("link", { name: "Правила бэкенда" }).waitFor();
});

test("a conflict and an expired session keep the typed text", async (t) => {
  const api = fakeApi([entry("a", { title: "Документ" })]);
  const page = await open(t, api, { path: "?id=a" });
  await button(page, "Изменить").click();
  const text = page.getByLabel("Текст в Markdown");
  await text.fill("Мой текст");
  api.documents.set("a", { ...api.documents.get("a"), version: 2 });
  await button(page, "Сохранить").click();
  await page.getByText(/Документ изменили в другом месте/).waitFor();
  api.signedIn = false;
  await button(page, "Сохранить").click();
  await page.getByText(/Нужен вход/).waitFor();
  assert.equal(await text.inputValue(), "Мой текст");

  page.once("dialog", (dialog) => dialog.dismiss());
  await button(page, "Отмена").click();
  assert.equal(await text.inputValue(), "Мой текст");
});

for (const width of [320, 768, 1440]) {
  test("tree, filters and hostile Markdown at " + width, async (t) => {
    const api = fakeApi([
      entry("a", { title: "Раздел", tags: ["php"] }),
      entry("b", {
        parentId: "a",
        title: "Очень" + "длинное".repeat(20),
        body: [
          "<img src=x onerror=alert(1)>",
          "[ссылка](javascript:alert(1))",
          "",
          "| Колонка | Вторая |",
          "|---|---|",
          "| " + "широкая ".repeat(40) + " | " + "x".repeat(200) + " |",
        ].join("\n"),
      }),
      entry("c", { title: "Старое", status: "obsolete" }),
    ]);
    const page = await open(t, api, { width });
    const menu = async () => {
      if (width < 760) await button(page, "Меню").click();
    };
    await menu();
    await button(page, "Вложенные: Раздел").click();
    await page.getByRole("link", { name: /^Очень/ }).press("Enter");
    await page.getByRole("table").waitFor();
    assert.equal(await page.locator("article img").count(), 0);
    assert.equal(await page.locator('a[href^="javascript"]').count(), 0);
    await scan(page);
    await page.goBack();
    await page.getByText("Выберите документ").waitFor();

    await menu();
    await page.getByLabel("Тег").selectOption("php");
    await page.getByRole("link", { name: "Старое" }).waitFor({
      state: "detached",
    });
    await page.getByRole("searchbox").fill("нет такого");
    await page.getByText("Ничего не найдено.").waitFor();
  });
}

test("branches fold, the menu hides and links open without a reload", async (t) => {
  const api = fakeApi([
    entry("a", { title: "Раздел", body: "[Дальше](?id=c) и --option" }),
    entry("b", { title: "Вложенный", parentId: "a" }),
    entry("c", { title: "Глубокий", parentId: "b" }),
    entry("d", { title: "Другой" }),
    entry("e", { title: "Чужой", parentId: "d" }),
  ]);
  const page = await open(t, api, { path: "?id=a" });
  const link = (name) => page.getByRole("link", { name, exact: true });
  const nav = page.getByRole("navigation");
  await link("Вложенный").waitFor();
  assert.equal(await link("Чужой").count(), 0);
  const [hyphens, dash] = await page.evaluate(async () => {
    await document.fonts.ready;
    return ["--", "–"].map((text) => {
      const sample = document.createElement("span");
      sample.textContent = text;
      document.querySelector(".docs-body").append(sample);
      const { width } = sample.getBoundingClientRect();
      sample.remove();
      return width;
    });
  });
  assert.ok(hyphens > dash, "two hyphens must not look like a dash");
  await page.evaluate(() => (window.sameDocument = true));
  await link("Дальше").click();
  await heading(page, "Глубокий").waitFor();
  assert.equal(await page.evaluate(() => window.sameDocument), true);
  assert.equal(await nav.locator("[aria-current]").textContent(), "Глубокий");

  const fold = button(page, "Вложенные: Раздел");
  assert.equal(await fold.getAttribute("aria-expanded"), "true");
  await fold.press("Enter");
  await nav.getByRole("link", { name: "Глубокий" }).waitFor({
    state: "detached",
  });
  await heading(page, "Глубокий").waitFor();
  await page.getByRole("searchbox").fill("чужой");
  await link("Чужой").waitFor();
  await page.getByRole("searchbox").fill("");

  const menu = button(page, "Меню");
  await menu.click();
  await nav.waitFor({ state: "hidden" });
  await scan(page);
  await menu.press("Enter");
  await nav.waitFor();

  await page.setViewportSize({ width: 320, height: 844 });
  await nav.waitFor({ state: "hidden" });
  await menu.click();
  await link("Раздел").last().click();
  await heading(page, "Раздел").waitFor();
  await nav.waitFor({ state: "hidden" });
});

test("failures are told apart and can be retried", async (t) => {
  const api = fakeApi([entry("a", { title: "Документ" })]);
  api.fail = [500, { code: "internal_error" }];
  const page = await open(t, api, { path: "?id=missing" });
  await page.getByText("Не удалось загрузить документы.").waitFor();
  api.fail = null;
  await button(page, "Повторить").click();
  await page.getByText("Документ не найден.").waitFor();
  api.fail = [404, { code: "not_found", fields: [] }];
  await page.reload();
  await heading(page, "vaxe-doc выключен").waitFor();
});
