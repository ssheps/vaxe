import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ancestors,
  buildTree,
  parentOptions,
  parseDetails,
  parsePage,
  parseTagInput,
  suggestSlug,
} from "../features/documents/model.ts";
import { externalAddress } from "../features/documents/address.ts";
import { ApiError } from "../features/documents/api.ts";
import { explain } from "../features/documents/text.ts";

const summary = (id, parentId = null) => ({
  id,
  parentId,
  slug: id,
  title: id.toUpperCase(),
  type: "page",
  status: "draft",
  tags: ["php"],
  position: 0,
  version: 1,
  updatedAt: "2026-12-20T10:00:00Z",
  archivedAt: null,
});
const branch = [summary("a"), summary("b", "a"), summary("c", "b")];

test("responses are checked before they reach the interface", () => {
  assert.deepEqual(parsePage({ items: branch, total: 3 }).items, branch);
  assert.equal(parseDetails({ ...summary("a"), body: "text" }).body, "text");
  for (const broken of [
    null,
    { items: {}, total: 0 },
    { items: [{ ...summary("a"), status: "new" }], total: 1 },
    { items: [{ ...summary("a"), tags: [1] }], total: 1 },
    { items: [], total: "0" },
  ])
    assert.throws(() => parsePage(broken), TypeError);
  assert.throws(() => parseDetails(summary("a")), TypeError);
});

test("the tree keeps documents whose parent was filtered out", () => {
  const roots = buildTree([summary("b", "a"), summary("c", "b")]);
  assert.deepEqual(
    roots.map((node) => [node.document.id, node.children.length]),
    [["b", 1]],
  );
  assert.deepEqual(buildTree([]), []);
});

test("a document cannot be offered its own branch as a parent", () => {
  assert.deepEqual(
    parentOptions([...branch, summary("d")], "b").map(({ id }) => id),
    ["a", "d"],
  );
  assert.deepEqual(
    ancestors(branch, "c").map(({ id }) => id),
    ["a", "b"],
  );
  assert.deepEqual(ancestors(branch, "missing"), []);
});

test("slugs and tags are normalised", () => {
  assert.equal(
    suggestSlug(" Правила бэкенда: PHP 8.5! "),
    "pravila-bekenda-php-8-5",
  );
  assert.equal(suggestSlug("日本"), "");
  assert.match(suggestSlug("ж ".repeat(200)), /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.deepEqual(parseTagInput(" PHP, api  php,"), ["php", "api"]);
});

test("errors name the fields to fix and never expose raw codes", () => {
  assert.equal(
    explain(
      new ApiError(422, "invalid_input", [
        "document.tags[0]",
        "document.tags[1]",
        "document.slug",
      ]),
    ),
    "Проверьте поля: теги, адрес.",
  );
  assert.doesNotMatch(explain(new ApiError(500, "internal_error")), /internal/);
  assert.match(explain(new TypeError("fetch failed")), /Нет связи/);
});

test("an external knowledge base keeps links to documents", () => {
  assert.equal(externalAddress("", "a"), null);
  assert.equal(externalAddress(undefined, "a"), null);
  assert.equal(
    externalAddress("https://docs.test", "a&b"),
    "https://docs.test/admin/docs?id=a%26b",
  );
  assert.equal(
    externalAddress("https://docs.test/", ["a", "b"]),
    "https://docs.test/admin/docs",
  );
  assert.throws(() => externalAddress("javascript:alert(1)", "a"));
  assert.throws(() => externalAddress("docs", "a"));
});
