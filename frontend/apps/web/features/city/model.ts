import {
  legacyCode,
  label,
  isLocale,
  type Locale,
} from "../../i18n/messages.ts";
export type Note = {
  locale: Locale;
  id: string;
  title: string;
  tags: [string, ...string[]];
  paragraphs: [string, ...string[]];
  idea: string;
  illustration: "coffee" | "ping" | "scooter" | "neutral";
};
export type Gathering = {
  id: string;
  title: string;
  when: string;
  tag: string;
};
export const radii = [3, 10, 30] as const;
export type Demo = {
  member: boolean;
  saved: string[];
  radius: (typeof radii)[number];
  plans: Gathering[];
};
export const initial: Demo = { member: false, saved: [], radius: 3, plans: [] };
export type Filters = { filter: string; query: string; onlySaved: boolean };
export const clearFilters: Filters = {
  filter: "",
  query: "",
  onlySaved: false,
};

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new TypeError("Expected an object");
  return value as Record<string, unknown>;
}
function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new TypeError("Expected an array");
  return value;
}
function text(value: unknown): string {
  if (typeof value !== "string" || !value.trim())
    throw new TypeError("Expected non-empty text");
  return value;
}
function strings(value: unknown): [string, ...string[]] {
  const [first, ...rest] = list(value);
  return [text(first), ...rest.map(text)];
}
function unique<T extends { id: string }>(items: T[]): T[] {
  if (new Set(items.map((item) => item.id)).size !== items.length)
    throw new TypeError("Duplicate ID");
  return items;
}
export function parseNotes(payload: unknown): Note[] {
  return unique(
    list(record(payload).items).map((item): Note => {
      const n = record(item);
      const art = text(n.illustration);
      if (!isLocale(n.locale)) throw new TypeError("Unknown note language");
      return {
        id: text(n.id),
        locale: n.locale,
        title: text(n.title),
        idea: text(n.idea),
        tags: strings(n.tags),
        paragraphs: strings(n.paragraphs),
        illustration:
          art === "coffee" || art === "ping" || art === "scooter"
            ? art
            : "neutral",
      };
    }),
  );
}
export function parseDemo(raw: string | null): Demo {
  if (raw === null) return initial;
  const data = record(JSON.parse(raw));
  const { member, radius } = data;
  if (
    typeof member !== "boolean" ||
    (radius !== 3 && radius !== 10 && radius !== 30)
  )
    throw new TypeError("Invalid profile");
  const plans = list(data.plans).map((value, index) => {
    const plan = record(value);
    return {
      id: plan.id === undefined ? "legacy-" + index : text(plan.id),
      title: text(plan.title),
      when: legacyCode(text(plan.when)),
      tag: legacyCode(text(plan.tag)),
    };
  });
  return {
    member,
    radius,
    plans: unique(plans),
    saved: [...new Set(list(data.saved).map(text))],
  };
}
export function filterFeed(
  notes: Note[],
  demo: Demo,
  { filter, query, onlySaved }: Filters,
  locale: Locale = "ru",
) {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  const visible = notes.filter(
    (n) =>
      (!filter || n.tags.includes(filter)) &&
      (!onlySaved || demo.saved.includes(n.id)) &&
      [n.title, ...n.tags.map((code) => label(locale, code)), ...n.paragraphs]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  const plans = demo.plans.filter(
    (p) =>
      !onlySaved &&
      (!filter || p.tag === filter) &&
      (p.title + " " + label(locale, p.tag)).toLowerCase().includes(q),
  );
  return { visible, plans, q, isFiltered: Boolean(q || filter || onlySaved) };
}
