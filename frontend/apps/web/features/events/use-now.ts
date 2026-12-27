import { useCallback, useSyncExternalStore } from "react";
import { cityNow } from "./model";

const tick = (refresh: () => void) => {
  const timer = setInterval(refresh, 10000);
  return () => clearInterval(timer);
};
/** The date and the minute of the city. Null while the server draws the page. */
export function useNow(zone: string) {
  const read = useCallback(() => {
    const { date, minutes } = cityNow(zone, new Date());
    return date + " " + minutes;
  }, [zone]);
  const now = useSyncExternalStore(tick, read, () => "");
  const [date = "", minutes = ""] = now.split(" ");
  return date ? { date, minutes: Number(minutes) } : null;
}
export type Now = { date: string; minutes: number };
