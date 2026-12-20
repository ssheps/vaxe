import { web } from "./catalog.ts";
export const languages = {
  ru: web.ru.languageName,
  en: web.en.languageName,
  vi: web.vi.languageName,
};
export type Locale = keyof typeof languages;
export const cookieName = "vaxe-locale";
export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && Object.hasOwn(languages, value);
}
export function parseLocale(value: unknown): Locale {
  return isLocale(value) ? value : "ru";
}
const ru = web.ru;
export const messages = web;
export function label(locale: Locale, code: string) {
  const labels: Record<string, string> = messages[locale].labels;
  return Object.hasOwn(labels, code) ? (labels[code] ?? code) : code;
}
export function legacyCode(value: string) {
  return (
    Object.entries(ru.labels).find(([, name]) => name === value)?.[0] ?? value
  );
}
export const timeCodes = ["today", "morning", "afternoon", "weekend"] as const;
