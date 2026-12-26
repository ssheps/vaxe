import {
  useCallback,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Play } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { debugMinutes, debugSun, useDebug } from "../debug/debug";
import { useLocalState } from "../use-local-state";
import { DaylightStrip, useCityMinutes } from "./daylight";
import { EventStarter } from "./event-starter";
import type { City } from "./locations";
import { Backdrop } from "./backdrop";
import { placeOf } from "./places";
import { Promenade } from "./promenade";
import { daylight, type Daylight } from "./sun-model";

const never = () => () => {};
/** The guest asked the browser to save traffic: the picture of the place is enough. */
const saving = () =>
  (navigator as { connection?: { saveData?: boolean } }).connection
    ?.saveData === true;

/** The scene of the main card. Without a city it knows nothing about the light. */
export function Hero({
  light,
  city,
  busy,
  still,
  children,
}: {
  light?: Daylight;
  city?: City;
  busy?: boolean;
  still?: boolean;
  children?: ReactNode;
}) {
  const lean = useSyncExternalStore(never, saving, () => false);
  const dark = !!light && ["night", "predawn", "evening"].includes(light.phase);
  const art = !light
    ? "/sketchbook.svg"
    : dark
      ? "/sketchbook-night.svg"
      : "/sketchbook-day.svg";
  const photo = city?.asset;
  const coast = !!light && !!city && hasPromenade(city);
  const place = coast ? placeOf(city.slug) : undefined;
  const Scene = light && place?.scenes[light.phase];
  return (
    <section
      className={"welcome geo-plan" + (children ? "" : " waiting")}
      data-light={light?.phase}
      data-place={place ? "" : undefined}
      data-busy={busy || undefined}
      data-still={still || undefined}
    >
      {coast ? (
        place && Scene ? (
          <Backdrop
            key={light.phase}
            name={city.slug + "-" + light.phase}
            blur={place.blurs[light.phase]}
            dark={dark}
          >
            {!lean && <Scene left={light.left} />}
          </Backdrop>
        ) : (
          <Promenade light={light} />
        )
      ) : (
        <div
          className="panorama"
          data-photo={photo ? "" : undefined}
          style={{
            backgroundImage: (photo ? `url(${photo}),` : "") + `url(${art})`,
          }}
        />
      )}
      <div className="intro">{children}</div>
    </section>
  );
}

/** A01 is a checked sea coast with a promenade. Other places never get an invented one. */
const hasPromenade = (city: City) => !city.asset && city.template === "A01";

export function CityHero({
  city: known,
  opened,
  waiting,
  email,
  register,
}: {
  city: City;
  opened?: number | undefined;
  waiting: boolean;
  email: string;
  register: (email: string) => void;
}) {
  const { t } = useLanguage();
  const debug = useDebug();
  const city = { ...known, sun: debugSun(debug, known.sun) };
  const minutes = debugMinutes(
    debug,
    city.sun,
    useCityMinutes(city.timeZone, opened),
  );
  const light = daylight(city.sun, minutes);
  const [busy, set] = useState(false);
  const onStep = useCallback((value: boolean) => set(value), []);
  const { value: still, save } = useLocalState(
    "vaxe.still-scene.v1",
    false,
    (raw) => raw === "true",
  );
  return (
    <Hero light={light} city={city} busy={busy} still={still}>
      {!waiting && (
        <>
          <DaylightStrip sun={city.sun} light={light} minutes={minutes} />
          <EventStarter
            city={city}
            phase={light.phase}
            email={email}
            register={register}
            still={still}
            onStep={onStep}
          />
          {hasPromenade(city) && (
            <button
              className="scene-pause"
              aria-label={still ? t.scene.play : t.scene.pause}
              onClick={() => save(!still)}
            >
              {still ? (
                <Play />
              ) : (
                <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path d="M8.5 6v12M15.5 6v12" />
                </svg>
              )}
            </button>
          )}
        </>
      )}
    </Hero>
  );
}
