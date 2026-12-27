import { useEffect, useState } from "react";
import type { Locale } from "../../i18n/messages";
import { findPlaces } from "./api";
import type { Spot } from "./city-map";

/** Answers of the server for the words a person has stopped typing. Null while they are on the way. */
export function usePlaces(locale: Locale, city: string, text: string) {
  const asked = text.trim().length > 1 ? text.trim() : "";
  const [answer, set] = useState<{ asked: string; spots: Spot[] }>({
    asked: "",
    spots: [],
  });
  useEffect(() => {
    if (!asked) return;
    let gone = false;
    const timer = setTimeout(() => {
      findPlaces(locale, city, asked).then(
        (spots) => !gone && set({ asked, spots }),
        // The map and the known places still work without the search.
        () => !gone && set({ asked, spots: [] }),
      );
    }, 250);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [locale, city, asked]);
  if (!asked) return { spots: [], done: true };
  // The old answer stays under the fingers until the new one comes.
  return { spots: answer.spots, done: answer.asked === asked };
}
