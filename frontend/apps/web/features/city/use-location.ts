import { useState, useEffect, useCallback, useRef } from "react";
import { useLanguage } from "../../i18n/language";
import { keep, type Kept } from "./kept-city";
import {
  locationRequest,
  measurement,
  parseDecision,
  parseDirectory,
  type Option,
} from "./locations";

/** A kept city is shown at once and checked with the server meanwhile. */
export function useLocation(kept: Kept | null) {
  const { locale } = useLanguage();
  const [selected, select] = useState(kept?.city ?? null);
  const [options, list] = useState<Option[]>([]);
  const [state, update] = useState<
    | "loading"
    | "choose"
    | "unavailable"
    | "failure"
    | "decline"
    | "empty"
    | "busy"
  >("loading");
  const active = useRef<AbortController | null>(null);
  const unchecked = useRef(kept?.city.id);
  const [byHand, choice] = useState(kept !== null);
  const begin = useCallback(() => {
    active.current?.abort();
    const ctrl = new AbortController();
    active.current = ctrl;
    return ctrl.signal;
  }, []);
  const reset = useCallback(() => {
    begin();
    keep(null);
    select(null);
    update("choose");
  }, [begin]);
  const resolve = useCallback(
    async (
      input:
        ReturnType<typeof measurement> | { source: "manual"; cityId: number },
      signal: AbortSignal,
    ) => {
      try {
        const result = parseDecision(
          await locationRequest(locale, signal, input),
          input.source,
        );
        if (signal.aborted) return;
        if (input.source === "manual" && result && result.id !== input.cityId)
          throw new TypeError("Unexpected city");
        unchecked.current = undefined;
        choice(input.source === "manual");
        if (!result) keep(null);
        select(result);
        if (!result && input.source === "manual") {
          const cities = parseDirectory(await locationRequest(locale, signal));
          if (!signal.aborted) list(cities);
        }
        if (!signal.aborted) update(result ? "choose" : "decline");
      } catch {
        if (!signal.aborted) update("failure");
      }
    },
    [locale],
  );
  const refresh = useCallback(
    async (signal: AbortSignal) => {
      try {
        const cities = parseDirectory(await locationRequest(locale, signal));
        if (signal.aborted) return;
        list(cities);
        const cityId = unchecked.current;
        if (cityId && cities.some((c) => c.id === cityId))
          return await resolve({ source: "manual", cityId }, signal);
        if (cityId) {
          unchecked.current = undefined;
          keep(null);
          select(null);
        }
        update(cities.length ? "choose" : "empty");
      } catch {
        if (!signal.aborted) update("failure");
      }
    },
    [locale, resolve],
  );
  const previousLocale = useRef(locale);
  useEffect(() => {
    if (selected && !unchecked.current && previousLocale.current === locale)
      return;
    previousLocale.current = locale;
    const signal = begin();
    void Promise.resolve().then(() => {
      if (!signal.aborted) void refresh(signal);
    });
    return () => active.current?.abort();
  }, [begin, refresh, selected, locale]);
  const current = selected && options.find((c) => c.id === selected.id);
  // Before the directory is here only a kept city can be shown.
  const city =
    selected && (current || !options.length)
      ? { ...selected, ...current }
      : null;
  const title = city?.name;
  useEffect(() => {
    document.title = title ? title + " · vaxe" : "vaxe";
  }, [title, locale]);
  function locate() {
    const signal = begin();
    update("busy");
    const reject = () => {
      if (!signal.aborted) update("unavailable");
    };
    if (!navigator.geolocation) return reject();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!signal.aborted) void resolve(measurement(pos), signal);
      },
      reject,
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  }
  function choose(id: number) {
    update("busy");
    void resolve({ source: "manual", cityId: id }, begin());
  }
  return {
    city,
    byHand,
    reset,
    state,
    options,
    choose,
    locate,
    retry: () => void refresh(begin()),
  };
}
