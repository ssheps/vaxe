/** What an editor sees: every language at once and templates out of season too. */
export const languages = ["ru", "en", "vi"] as const;
export type Text = Record<(typeof languages)[number], string>;
export type City = {
  slug: string;
  name: string;
  open: boolean;
  version: number;
};
export type Template = {
  code: string;
  time: string;
  light: boolean;
  months: number[];
  label: Text;
  title: Text;
  phrases: Text[];
};
export type Place = { name: Text; lat: number; lng: number };
export type Config = {
  scene: string | null;
  templates: Template[];
  order: { morning: string[]; evening: string[]; night: string[] };
  places: Place[];
  /** The stored object as is, to compare with the file. */
  raw: unknown;
};
export type CityConfig = City & {
  country: string;
  timeZone: string | null;
  updatedAt: string | null;
  month: number;
  config: Config | null;
};

function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new TypeError("Object expected");
  return { ...v };
}
function list<T>(v: unknown, read: (item: unknown) => T): T[] {
  if (!Array.isArray(v)) throw new TypeError("List expected");
  return v.map(read);
}
function string(v: unknown) {
  if (typeof v !== "string") throw new TypeError("Text expected");
  return v;
}
function number(v: unknown) {
  if (typeof v !== "number" || !Number.isFinite(v))
    throw new TypeError("Number expected");
  return v;
}
function flag(v: unknown) {
  if (typeof v !== "boolean") throw new TypeError("Flag expected");
  return v;
}
const optional = (v: unknown) => (v === null ? null : string(v));
function text(v: unknown): Text {
  const { ru, en, vi } = object(v);
  return { ru: string(ru), en: string(en), vi: string(vi) };
}
function city(v: Record<string, unknown>): City {
  return {
    slug: string(v.slug),
    name: string(v.name),
    open: flag(v.open),
    version: number(v.version),
  };
}

export const parseCities = (raw: unknown) =>
  list(object(raw).items, (item) => city(object(item)));

export function parseCityConfig(raw: unknown): CityConfig {
  const v = object(raw);
  return {
    ...city(v),
    country: string(v.country),
    timeZone: optional(v.timeZone),
    updatedAt: optional(v.updatedAt),
    month: number(v.month),
    config: v.config === null ? null : parseConfig(v.config),
  };
}

function parseConfig(raw: unknown): Config {
  const v = object(raw);
  const order = object(v.order);
  return {
    raw,
    scene: optional(v.scene),
    templates: list(v.templates, (item) => {
      const t = object(item);
      return {
        code: string(t.code),
        time: string(t.time),
        light: flag(t.light),
        months: list(t.months, number),
        label: text(t.label),
        title: text(t.title),
        phrases: list(t.phrases, text),
      };
    }),
    order: {
      morning: list(order.morning, string),
      evening: list(order.evening, string),
      night: list(order.night, string),
    },
    places: list(v.places, (item) => {
      const p = object(item);
      return { name: text(p.name), lat: number(p.lat), lng: number(p.lng) };
    }),
  };
}

const names = "янв фев мар апр май июн июл авг сен окт ноя дек".split(" ");
/** [3,4,5,11] becomes "мар–май, ноя". A season across the new year stays in one piece. */
export function season(months: number[]) {
  const has = new Set(months);
  if (has.size === 12) return "Круглый год";
  const before = (m: number) => ((m + 10) % 12) + 1;
  const after = (m: number) => (m % 12) + 1;
  const name = (m: number) => names[m - 1] ?? String(m);
  return [...has]
    .sort((a, b) => a - b)
    .filter((m) => !has.has(before(m)))
    .map((first) => {
      let last = first;
      while (has.has(after(last))) last = after(last);
      return first === last ? name(first) : name(first) + "–" + name(last);
    })
    .join(", ");
}
