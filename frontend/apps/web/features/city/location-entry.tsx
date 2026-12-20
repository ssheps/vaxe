"use client";
import { useState, useSyncExternalStore } from "react";
import { LocateFixed, MapPin, ChevronDown } from "lucide-react";
import { useLanguage, CityContext } from "../../i18n/language";
import {
  LanguagePicker,
  Logo,
  HeaderControls,
  HeaderTarget,
} from "./city-header";
import { CityPreview } from "./city-preview";
import type { City } from "./locations";
import { hasStoredCity, useLocation } from "./use-location";
import { WalkPlan } from "./walk-plan";
import { CityRequest } from "./city-request";
import { useNotes } from "./use-notes";

const never = () => () => {};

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
  const returning = useSyncExternalStore(never, hasStoredCity, () => false);
  const pending = state === "loading" || state === "busy";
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
        {returning && state === "loading" ? (
          <>
            <p className="visually-hidden" role="status">
              {t.loading}
            </p>
            <WalkPlan main waiting />
          </>
        ) : (
          <>
            <section className="place-choice">
              <h1>{t.place.choose}</h1>
              <div className="geo-actions">
                <label className="picker" aria-busy={pending}>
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
              <div
                role="status"
                className={pending ? "visually-hidden" : undefined}
              >
                {pending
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
          </>
        )}
      </main>
    </>
  );
}

function ActiveCity({ city, reset }: { city: City; reset: () => void }) {
  const { t, locale } = useLanguage();
  const feed = useNotes(locale, city.slug, reset);
  const waiting = feed.content === "unknown";
  if (feed.content === "notes") return <CityPreview city={city} feed={feed} />;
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
        <p className="visually-hidden" role="status">
          {waiting ? t.loading : ""}
        </p>
        <WalkPlan city={city} main waiting={waiting} />
        {!waiting && <CityRequest slug={city.slug} />}
      </main>
    </>
  );
}
