import type { Locale } from "../../i18n/messages";
import { parseSun, type SunDay } from "./sun-model.ts";
export type City = {
  id: number;
  slug: string;
  name: string;
  timeZone: string;
  country: string;
  asset: string | null;
  template: string;
  sun: SunDay | null;
};
export type Option = {
  id: number;
  name: string;
  country: string;
  slug: string;
  timeZone: string;
};
function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new TypeError("Object expected");
  return { ...v };
}
function string(v: unknown) {
  if (typeof v !== "string" || !v.trim()) throw new TypeError("Text expected");
  return v;
}
function place(raw: unknown, country: string): Option {
  const v = object(raw);
  const slug = string(v.slug);
  const timeZone = string(v.timeZone);
  if (
    typeof v.id !== "number" ||
    !Number.isSafeInteger(v.id) ||
    v.id < 1 ||
    v.id > 2147483647 ||
    !/^[a-z0-9-]{1,80}$/.test(slug)
  )
    throw new TypeError("Invalid city");
  new Intl.DateTimeFormat("en", { timeZone });
  return { country, id: v.id, slug, name: string(v.name), timeZone };
}
export function parseDirectory(raw: unknown) {
  const { countries } = object(raw);
  if (!Array.isArray(countries)) throw new TypeError("Invalid directory");
  const seen = new Set<number | string>();
  const cities: Option[] = [];
  for (const row of countries) {
    const country = object(row);
    const code = string(country.code);
    if (
      !Array.isArray(country.cities) ||
      !country.cities.length ||
      !/^[A-Z]{2}$/.test(code) ||
      seen.has(code)
    )
      throw new TypeError("Invalid country");
    seen.add(code);
    for (const item of country.cities) {
      const city = place(item, string(country.name));
      if (
        seen.has(city.id) ||
        seen.has(city.slug) ||
        typeof object(item).autoDetect !== "boolean"
      )
        throw new TypeError("Invalid city");
      seen.add(city.id);
      seen.add(city.slug);
      cities.push(city);
    }
  }
  if (cities.length > 100) throw new TypeError("Oversized directory");
  return cities;
}
export function parseDecision(
  raw: unknown,
  source: "manual" | "browser",
): City | null {
  const v = object(raw);
  if (v.source !== source) throw new TypeError("Wrong source");
  if (
    v.decision === "decline" &&
    v.city === null &&
    v.country === null &&
    typeof v.reason === "string"
  )
    return null;
  if (
    v.decision !== "approve" ||
    v.reason !== null ||
    !/^[A-Z]{2}$/.test(string(object(v.country).code))
  )
    throw new TypeError("Invalid decision");
  const city = place(v.city, string(object(v.country).name));
  const cover = object(object(v.city).cover);
  const asset = cover.assetPath;
  const template = string(cover.template);
  if (
    !/^A(0[0-9]|10)$/.test(template) ||
    (asset !== null &&
      (typeof asset !== "string" ||
        !(
          (asset === "/nha-trang.webp" && city.slug === "nha-trang") ||
          /^\/media\/city-views\/[0-9a-f]{64}\.webp$/.test(asset)
        )))
  )
    throw new TypeError("Invalid cover");
  return { ...city, asset, template, sun: parseSun(object(v.city).sun) };
}
export function measurement(position: GeolocationPosition) {
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return {
    source: "browser" as const,
    latitude: round(position.coords.latitude),
    longitude: round(position.coords.longitude),
    accuracyMeters: position.coords.accuracy + 80,
    capturedAt: new Date(position.timestamp).toISOString(),
  };
}
export async function locationRequest(
  locale: Locale,
  signal: AbortSignal,
  input?: ReturnType<typeof measurement> | { source: "manual"; cityId: number },
): Promise<unknown> {
  const response = await fetch(
    "/api/v2/" + locale + "/locations/" + (input ? "resolve" : "supported"),
    {
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
      ...(input
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
          }
        : {}),
    },
  );
  if (!response.ok) throw new Error("Location request failed");
  return response.json();
}
