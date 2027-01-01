import { useState, useEffect, useCallback, useRef } from "react";
import { useLanguage } from "../../i18n/language";
import { useDebug } from "../debug/debug";
import { mayMeasure, measure, pretend } from "./browser-place";
import { choiceHolds, holdChoice, keep, type Kept } from "./kept-city";
import {
  cityFor,
  locationRequest,
  parseDecision,
  parseDirectory,
  parseNearest,
  type City,
  type Option,
} from "./locations";

/** A kept city is shown at once and checked with the server meanwhile. */
export function useLocation(kept: Kept | null) {
  const { locale } = useLanguage();
  const { spot, returning } = useDebug();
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
  // The guest is outside, these cities are the closest. Without a city the card
  // offers them, with one a line explains why the city is the last one.
  const [outside, setOutside] = useState<number[] | null>(null);
  // The city came from the debug panel, so the browser must not remember it.
  const [pretended, setPretended] = useState(false);
  const active = useRef<AbortController | null>(null);
  const visit = useRef<AbortController | null>(null);
  const visited = useRef(false);
  const unchecked = useRef(kept?.city.id);
  const last = useRef(kept?.city ?? null);
  const listed = useRef("");
  const begin = useCallback(() => {
    active.current?.abort();
    const ctrl = new AbortController();
    active.current = ctrl;
    return ctrl.signal;
  }, []);
  /** What the guest does wins over the check of the place on opening. */
  const act = useCallback(() => {
    visited.current = true;
    visit.current?.abort();
    return begin();
  }, [begin]);
  const take = useCallback((city: City) => {
    unchecked.current = undefined;
    last.current = city;
    setOutside(null);
    select(city);
    update("choose");
  }, []);
  const reset = useCallback(() => {
    act();
    unchecked.current = undefined;
    setOutside(null);
    select(null);
    update("choose");
  }, [act]);
  /** The server does not offer the last city any more. */
  const drop = useCallback(() => {
    unchecked.current = undefined;
    last.current = null;
    keep(null);
    select(null);
    update("choose");
  }, []);
  const load = useCallback(
    async (signal: AbortSignal) => {
      const cities = parseDirectory(await locationRequest(locale, signal));
      if (signal.aborted) return null;
      listed.current = locale;
      list(cities);
      return cities;
    },
    [locale],
  );
  const resolve = useCallback(
    async (cityId: number, signal: AbortSignal) => {
      try {
        const result = parseDecision(
          await locationRequest(locale, signal, { source: "manual", cityId }),
          "manual",
        );
        if (signal.aborted) return;
        if (typeof result !== "string") {
          if (result.id !== cityId) throw new TypeError("Unexpected city");
          return take(result);
        }
        if (last.current?.id === cityId) drop();
        if (await load(signal)) update("decline");
      } catch {
        if (!signal.aborted) update("failure");
      }
    },
    [locale, load, take, drop],
  );
  const find = useCallback(
    async (
      point: ReturnType<typeof pretend>,
      signal: AbortSignal,
      known: City | null,
    ) => {
      const answer = await locationRequest(locale, signal, point);
      const found = parseDecision(answer, "browser");
      return {
        found,
        city: cityFor(found, known),
        outside: found === "outside" ? parseNearest(answer) : null,
      };
    },
    [locale],
  );
  /** Answers the guest who pressed the button or picked a place in the debug panel. */
  const settle = useCallback(
    async (...request: Parameters<typeof find>) => {
      const signal = request[1];
      try {
        const { city, outside } = await find(...request);
        // This request has stopped the one for the cities, if it was still on its way.
        if (!signal.aborted && listed.current !== locale) await load(signal);
        if (signal.aborted) return;
        if (typeof city !== "string") take(city);
        else {
          select(null);
          update(city === "outside" ? "choose" : "unavailable");
        }
        setOutside(outside);
      } catch {
        if (!signal.aborted) update("failure");
      }
    },
    [find, load, locale, take],
  );
  const refresh = useCallback(
    async (signal: AbortSignal) => {
      try {
        const cities = await load(signal);
        if (!cities) return;
        const cityId = unchecked.current;
        if (cityId && cities.some((c) => c.id === cityId))
          return await resolve(cityId, signal);
        if (cityId) drop();
        update(cities.length ? "choose" : "empty");
      } catch {
        if (!signal.aborted) update("failure");
      }
    },
    [load, resolve, drop],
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
  // On opening the real place is checked quietly, if the guest has allowed it before.
  useEffect(() => {
    if (visited.current || choiceHolds()) return;
    const ctrl = new AbortController();
    visit.current = ctrl;
    const { signal } = ctrl;
    async function look() {
      const point = (await mayMeasure()) && (await measure());
      if (!point || signal.aborted) return;
      const { found, city, outside } = await find(point, signal, last.current);
      if (signal.aborted) return;
      visited.current = true;
      if (city === "outside") setOutside(outside);
      // The last city is already on the screen and is being checked.
      if (typeof found === "string" || found.id === last.current?.id) return;
      begin();
      take(found);
    }
    // The guest has asked for nothing, so after a failure the page stays as it is.
    look().catch(() => {});
    return () => ctrl.abort();
  }, [begin, find, take]);
  const played = useRef(spot);
  useEffect(() => {
    if (!spot && !played.current) return;
    played.current = spot;
    const signal = act();
    void Promise.resolve().then(() => {
      if (signal.aborted) return;
      setPretended(spot !== null);
      if (spot)
        void settle(pretend(spot), signal, returning ? last.current : null);
      else reset();
    });
  }, [spot, returning, act, settle, reset]);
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
  async function locate() {
    const signal = act();
    update("busy");
    const point = spot ? pretend(spot) : await measure();
    if (signal.aborted) return;
    if (!point) return update("unavailable");
    await settle(point, signal, spot && !returning ? null : last.current);
  }
  function choose(id: number) {
    const signal = act();
    holdChoice();
    setPretended(false);
    update("busy");
    void resolve(id, signal);
  }
  return {
    city,
    outside,
    pretended,
    reset,
    drop,
    state,
    options,
    choose,
    locate: () => void locate(),
    retry: () => void refresh(begin()),
  };
}
