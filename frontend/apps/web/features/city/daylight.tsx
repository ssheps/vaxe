import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { useLanguage } from "../../i18n/language";
import { MoonFace, SunFace, MoonSmile } from "./sun-faces";
import { clockText, minutesIn, type Daylight, type SunDay } from "./sun-model";

const clock = (tick: () => void) => {
  const timer = setInterval(tick, 10000);
  return () => clearInterval(timer);
};
/** The page is drawn on the server with its time and goes on with the guest's. */
export function useCityMinutes(zone: string, opened = 0) {
  const now = useCallback(() => minutesIn(zone, new Date()), [zone]);
  return useSyncExternalStore(clock, now, () => opened);
}

/** How much light the city has left. */
export function DaylightStrip({
  sun,
  light,
  minutes,
}: {
  sun: SunDay | null;
  light: Daylight;
  minutes: number;
}) {
  const text = useLanguage().t.sun;
  const [smiling, smile] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const { phase, left, progress } = light;
  const dark = ["night", "predawn", "evening"].includes(phase);

  function span() {
    const hours = Math.floor(left / 60);
    return [
      hours && hours + " " + text.hours,
      (left % 60 || !hours) && (left % 60) + " " + text.minutes,
    ]
      .filter(Boolean)
      .join(" ");
  }
  function headline() {
    if (!sun) return "";
    if (sun.status !== "normal")
      return sun.status === "polar_day" ? text.polarDay : text.polarNight;
    if (phase === "predawn") return text.toRise.replace("{time}", span());
    if (phase === "sunrise" || phase === "golden")
      return text.soft.replace("{time}", span());
    if (phase === "late") return text.lightLeft.replace("{time}", span());
    if (phase === "day")
      return text.lightUntil.replace("{time}", clockText(sun.sunset));
    return sun.dusk !== null && minutes >= sun.sunset && minutes < sun.dusk
      ? text.duskUntil.replace("{time}", clockText(sun.dusk))
      : text.sunriseAt.replace("{time}", clockText(sun.sunrise));
  }
  const title = headline();
  return (
    <div
      className="daylight"
      data-smiling={smiling || undefined}
      onPointerEnter={() => {
        clearTimeout(timer.current);
        smile(true);
      }}
      // A finger leaves at once, so the smile stays for a moment.
      onPointerLeave={(e) => {
        timer.current = setTimeout(
          () => smile(false),
          e.pointerType === "mouse" ? 0 : 2500,
        );
      }}
    >
      {sun && (
        <span className={dark ? "sky moon" : "sky sun"} aria-hidden="true">
          {dark ? (
            <span className="face">
              <MoonFace />
              <MoonSmile />
            </span>
          ) : (
            <SunFace />
          )}
        </span>
      )}
      <div>
        {title && <strong>{title}</strong>}
        {sun?.status === "normal" && !dark && (
          <span
            className="daylight-bar"
            style={{ "--at": progress * 100 + "%" } as CSSProperties}
          />
        )}
        <small>{text.now.replace("{time}", clockText(minutes))}</small>
      </div>
    </div>
  );
}
