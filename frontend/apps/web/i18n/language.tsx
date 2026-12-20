"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { cookieName, messages, label, type Locale } from "./messages";

import type { City } from "../features/city/locations";
export const CityContext = createContext<{
  city: City;
  reset: () => void;
} | null>(null);
const LanguageContext = createContext<{
  locale: Locale;
  change: (next: Locale) => void;
} | null>(null);

export function LanguageProvider({
  initial,
  children,
}: {
  initial: Locale;
  children: ReactNode;
}) {
  const [locale, setLocale] = useState(initial);
  function change(next: Locale) {
    setLocale(next);
    document.documentElement.lang = next;
    document.title = messages[next].city + " · vaxe";
    try {
      document.cookie =
        cookieName + "=" + next + "; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch {
      // Cookie access can be disabled. Keep the choice for this session.
    }
  }
  return (
    <LanguageContext.Provider value={{ locale, change }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const place = useContext(CityContext);
  const context = useContext(LanguageContext);
  if (!context) throw new Error("Missing LanguageProvider");
  return {
    ...context,
    place,
    t: place ? cityText(context.locale, place.city) : messages[context.locale],
    translate: (code: string) => label(context.locale, code),
  };
}

function cityText(locale: Locale, city: City) {
  const t = messages[locale];
  const generic = city.slug !== "nha-trang";
  return {
    ...t,
    city: city.name,
    country: city.name + ", " + city.country,
    locationInfo: t.place.info,
    ...(generic
      ? {
          quiet: t.place.quiet,
          pulse: t.place.pulse,
          credit: city.name + " · vaxe",
          example: t.place.ideas,
        }
      : {}),
  };
}
