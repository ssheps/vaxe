import {
  parseDetails,
  parsePage,
  parseRevisions,
  parseSnapshot,
  parseTags,
  type Content,
  type Summary,
} from "./model.ts";

const base = "/api/docs/v1";
const pageSize = 200;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: string[];
  constructor(status: number, code: string, fields: string[] = []) {
    super(code);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

async function failure(response: Response) {
  try {
    const { code, fields } = (await response.json()) as Record<string, unknown>;
    return new ApiError(
      response.status,
      typeof code === "string" ? code : "unknown",
      Array.isArray(fields)
        ? fields.filter((field) => typeof field === "string")
        : [],
    );
  } catch {
    return new ApiError(response.status, "unknown");
  }
}

async function send(
  path: string,
  {
    signal,
    ...init
  }: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<unknown> {
  const timeout = AbortSignal.timeout(15000);
  const response = await fetch(base + path, {
    method: init.method ?? "GET",
    cache: "no-store",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    ...(init.body === undefined
      ? {}
      : {
          body: JSON.stringify(init.body),
          headers: { "Content-Type": "application/json" },
        }),
  });
  if (!response.ok) throw await failure(response);
  return response.json();
}

export type Filter = { q: string; tag: string; archived: boolean };

export async function listDocuments(filter: Filter, signal: AbortSignal) {
  const documents = new Map<string, Summary>();
  for (let offset = 0; ; offset += pageSize) {
    const query = new URLSearchParams({
      limit: String(pageSize),
      offset: String(offset),
      archived: String(filter.archived),
      ...(filter.q ? { q: filter.q } : {}),
      ...(filter.tag ? { tag: filter.tag } : {}),
    });
    const page = parsePage(await send(`/documents?${query}`, { signal }));
    for (const document of page.items) documents.set(document.id, document);
    if (!page.items.length || offset + pageSize >= page.total)
      return [...documents.values()];
  }
}
export async function listTags(signal: AbortSignal) {
  return parseTags(await send("/tags", { signal }));
}
export async function getDocument(id: string, signal: AbortSignal) {
  return parseDetails(
    await send(`/documents/${encodeURIComponent(id)}`, { signal }),
  );
}
export async function createDocument(content: Content) {
  return parseDetails(
    await send("/documents", { method: "POST", body: content }),
  );
}
export async function updateDocument(
  id: string,
  version: number,
  content: Content,
) {
  return parseDetails(
    await send(`/documents/${id}`, {
      method: "PUT",
      body: { version, document: content },
    }),
  );
}
export async function setArchived({ id, version, archivedAt }: Summary) {
  return parseDetails(
    await send(`/documents/${id}/${archivedAt ? "restore" : "archive"}`, {
      method: "POST",
      body: { version },
    }),
  );
}
export async function listRevisions(id: string) {
  return parseRevisions(await send(`/documents/${id}/revisions`));
}
export async function getRevision(id: string, version: number) {
  return parseSnapshot(await send(`/documents/${id}/revisions/${version}`));
}
export async function signIn(token: string) {
  await send("/session", { method: "POST", body: { token } });
}
