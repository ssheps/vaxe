import type { Spot } from "../debug/world";
import { measurement } from "./locations";

type Point = ReturnType<typeof measurement>;

/** One reading of the browser, or null when it gives none. */
export function measure(): Promise<Point | null> {
  return new Promise((done) => {
    if (!navigator.geolocation) return done(null);
    navigator.geolocation.getCurrentPosition(
      (position) => done(measurement(position)),
      () => done(null),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  });
}

/** The page never asks for the permission by itself, it only uses a given one. */
export async function mayMeasure() {
  try {
    const { state } = await navigator.permissions.query({
      name: "geolocation",
    });
    return state === "granted";
  } catch {
    return false;
  }
}

/** The same reading as if the browser were in the city of the debug panel. */
export const pretend = ({ latitude, longitude }: Spot): Point => ({
  source: "browser",
  latitude,
  longitude,
  accuracyMeters: 105,
  capturedAt: new Date().toISOString(),
});
