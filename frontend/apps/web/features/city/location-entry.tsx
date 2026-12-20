"use client";
import { useEffect, useState } from "react";
import { LocateFixed, MapPin, ChevronDown, Clock3 } from "lucide-react";
import { useLanguage, CityContext } from "../../i18n/language";
import {
  LanguagePicker,
  Logo,
  HeaderControls,
  HeaderTarget,
} from "./city-header";
import { CityPreview } from "./city-preview";
import type { City } from "./locations";
import { useLocation } from "./use-location";
import { WalkPlan } from "./walk-plan";
import { useNotes } from "./use-notes";

function LocalTime({ zone }: { zone: string }) {
  const [now, set] = useState<Date | null>(null);
  const { locale } = useLanguage();
  useEffect(() => {
    const tick = () => set(new Date());
    const start = setTimeout(tick, 0);
    const timer = setInterval(tick, 15000);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
    };
  }, []);
  return now ? (
    <span className="geo-clock">
      <Clock3 size={16} />
      {new Intl.DateTimeFormat(locale, {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: zone,
      }).format(now)}
    </span>
  ) : null;
}
export function LocationEntry() {
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  return (
    <>
      <header>
        <div className="wrap bar">
          <Logo />
          <div className="city-controls" ref={setTarget} />
        </div>
      </header>
      <HeaderTarget.Provider value={target}>
        <LocationBody />
      </HeaderTarget.Provider>
    </>
  );
}
function LocationBody() {
  const { t } = useLanguage();
  const { city, reset, state, options, choose, locate, retry } = useLocation();
  if (city)
    return (
      <CityContext.Provider value={{ city, reset }}>
        <ActiveCity key={city.id} city={city} reset={reset} />
      </CityContext.Provider>
    );
  return (
    <>
      <HeaderControls>
        <LanguagePicker />
      </HeaderControls>
      <main className="wrap geo-entry">
        <section className="place-choice">
          <h1>{t.place.choose}</h1>
          <div className="geo-actions">
            <label className="picker">
              <MapPin />
              <select
                aria-label={t.place.choose}
                value=""
                disabled={!options.length}
                onChange={(e) => choose(Number(e.target.value))}
              >
                <option value="" disabled>
                  {t.place.choose}
                </option>
                {options.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.country}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
            <button
              className="primary"
              onClick={locate}
              disabled={state === "busy"}
            >
              <LocateFixed />
              {t.place.locate}
            </button>
          </div>
          <div role="status">
            {state === "busy"
              ? t.place.loading
              : state === "choose"
                ? ""
                : t.place[state]}
          </div>
          {state === "failure" && (
            <button className="soft" onClick={retry}>
              {t.retry}
            </button>
          )}
        </section>
        <WalkPlan />
      </main>
    </>
  );
}

function ActiveCity({ city, reset }: { city: City; reset: () => void }) {
  const { t, locale } = useLanguage();
  const feed = useNotes(locale, city.slug, reset);
  if (feed.status === "ready" && feed.notes.length === 0)
    return (
      <>
        <HeaderControls>
          <button className="location" onClick={reset}>
            <MapPin />
            {city.name}
            <ChevronDown />
          </button>
          <LanguagePicker />
        </HeaderControls>
        <main className="wrap geo-entry">
          <div className="place-heading">
            <h1>{city.name}</h1>
            <LocalTime zone={city.timeZone} />
          </div>
          <WalkPlan asset={city.asset} />
          <p role="status">{t.empty}</p>
        </main>
      </>
    );
  return <CityPreview city={city} feed={feed} />;
}
