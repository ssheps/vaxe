import type { Locale } from "../../i18n/messages";
import type { Phase } from "./sun-model.ts";

export type Template = {
  code: string;
  icon: string;
  /** HH:MM, or "dawn": the city's own sunrise. */
  time: string;
  light: boolean;
  label: string;
  title: string;
  phrases: string[];
};
type Part = "morning" | "evening" | "night";
export type CityConfig = {
  scene: string | null;
  templates: Template[];
  order: Record<Part, string[]>;
  places: Place[];
  /** Rough parts of the city: the public sees them instead of the place. */
  areas: Place[];
  limits: Limits;
  /** West, south, east, north: events are held inside. */
  bounds: readonly [number, number, number, number] | null;
};
export type Place = { name: string; lat: number; lng: number };
export type Limits = {
  leadMinutes: number;
  days: number;
  title: number;
  about: number;
  comment: number;
};
/** Leaves the guest with the blank card, which needs nothing from the server. */
export const emptyConfig: CityConfig = {
  scene: null,
  templates: [],
  order: { morning: [], evening: [], night: [] },
  places: [],
  areas: [],
  limits: { leadMinutes: 120, days: 14, title: 70, about: 500, comment: 300 },
  bounds: null,
};

const partOf: Record<Phase, Part> = {
  night: "night",
  predawn: "night",
  sunrise: "morning",
  day: "morning",
  late: "evening",
  golden: "evening",
  evening: "evening",
};
export const ideasFor = (config: CityConfig, phase: Phase) =>
  config.order[partOf[phase]].flatMap(
    (code) => config.templates.find((t) => t.code === code) ?? [],
  );

function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new TypeError("Object expected");
  return { ...v };
}
function list<T>(v: unknown, read: (item: unknown) => T): T[] {
  if (!Array.isArray(v) || v.length > 50) throw new TypeError("List expected");
  return v.map(read);
}
function text(v: unknown) {
  if (typeof v !== "string" || !v.trim()) throw new TypeError("Text expected");
  return v;
}
function number(v: unknown, limit: number) {
  if (typeof v !== "number" || !(Math.abs(v) <= limit))
    throw new TypeError("Coordinate expected");
  return v;
}

function place(raw: unknown): Place {
  const v = object(raw);
  return {
    name: text(v.name),
    lat: number(v.lat, 90),
    lng: number(v.lng, 180),
  };
}
function sides(v: unknown): CityConfig["bounds"] {
  if (v === null) return null;
  const [west, south, east, north] = list(v, (side) => number(side, 180));
  if (
    west === undefined ||
    south === undefined ||
    east === undefined ||
    north === undefined ||
    west >= east ||
    south >= north
  )
    throw new TypeError("Bounds expected");
  return [west, south, east, north];
}
function count(v: unknown) {
  if (!Number.isInteger(v) || Number(v) < 1)
    throw new TypeError("Limit expected");
  return Number(v);
}

export function parseConfig(raw: unknown): CityConfig {
  const v = object(raw);
  const limits = object(v.limits);
  const templates = list(v.templates, (item) => {
    const t = object(item);
    const time = text(t.time);
    if (
      !/^(dawn|([01]\d|2[0-3]):[0-5]\d)$/.test(time) ||
      typeof t.light !== "boolean"
    )
      throw new TypeError("Invalid template");
    return {
      code: text(t.code),
      icon: text(t.icon),
      time,
      light: t.light,
      label: text(t.label),
      title: text(t.title),
      phrases: list(t.phrases, text),
    };
  });
  const codes = new Set(templates.map((t) => t.code));
  if (codes.size !== templates.length) throw new TypeError("Repeated template");
  const order = object(v.order);
  const part = (name: Part) => {
    const found = list(order[name], text);
    if (
      found.length !== codes.size ||
      new Set(found).size !== codes.size ||
      !found.every((code) => codes.has(code))
    )
      throw new TypeError("Invalid order");
    return found;
  };
  return {
    scene: v.scene === null ? null : text(v.scene),
    templates,
    order: {
      morning: part("morning"),
      evening: part("evening"),
      night: part("night"),
    },
    places: list(v.places, place),
    areas: list(v.areas, place),
    limits: {
      leadMinutes: count(limits.leadMinutes),
      days: count(limits.days),
      title: count(limits.title),
      about: count(limits.about),
      comment: count(limits.comment),
    },
    bounds: sides(v.bounds),
  };
}

/** Null when the city is closed to guests. */
export async function loadConfig(
  signal: AbortSignal,
  locale: Locale,
  slug: string,
) {
  const response = await fetch(`/api/v2/${locale}/cities/${slug}/config`, {
    signal,
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("HTTP " + response.status);
  return parseConfig(await response.json());
}
