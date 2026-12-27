import type { SunDay } from "./sun-model.ts";

/** Minutes of the day. "dawn" is the moment the sky of this city starts to light up. */
export function usualTime(time: string, sun: SunDay | null) {
  if (time !== "dawn")
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  if (sun?.status !== "normal") return 330;
  return Math.floor((sun.dawn ?? sun.sunrise - 30) / 5) * 5;
}

/** The next weekend day that leaves time for a reply. */
export function firstDay(today: string) {
  for (let ahead = 2; ; ahead++) {
    const day = new Date(Date.parse(today) + ahead * 864e5);
    if (day.getUTCDay() % 6 === 0) return day.toISOString().slice(0, 10);
  }
}

export function lightAt(sun: SunDay | null, at: number) {
  if (sun?.status !== "normal") return null;
  if (at >= sun.sunrise && at < sun.sunset) return "bright";
  if (at < sun.sunrise) return at >= (sun.dawn ?? 0) ? "dusk" : "early";
  return at < (sun.dusk ?? 1440) ? "dusk" : "dark";
}
