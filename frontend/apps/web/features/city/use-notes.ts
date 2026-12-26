import type { Locale } from "../../i18n/messages";
import { useEffect, useState } from "react";
import type { Debug } from "../debug/debug";
import { parseNotes, type Note } from "./model";

export type Feed =
  | { status: "loading" | "error"; notes: [] }
  | { status: "ready"; notes: Note[] };
const loading: Feed = { status: "loading", notes: [] };

async function loadNotes(signal: AbortSignal, locale: Locale, slug: string) {
  const response = await fetch(`/api/v2/${locale}/cities/${slug}/notes`, {
    signal,
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("HTTP " + response.status);
  return parseNotes(await response.json());
}

export function useNotes(
  locale: Locale,
  slug: string,
  unavailable: () => void,
  quiet = false,
) {
  const [feed, setFeed] = useState<Feed & { locale: Locale }>({
    ...loading,
    locale,
  });
  const [attempt, setAttempt] = useState(0);
  // What the city is known to hold. It survives a language change, and a failure never means empty.
  const [content, setContent] = useState<"unknown" | "empty" | "notes">(
    quiet ? "empty" : "unknown",
  );
  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(15000),
    ]);
    loadNotes(signal, locale, slug)
      .then((notes) => {
        if (controller.signal.aborted) return;
        if (notes === null) return unavailable();
        setFeed({ locale, status: "ready", notes });
        setContent(notes.length ? "notes" : "empty");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setFeed({ locale, status: "error", notes: [] });
        setContent((known) => (known === "unknown" ? "notes" : known));
      });
    return () => controller.abort();
  }, [attempt, locale, slug, unavailable]);
  function retry() {
    setFeed({ ...loading, locale });
    setAttempt((n) => n + 1);
  }
  return { ...(feed.locale === locale ? feed : loading), content, retry };
}

/** Shows a state that is hard to catch on a working stand. */
export function debugFeed(
  mode: Debug["feed"],
  feed: ReturnType<typeof useNotes>,
): ReturnType<typeof useNotes> {
  const { retry } = feed;
  if (mode === "real") return feed;
  if (mode === "empty")
    return { status: "ready", notes: [], content: "empty", retry };
  return mode === "loading"
    ? { status: "loading", notes: [], content: "unknown", retry }
    : { status: "error", notes: [], content: "notes", retry };
}
