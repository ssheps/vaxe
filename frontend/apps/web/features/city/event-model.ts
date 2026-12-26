import type { Phase, SunDay } from "./sun-model.ts";

/** Anyone can gather people for these: nothing to book, host or sell. */
export const kinds = ["sit", "games", "coffee", "dawn", "yoga", "own"] as const;
export type Kind = (typeof kinds)[number];
const morning: Kind[] = ["coffee", "games", "yoga", "sit", "dawn", "own"];
const evening: Kind[] = ["sit", "games", "dawn", "coffee", "yoga", "own"];
const night: Kind[] = ["dawn", "coffee", "yoga", "games", "sit", "own"];
export const ideas: Record<Phase, Kind[]> = {
  night,
  predawn: night,
  sunrise: morning,
  day: morning,
  late: evening,
  golden: evening,
  evening,
};

const pad = (n: number) => String(n).padStart(2, "0");
export function usualTime(kind: Kind, sun: SunDay | null) {
  if (kind !== "dawn")
    return {
      sit: "19:30",
      games: "18:00",
      coffee: "09:00",
      yoga: "07:00",
      own: "18:00",
    }[kind];
  if (sun?.status !== "normal") return "05:30";
  // Be there when the sky starts to light up.
  const at = Math.floor((sun.dawn ?? sun.sunrise - 30) / 5) * 5;
  return pad(Math.floor(at / 60)) + ":" + pad(at % 60);
}

/** The next weekend days that leave time for a reply, then tomorrow. */
export function eventDays(zone: string, now: Date) {
  const today = Date.parse(
    new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(now) +
      "T00:00Z",
  );
  const day = (ahead: number) => new Date(today + ahead * 864e5);
  const weekend = [2, 3, 4, 5, 6, 7, 8]
    .map(day)
    .filter((d) => d.getUTCDay() % 6 === 0)
    .slice(0, 2);
  return [...weekend, day(1)].map((d) => d.toISOString().slice(0, 10));
}

export function lightAt(sun: SunDay | null, time: string) {
  if (sun?.status !== "normal" || !/^\d\d:\d\d$/.test(time)) return null;
  const at = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  if (at >= sun.sunrise && at < sun.sunset) return "bright";
  if (at < sun.sunrise) return at >= (sun.dawn ?? 0) ? "dusk" : "early";
  return at < (sun.dusk ?? 1440) ? "dusk" : "dark";
}

export const networks = {
  telegram: "Telegram",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  zalo: "Zalo",
  facebook: "Facebook",
} as const;
export type Network = keyof typeof networks;
export const byPhone = (network: Network) =>
  network === "whatsapp" || network === "zalo";

/** Returns the username or the number without decoration, or null. */
export function parseContact(network: Network, raw: string) {
  if (byPhone(network)) {
    const phone = raw.replace(/[\s().-]/g, "");
    return /^\+?\d{8,15}$/.test(phone) ? phone : null;
  }
  const name = raw
    .trim()
    .replace(
      /^(?:https?:\/\/)?(?:www\.)?(?:t\.me|instagram\.com|facebook\.com)\//i,
      "",
    )
    .replace(/^@|\/$/g, "");
  const shape = {
    telegram: /^[a-z]\w{4,31}$/i,
    instagram: /^[\w.]{1,30}$/,
    facebook: /^[a-z0-9.]{5,50}$/i,
  }[network as "telegram" | "instagram" | "facebook"];
  return shape.test(name) ? name : null;
}

export type CityEvent = {
  slug: string;
  kind: Kind;
  title: string;
  date: string;
  time: string;
  place: string;
  published: boolean;
};
export const noEvent: CityEvent | null = null;
export function parseEvent(raw: string | null): CityEvent | null {
  if (raw === null) return null;
  const value: unknown = JSON.parse(raw);
  if (value === null) return null;
  const v = value as Record<string, unknown>;
  const text = (key: string, max: number) => {
    const found = v[key];
    if (typeof found !== "string" || found.length > max)
      throw new TypeError("Invalid event");
    return found;
  };
  const kind = kinds.find((k) => k === v.kind);
  const event = {
    slug: text("slug", 80),
    title: text("title", 70),
    date: text("date", 10),
    time: text("time", 5),
    place: text("place", 80),
  };
  if (
    !kind ||
    !event.title ||
    !/^\d{4}-\d\d-\d\d$/.test(event.date) ||
    Number.isNaN(Date.parse(event.date)) ||
    !/^\d\d:\d\d$/.test(event.time)
  )
    throw new TypeError("Invalid event");
  return { kind, ...event, published: v.published === true };
}
