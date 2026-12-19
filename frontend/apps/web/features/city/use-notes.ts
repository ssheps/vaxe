import type { Locale } from "../../i18n/messages";
import { useEffect, useState } from "react";
import { parseNotes, type Note } from "./model";

type Feed =
  | { status: "loading" | "error"; notes: [] }
  | { status: "ready"; notes: Note[] };
const loading: Feed = { status: "loading", notes: [] };

async function loadNotes(signal: AbortSignal, locale: Locale) {
  const response = await fetch(`/api/v2/${locale}/cities/nha-trang/notes`, {
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return parseNotes(await response.json());
}

export function useNotes(locale: Locale) {
  const [feed, setFeed] = useState<Feed & { locale: Locale }>({
    ...loading,
    locale,
  });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(15000),
    ]);
    loadNotes(signal, locale)
      .then((notes) => {
        if (!controller.signal.aborted)
          setFeed({ locale, status: "ready", notes });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setFeed({ locale, status: "error", notes: [] });
      });
    return () => controller.abort();
  }, [attempt, locale]);
  function retry() {
    setFeed({ ...loading, locale });
    setAttempt((n) => n + 1);
  }
  return { ...(feed.locale === locale ? feed : loading), retry };
}
