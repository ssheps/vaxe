export const statuses = ["draft", "active", "implemented", "obsolete"] as const;
export type Status = (typeof statuses)[number];

export type Summary = {
  id: string;
  parentId: string | null;
  slug: string;
  title: string;
  type: string;
  status: Status;
  tags: string[];
  position: number;
  version: number;
  updatedAt: string;
  archivedAt: string | null;
};
export type Details = Summary & { body: string };
export type Revision = {
  version: number;
  title: string;
  archived: boolean;
  createdAt: string;
};
export type Snapshot = Omit<Content, "position"> & { version: number };
export type Tag = { code: string; documents: number };
export type Content = {
  parentId: string | null;
  slug: string;
  title: string;
  body: string;
  type: string;
  status: Status;
  tags: string[];
  position: number;
};
export type Node = { document: Summary; children: Node[] };

type Fields = Record<string, unknown>;

function object(value: unknown): Fields {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new TypeError("Expected an object");
  return value as Fields;
}
function list<T>(value: unknown, parse: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new TypeError("Expected a list");
  return value.map(parse);
}
function string(value: unknown): string {
  if (typeof value !== "string") throw new TypeError("Expected a string");
  return value;
}
function optional(value: unknown): string | null {
  return value === null ? null : string(value);
}
function integer(value: unknown): number {
  if (!Number.isSafeInteger(value)) throw new TypeError("Expected an integer");
  return value as number;
}
function status(value: unknown): Status {
  const found = statuses.find((known) => known === value);
  if (!found) throw new TypeError("Unknown status");
  return found;
}

function shared(fields: Fields) {
  return {
    parentId: optional(fields.parentId),
    slug: string(fields.slug),
    title: string(fields.title),
    type: string(fields.type),
    status: status(fields.status),
    tags: list(fields.tags, string),
    version: integer(fields.version),
  };
}
export function parseSummary(value: unknown): Summary {
  const fields = object(value);
  return {
    ...shared(fields),
    id: string(fields.id),
    position: integer(fields.position),
    updatedAt: string(fields.updatedAt),
    archivedAt: optional(fields.archivedAt),
  };
}
export function parseDetails(value: unknown): Details {
  return { ...parseSummary(value), body: string(object(value).body) };
}
export function parseSnapshot(value: unknown): Snapshot {
  const fields = object(value);
  return { ...shared(fields), body: string(fields.body) };
}
export function parsePage(value: unknown) {
  const fields = object(value);
  return {
    items: list(fields.items, parseSummary),
    total: integer(fields.total),
  };
}
export function parseTags(value: unknown): Tag[] {
  return list(object(value).items, (item) => {
    const fields = object(item);
    return { code: string(fields.code), documents: integer(fields.documents) };
  });
}
export function parseRevisions(value: unknown): Revision[] {
  return list(object(value).items, (item) => {
    const fields = object(item);
    if (typeof fields.archived !== "boolean")
      throw new TypeError("Expected a flag");
    return {
      version: integer(fields.version),
      title: string(fields.title),
      archived: fields.archived,
      createdAt: string(fields.createdAt),
    };
  });
}

/** Documents whose parent is missing from the list become roots, so none is lost. */
export function buildTree(documents: readonly Summary[]): Node[] {
  const nodes = new Map<string, Node>(
    documents.map((document) => [document.id, { document, children: [] }]),
  );
  const roots: Node[] = [];
  for (const node of nodes.values()) {
    const parent = nodes.get(node.document.parentId ?? "");
    (parent?.children ?? roots).push(node);
  }
  return roots;
}

/** Possible parents with their depth. The document's own branch is left out. */
export function parentOptions(documents: readonly Summary[], self?: string) {
  const options: { id: string; title: string; depth: number }[] = [];
  const visit = (nodes: Node[], depth: number) => {
    for (const { document, children } of nodes) {
      if (document.id === self) continue;
      options.push({ id: document.id, title: document.title, depth });
      visit(children, depth + 1);
    }
  };
  visit(buildTree(documents), 0);
  return options;
}

export function ancestors(documents: readonly Summary[], id: string) {
  const byId = new Map(documents.map((document) => [document.id, document]));
  const path: Summary[] = [];
  let current = byId.get(byId.get(id)?.parentId ?? "");
  while (current && !path.includes(current)) {
    path.unshift(current);
    current = byId.get(current.parentId ?? "");
  }
  return path;
}

const cyrillic: Record<string, string> = Object.fromEntries(
  "а:a б:b в:v г:g д:d е:e ё:e ж:zh з:z и:i й:y к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:ts ч:ch ш:sh щ:sch ъ: ы:y ь: э:e ю:yu я:ya"
    .split(" ")
    .map((pair) => pair.split(":")),
);
export function suggestSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/[а-яё]/g, (letter) => cyrillic[letter] ?? "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 120)
    .replace(/^-|-$/g, "");
}
export function parseTagInput(value: string) {
  return [
    ...new Set(
      value
        .split(/[\s,]+/)
        .map((tag) => tag.toLowerCase())
        .filter(Boolean),
    ),
  ];
}
