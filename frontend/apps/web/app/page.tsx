import "../features/city/city.css";
import { cookies } from "next/headers";
import { LocationEntry } from "../features/city/location-entry";
import { keptCookie } from "../features/city/kept-city";
import { parseKept } from "../features/city/locations";
import { minutesIn } from "../features/city/sun-model";
import { MeProvider } from "../features/events/use-me";
import { DemoTray } from "../features/demo/tray";
import { DebugLoader } from "../features/debug/debug-loader";

export default async function Home() {
  // Reading a cookie makes the page new for every request, and so is VAXE_DEBUG:
  // the same build serves all environments.
  const kept = parseKept((await cookies()).get(keptCookie)?.value);
  const opening = kept && {
    ...kept,
    minutes: minutesIn(kept.city.timeZone, new Date()),
  };
  const page = (
    <div className="city-preview">
      <MeProvider>
        <LocationEntry opening={opening} />
        <DemoTray />
      </MeProvider>
    </div>
  );
  return process.env.VAXE_DEBUG === "1" ? (
    <DebugLoader>{page}</DebugLoader>
  ) : (
    page
  );
}
