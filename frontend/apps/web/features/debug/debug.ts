import { createContext, useContext } from "react";
import { daylight, type Phase, type SunDay } from "../city/sun-model.ts";
import type { Spot } from "./world.ts";

/** What the debug panel replaces on the screen. */
export type Debug = {
  /** A part of the day, an exact minute, or the real clock. */
  clock: Phase | number | null;
  /** Goes to the server instead of the reading of the browser. */
  spot: Spot | null;
  /** Whether the guest has already been in a supported city. */
  returning: boolean;
};
export const real: Debug = { clock: null, spot: null, returning: false };

/** Without the panel everybody gets the real state. */
export const DebugContext = createContext(real);
export const useDebug = () => useContext(DebugContext);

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
