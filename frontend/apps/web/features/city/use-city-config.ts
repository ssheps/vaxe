import { useEffect, useState } from "react";
import type { Locale } from "../../i18n/messages";
import { loadConfig, type CityConfig } from "./city-config";

/** A loaded config stays while another language is on its way or fails to load. */
export function useCityConfig(
  locale: Locale,
  slug: string,
  unavailable: () => void,
) {
  const [config, setConfig] = useState<CityConfig | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(5000),
    ]);
    loadConfig(signal, locale, slug)
      .then((found) => {
        if (controller.signal.aborted) return;
        if (!found) return unavailable();
        setConfig(found);
        setFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt, locale, slug, unavailable]);
  return { config, failed, retry: () => setAttempt((n) => n + 1) };
}
export type CityConfigState = ReturnType<typeof useCityConfig>;
