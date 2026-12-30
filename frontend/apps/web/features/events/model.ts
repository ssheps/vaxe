import type { Spot } from "./city-map";
import type { Locale } from "../../i18n/messages";

export type EventCard = {
  id: string;
  kind: string;
  title: string;
  /** The date and time of the city, not of the reader. */
  date: string;
  time: string;
  phase: "upcoming" | "running" | "past";
  status: "review" | "published" | "rejected" | "cancelled";
  area: string;
  picture: string;
  photo: string | null;
  going: number;
  comments: number;
  likes: number;
  approve: boolean;
  mine: boolean;
  joined: "going" | "asked" | "declined" | null;
  liked: boolean;
};
export type How = { kind: Way; value: string | null; photo: string | null };
/** Null means "not for this viewer", an empty list means "nobody yet". */
export type EventPost = {
  card: EventCard;
  city: { slug: string; name: string };
  about: string;
  author: { name: string | null; meetings: number };
  place: {
    name: string | null;
    lat: number | null;
    lng: number | null;
    areaLat: number | null;
    areaLng: number | null;
  };
  how: How | null;
  people: string[] | null;
  requests: { id: string; name: string }[] | null;
  talk:
    | { id: string; name: string; mine: boolean; text: string; at: string }[]
    | null;
  canJoin: boolean;
  asksHow: boolean;
  asksMeeting: boolean;
  met: boolean | null;
};
export const ways = ["look", "photo", "telegram", "whatsapp", "link"] as const;
export type Way = (typeof ways)[number];
export type Account = {
  name: string | null;
  email: string;
  experienced: boolean;
  busyWith: string | null;
};
export type LegalCode = "terms" | "data";
export type Consent = { code: LegalCode; version: number };
export type Me = {
  account: Account | null;
  /** Documents without which the person can only read. */
  mustAccept: Consent[];
  providers: ("google" | "apple" | "email")[];
  demo: boolean;
};

function rec(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new TypeError("Object expected");
  return v as Record<string, unknown>;
}
function str(v: unknown): string {
  if (typeof v !== "string") throw new TypeError("Text expected");
  return v;
}
function num(v: unknown): number {
  if (typeof v !== "number") throw new TypeError("Number expected");
  return v;
}
function list<T>(v: unknown, read: (item: unknown) => T): T[] {
  if (!Array.isArray(v)) throw new TypeError("List expected");
  return v.map(read);
}
const maybe = <T>(v: unknown, read: (item: unknown) => T) =>
  v === null || v === undefined ? null : read(v);
const one =
  <T extends string>(...all: readonly T[]) =>
  (v: unknown): T => {
    const found = all.find((item) => item === v);
    if (found === undefined) throw new TypeError("Unexpected value");
    return found;
  };

export function parseCard(raw: unknown): EventCard {
  const v = rec(raw);
  const photo = maybe(v.photo, str);
  if (photo !== null && !photo.startsWith("/api/"))
    throw new TypeError("Foreign photo");
  return {
    id: str(v.id),
    kind: str(v.kind),
    title: str(v.title),
    date: str(v.date),
    time: str(v.time),
    phase: one("upcoming", "running", "past")(v.phase),
    status: one("review", "published", "rejected", "cancelled")(v.status),
    area: str(v.area),
    picture: str(v.picture),
    photo,
    going: num(v.going),
    comments: num(v.comments),
    likes: num(v.likes),
    approve: v.approve === true,
    mine: v.mine === true,
    joined: maybe(v.joined, one("going", "asked", "declined")),
    liked: v.liked === true,
  };
}

export function parseSpots(raw: unknown): Spot[] {
  const items = rec(raw).items;
  if (!Array.isArray(items)) throw new TypeError("List expected");
  return items.map((item) => {
    const v = rec(item);
    const kind = str(v.kind);
    if (kind !== "street" && kind !== "house" && kind !== "place")
      throw new TypeError("Unknown kind of a place");
    return {
      kind,
      name: str(v.name),
      detail: maybe(v.detail, str),
      lat: num(v.lat),
      lng: num(v.lng),
      exact: v.exact === true,
    };
  });
}
export function parsePointName(raw: unknown) {
  const v = rec(raw);
  return { name: maybe(v.name, str), exact: v.exact === true };
}

