import { useState, useEffect, useCallback, useRef } from "react";
import { useLanguage } from "../../i18n/language";
import {
  locationRequest,
  measurement,
  parseDecision,
  parseDirectory,
  type City,
  type Option,
} from "./locations";
const storedId = "vaxe.manual-city.v1";
function remember(id: number | null) {
  try {
    if (id === null) sessionStorage.removeItem(storedId);
    else sessionStorage.setItem(storedId, String(id));
  } catch {
    /* selection still works in memory */
  }
}
export function hasStoredCity() {
  try {
    return sessionStorage.getItem(storedId) !== null;
  } catch {
    return false;
  }
}
export function useLocation() {
  const { locale } = useLanguage();
  const [selected, select] = useState<City | null>(null);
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
  const begin = useCallback(() => {
    active.current?.abort();
    const ctrl = new AbortController();
    active.current = ctrl;
    return ctrl.signal;
  }, []);
  const reset = useCallback(() => {
    begin();
    remember(null);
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
        remember(input.source === "manual" && result ? result.id : null);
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
    async (signal: AbortSignal, restore: boolean) => {
      try {
        const cities = parseDirectory(await locationRequest(locale, signal));
        if (signal.aborted) return;
        list(cities);
        let id = 0;
        try {
          if (restore) id = Number(sessionStorage.getItem(storedId));
        } catch {
          /* optional */
        }
        if (cities.some((c) => c.id === id))
          await resolve({ source: "manual", cityId: id }, signal);
        else update(cities.length ? "choose" : "empty");
      } catch {
        if (!signal.aborted) update("failure");
      }
    },
    [locale, resolve],
  );
  const previousLocale = useRef(locale);
  useEffect(() => {
    if (selected && previousLocale.current === locale) return;
    previousLocale.current = locale;
    const signal = begin();
    void Promise.resolve().then(() => {
      if (!signal.aborted) void refresh(signal, !selected);
    });
    return () => active.current?.abort();
  }, [begin, refresh, selected, locale]);
  const current = selected && options.find((c) => c.id === selected.id);
  const city = selected && current ? { ...selected, ...current } : null;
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
    reset,
    state,
    options,
    choose,
    locate,
    retry: () => void refresh(begin(), false),
  };
}
