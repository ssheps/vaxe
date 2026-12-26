/** Minutes since the midnight that starts the local date. A late sunset can exceed 1440. */
export type SunDay =
  | {
      status: "normal";
      date: string;
      sunrise: number;
      sunset: number;
      dawn: number | null;
      dusk: number | null;
    }
  | { status: "polar_day" | "polar_night"; date: string };
function wallMinutes(value: unknown, date: string) {
  const parts =
    typeof value === "string" &&
    /^(\d{4}-\d\d-\d\d)T([01]\d|2[0-3]):([0-5]\d):[0-5]\d(?:Z|[+-]\d\d:\d\d)$/.exec(
      value,
    );
  if (!parts) return null;
  const days =
    (Date.parse(parts[1] + "T00:00Z") - Date.parse(date + "T00:00Z")) / 864e5;
  return Math.abs(days) <= 1
    ? days * 1440 + Number(parts[2]) * 60 + Number(parts[3])
    : null;
}

/** The sun is an extra: anything unexpected hides it and never blocks the city. */
export function parseSun(raw: unknown): SunDay | null {
  if (!raw || typeof raw !== "object") return null;
  const { date, status, sunrise, sunset, dawn, dusk } = raw as Record<
    string,
    unknown
  >;
  if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date)) return null;
  if (status === "polar_day" || status === "polar_night")
    return { status, date };
  const rise = wallMinutes(sunrise, date);
  const set = wallMinutes(sunset, date);
  return status === "normal" && rise !== null && set !== null && rise < set
    ? {
        status,
        date,
        sunrise: rise,
        sunset: set,
        dawn: wallMinutes(dawn, date),
        dusk: wallMinutes(dusk, date),
      }
    : null;
}

/** The same day after it was kept as JSON. */
export function readSun(raw: unknown): SunDay | null {
  if (!raw || typeof raw !== "object") return null;
  const { date, status, sunrise, sunset, dawn, dusk } = raw as Record<
    string,
    unknown
  >;
  if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date)) return null;
  if (status === "polar_day" || status === "polar_night")
    return { status, date };
  const minute = (v: unknown): v is number =>
    typeof v === "number" && Number.isInteger(v) && Math.abs(v) <= 2880;
  const edge = (v: unknown): v is number | null => v === null || minute(v);
  return status === "normal" &&
    minute(sunrise) &&
    minute(sunset) &&
    sunrise < sunset &&
    edge(dawn) &&
    edge(dusk)
    ? { status, date, sunrise, sunset, dawn, dusk }
    : null;
}

export function minutesIn(zone: string, at: Date) {
  const [hour = 0, minute = 0] = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(at)
    .split(":")
    .map(Number);
  return hour * 60 + minute;
}

export function clockText(minutes: number) {
  const day = ((minutes % 1440) + 1440) % 1440;
  const pad = (n: number) => String(n).padStart(2, "0");
  return pad(Math.floor(day / 60)) + ":" + pad(day % 60);
}

/** "sunrise" and "golden" are the soft light after sunrise and before sunset. */
export type Phase =
  "night" | "predawn" | "sunrise" | "day" | "late" | "golden" | "evening";
export type Daylight = { phase: Phase; left: number; progress: number };
const isNight = (clock: number) => clock < 300 || clock >= 1380;

export function daylight(sun: SunDay | null, clock: number): Daylight {
  const at = (phase: Phase, left = 0, progress = 0) => ({
    phase,
    left,
    progress,
  });
  if (!sun) return at(isNight(clock) ? "night" : "day");
  if (sun.status !== "normal")
    return at(sun.status === "polar_day" ? "day" : "evening");
  const { sunrise, sunset, dawn } = sun;
  // Past midnight, the sun of a northern summer evening may still be up.
  const now = clock < sunrise && clock + 1440 < sunset ? clock + 1440 : clock;
  if (now < sunrise || now >= sunset) {
    if (now < sunrise && sunrise - now <= 60)
      return at("predawn", sunrise - now);
    return at(clock >= 720 && !isNight(clock) ? "evening" : "night");
  }
  const progress = (now - sunrise) / (sunset - sunrise);
  // The sun climbs to 6° in about 1.3 of the time it takes to rise from civil dawn.
  const soft = Math.min(
    dawn === null ? 60 : Math.round((sunrise - dawn) * 1.3),
    (sunset - sunrise) / 4,
    90,
  );
  const left = sunset - now;
  if (left <= soft) return at("golden", left, progress);
  if (now < sunrise + soft)
    return at("sunrise", Math.ceil(sunrise + soft - now), progress);
  return at(left <= 120 ? "late" : "day", left, progress);
}
