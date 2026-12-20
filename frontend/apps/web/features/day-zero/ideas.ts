import { day_zero } from "../../i18n/catalog.ts";
import type { Locale } from "../../i18n/messages";
import type { PlanId } from "./model";

const lengths = {
  photo: [5, 5, 5],
  coffee: [10, 20, 15],
  walk: [40, 30, 50],
} as const;
function plan(locale: Locale, id: PlanId) {
  const { steps, ...copy } = day_zero[locale].ideas[id];
  const parts = lengths[id].map((minutes, index): [number, string, string] => {
    const step = steps[index];
    if (!step) throw new Error("Missing step");
    return [minutes, step[1], step[2]];
  });
  return { ...copy, steps: parts };
}
function plans(locale: Locale) {
  return {
    photo: plan(locale, "photo"),
    coffee: plan(locale, "coffee"),
    walk: plan(locale, "walk"),
  };
}
export const ideas = { ru: plans("ru"), en: plans("en"), vi: plans("vi") };
function phrase(tag: keyof typeof day_zero.ru.phrases, art: string) {
  return {
    tag,
    art,
    ru: day_zero.ru.phrases[tag],
    en: day_zero.en.phrases[tag],
    vi: day_zero.vi.phrases[tag],
  };
}
export const phrases = [
  phrase("coffee", "coffee"),
  phrase("sport", "ping"),
  phrase("trips", "scooter"),
];
