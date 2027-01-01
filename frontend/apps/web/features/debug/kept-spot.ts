import type { Debug } from "./debug.ts";
import { places, spotOf } from "./world.ts";

export const keptSpotKey = "vaxe.debug-spot.v1";
/** Only the name is stored, the point comes from the list of the panel. */
export type KeptSpot = { place: string | null; returning: boolean };
type Played = Pick<Debug, "spot" | "returning">;

export const pack = ({ spot, returning }: Played): KeptSpot => ({
  place: places.find((place) => place.spot === spot)?.key ?? null,
  returning,
});
export const unpack = ({ place, returning }: KeptSpot): Played => ({
  spot: place === null ? null : spotOf(place),
  returning,
});

/** Null means that the panel was not asked to remember. */
export function parseKeptSpot(raw: string | null): KeptSpot | null {
  const stored: unknown = raw === null ? null : JSON.parse(raw);
  if (typeof stored !== "object" || stored === null) return null;
  const place = "place" in stored ? stored.place : null;
  return {
    place: typeof place === "string" && spotOf(place) ? place : null,
    returning: "returning" in stored && stored.returning === true,
  };
}
