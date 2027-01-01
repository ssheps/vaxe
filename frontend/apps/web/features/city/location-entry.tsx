"use client";
import { useEffect, useState } from "react";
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
import { keep, type Opening } from "./kept-city";
import { useLocation } from "./use-location";
import { CityPicker } from "./city-picker";
import { FarAway } from "./far-away";
import { CityHero, Hero } from "./city-hero";
import { EventsBelow, EventsProvider } from "../events/city-events";
import { AccountButton } from "../events/account";
import { FirstNote } from "./first-note";
import { CityRequest } from "./city-request";
import { useNotes } from "./use-notes";

export function LocationEntry({ opening }: { opening: Opening | null }) {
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
        <LocationBody opening={opening} />
      </HeaderTarget.Provider>
    </>
  );
}
function LocationBody({ opening }: { opening: Opening | null }) {
  const { t } = useLanguage();
  const {
    city,
    outside,
    pretended,
    reset,
    drop,
    state,
    options,
    choose,
    locate,
    retry,
  } = useLocation(opening);
  const pending = state === "loading" || state === "busy";
  if (city)
    return (
      <CityContext.Provider value={{ city, reset }}>
        {outside && (
          <div className="wrap far-top">
            <p className="far-note" role="status">
              {t.far.last.replace("{city}", city.name)}
            </p>
          </div>
        )}
        <ActiveCity
          key={city.id}
          city={city}
          pretended={pretended}
          opening={opening?.city.id === city.id ? opening : null}
          reset={reset}
          drop={drop}
        />
      </CityContext.Provider>
    );
  const picker = (
    <HeaderControls>
      <LanguagePicker />
    </HeaderControls>
  );
  if (outside)
    return (
      <>
        {picker}
        <main className="wrap geo-entry">
          <FarAway
            options={options}
            nearest={outside}
            busy={state === "busy"}
            failed={
              state === "failure" ||
              state === "unavailable" ||
              state === "decline"
                ? t.place[state]
                : ""
            }
            choose={choose}
            locate={locate}
          />
        </main>
      </>
    );
  return (
    <>
      {picker}
      <main className="wrap geo-entry">
        <Hero>
          <div className="place-choice">
            <h1>{t.place.choose}</h1>
            <div className="geo-actions">
              <CityPicker options={options} busy={pending} choose={choose} />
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
          </div>
        </Hero>
      </main>
    </>
  );
}

function ActiveCity({
  city,
  pretended,
  opening,
  reset,
  drop,
}: {
  city: City;
  pretended: boolean;
  opening: Opening | null;
  reset: () => void;
  drop: () => void;
}) {
  const { t, locale } = useLanguage();
  const feed = useNotes(locale, city.slug, drop, opening?.quiet);
  const kept = JSON.stringify({ city, quiet: feed.content === "empty" });
  useEffect(() => {
    if (!pretended) keep(JSON.parse(kept));
  }, [pretended, kept]);
  const waiting = feed.content === "unknown";
  // Kept in memory only.
  const [email, register] = useState("");
  if (feed.content === "notes") return <CityPreview city={city} feed={feed} />;
  // Google and Apple send the person back to a new page, which must know the city.
  const leaving = () => keep(JSON.parse(kept));
  return (
    <EventsProvider city={city} unavailable={drop} leaving={leaving}>
      <HeaderControls>
        <button className="location" onClick={reset}>
          <MapPin />
          {city.name}
          <ChevronDown />
        </button>
        <LanguagePicker />
        <AccountButton leaving={leaving} />
      </HeaderControls>
      <main className="wrap geo-entry">
        <p className="visually-hidden" role="status">
          {waiting ? t.loading : ""}
        </p>
        <CityHero city={city} opened={opening?.minutes} waiting={waiting} />
        {!waiting && <EventsBelow />}
        {!waiting && (
          <div className="first-steps">
            <FirstNote email={email} register={register} />
            <CityRequest slug={city.slug} />
          </div>
        )}
      </main>
    </EventsProvider>
  );
}
