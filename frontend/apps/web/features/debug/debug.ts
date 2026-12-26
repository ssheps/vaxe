import { createContext, useContext } from "react";
import { daylight, type Phase, type SunDay } from "../city/sun-model.ts";

/** What the debug panel replaces on the screen. It never reaches the server. */
export type Debug = {
  /** A part of the day, an exact minute, or the real clock. */
  clock: Phase | number | null;
  sun: "real" | "none" | "polar_day" | "polar_night";
  feed: "real" | "loading" | "empty" | "error";
};
export const real: Debug = { clock: null, sun: "real", feed: "real" };

/** Without the panel everybody gets the real state. */
export const DebugContext = createContext(real);
export const useDebug = () => useContext(DebugContext);

export function debugSun(debug: Debug, sun: SunDay | null): SunDay | null {
  if (debug.sun === "real") return sun;
  if (debug.sun === "none") return null;
  return { status: debug.sun, date: sun?.date ?? "2026-01-01" };
}

/** The middle of the chosen part of the day under the sun of this city. */
export function debugMinutes(
  { clock }: Debug,
  sun: SunDay | null,
  now: number,
) {
  if (clock === null) return now;
  if (typeof clock === "number") return clock;
  // Start at noon, so that a night on both sides of midnight stays in one piece.
  const fits = Array.from({ length: 1440 }, (_, i) => (i + 720) % 1440).filter(
    (minute) => daylight(sun, minute).phase === clock,
  );
  return fits[Math.floor(fits.length / 2)] ?? now;
}
