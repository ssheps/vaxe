import { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  getDocument,
  listDocuments,
  listTags,
  type Filter,
} from "./api.ts";
import type { Details, Summary, Tag } from "./model.ts";

type Failure = "locked" | "disabled" | "missing" | "error";
export type Loaded<T> =
  { status: "loading" | Failure } | { status: "ready"; data: T };

function failure(error: unknown): Failure {
  if (!(error instanceof ApiError)) return "error";
  if (error.status === 401) return "locked";
  if (error.code === "document_not_found") return "missing";
  return error.status === 404 ? "disabled" : "error";
}

/** Reloads when the key changes. A late answer for an old key is ignored. */
function useLoaded<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
): Loaded<T> {
  const [state, setState] = useState<{ key: string; result: Loaded<T> }>({
    key,
    result: { status: "loading" },
  });
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted)
          setState({ key, result: { status: "ready", data } });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setState({ key, result: { status: failure(error) } });
      },
    );
    return () => controller.abort();
  }, [key, load]);
  return state.key === key ? state.result : { status: "loading" };
}

export type Library = { all: Summary[]; found: Summary[]; tags: Tag[] };

export function useLibrary({ q, tag, archived }: Filter, revision: number) {
  const load = useCallback(
    async (signal: AbortSignal): Promise<Library> => {
      const active = { q: "", tag: "", archived: false };
      const filtered = q || tag || archived;
      const [all, found, tags] = await Promise.all([
        listDocuments(active, signal),
        filtered ? listDocuments({ q, tag, archived }, signal) : null,
        listTags(signal),
      ]);
      return { all, found: found ?? all, tags };
    },
    [q, tag, archived],
  );
  return useLoaded(JSON.stringify([q, tag, archived, revision]), load);
}

export function useDocument(id: string, revision: number): Loaded<Details> {
  const load = useCallback(
    (signal: AbortSignal) => getDocument(id, signal),
    [id],
  );
  return useLoaded(`${id}:${revision}`, load);
}