export function parsePost(raw: unknown): EventPost {
  const v = rec(raw);
  const city = rec(v.city);
  const author = rec(v.author);
  const place = rec(v.place);
  return {
    card: parseCard(v.card),
    city: { slug: str(city.slug), name: str(city.name) },
    about: str(v.about),
    author: { name: maybe(author.name, str), meetings: num(author.meetings) },
    place: {
      name: maybe(place.name, str),
      lat: maybe(place.lat, num),
      lng: maybe(place.lng, num),
      areaLat: maybe(place.areaLat, num),
      areaLng: maybe(place.areaLng, num),
    },
    how: maybe(v.how, (item) => {
      const how = rec(item);
      return {
        kind: one(...ways)(how.kind),
        value: maybe(how.value, str),
        photo: maybe(how.photo, str),
      };
    }),
    people: maybe(v.people, (item) => list(item, str)),
    requests: maybe(v.requests, (item) =>
      list(item, (raw) => {
        const person = rec(raw);
        return { id: str(person.id), name: str(person.name) };
      }),
    ),
    talk: maybe(v.talk, (item) =>
      list(item, (raw) => {
        const c = rec(raw);
        return {
          id: str(c.id),
          name: str(c.name),
          mine: c.mine === true,
          text: str(c.text),
          at: str(c.at),
        };
      }),
    ),
    canJoin: v.canJoin === true,
    asksHow: v.asksHow === true,
    asksMeeting: v.asksMeeting === true,
    met: typeof v.met === "boolean" ? v.met : null,
  };
}

export function parseCity(raw: unknown) {
  const v = rec(raw);
  return { events: list(v.events, parseCard), yours: list(v.yours, parseCard) };
}
export type CityEvents = ReturnType<typeof parseCity>;

export function parseMe(raw: unknown): Me {
  const v = rec(raw);
  return {
    account: maybe(v.account, (item) => {
      const a = rec(item);
      return {
        name: maybe(a.name, str),
        email: str(a.email),
        experienced: a.experienced === true,
        busyWith: maybe(a.busyWith, str),
      };
    }),
    mustAccept: list(v.mustAccept, (item) => {
      const consent = rec(item);
      return {
        code: one("terms", "data")(consent.code),
        version: num(consent.version),
      };
    }),
    providers: list(v.providers, one("google", "apple", "email")),
    demo: v.demo === true,
  };
}
/** Has signed in, told a name and accepted the documents: may do more than read. */
export const isMember = (me: Me | null) =>
  !!me?.account?.name && !me.mustAccept.length;
/** The server asks to go through the sign-in or to finish it. */
export const asksToSignIn = (reason: string | null) =>
  reason === "sign_in_required" ||
  reason === "name_required" ||
  reason === "consent_required";

// ---- time of the city

const dayMs = 864e5;
export function cityNow(zone: string, now: Date) {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(now);
  const [h = 0, m = 0] = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(now)
    .split(":")
    .map(Number);
  return { date, minutes: h * 60 + m };
}
export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10);
export const daysFrom = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / dayMs);

/** The first minute of the day an event can start at. More than 1439: not on this day. */
export function earliest(
  now: { date: string; minutes: number },
  date: string,
  lead: number,
) {
  return Math.max(0, now.minutes + lead - daysFrom(now.date, date) * 1440);
}

/** 18:30, 18.30, 1830 and 18 are the same as people type them. */
export function readTime(text: string) {
  const found = /^(\d{1,2})(?:[:.\s-]?(\d{2}))?$/.exec(text.trim());
  if (!found) return null;
  const h = Number(found[1]);
  const m = Number(found[2] ?? 0);
  return h < 24 && m < 60 ? h * 60 + m : null;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export function dayText(
  locale: Locale,
  date: string,
  options: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" })
    .format(new Date(date))
    .replace(/\.$/, "");
}
/** Today is known only where the clock of the city is. */
export function whenText(
  locale: Locale,
  words: { today: string; tomorrow: string },
  date: string,
  time: string,
  today: string | null,
  long = false,
) {
  const ahead = today === null ? null : daysFrom(today, date);
  const near =
    ahead === 0 ? words.today : ahead === 1 ? words.tomorrow : undefined;
  if (!long && near) return near + ", " + time;
  const day = dayText(locale, date, {
    day: "numeric",
    month: long ? "long" : "short",
  });
  const name =
    near ?? dayText(locale, date, { weekday: long ? "long" : "short" });
  return capital(name) + ", " + day + ", " + time;
}

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (whole, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : whole,
  );

/** Works on a phone that opens the site of a computer over http, unlike crypto.randomUUID. */
export function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = ((b[6] ?? 0) & 15) | 64;
  b[8] = ((b[8] ?? 0) & 63) | 128;
  const hex = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}
