import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import type { Place as Named } from "../city/city-config";
import { namePoint } from "./api";
import {
  join,
  known,
  roughly,
  stillAbout,
  type Bounds,
  type Place,
  type Spot,
} from "./city-map";
import { Trouble } from "./dialog";
import { MapView } from "./map-view";
import { fill } from "./model";
import { usePlaces } from "./use-places";

type Chosen = { place: string; lat: number | null; lng: number | null };

/** An address with hints and a point on the map. Each of them can come first. */
export function Where({
  slug,
  places,
  bounds,
  value,
  set,
  trouble,
}: {
  slug: string;
  places: Named[];
  bounds: Bounds | null;
  value: Chosen;
  set: (chosen: Chosen) => void;
  trouble: string | null;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const list = useId();
  const frame = useRef<HTMLElement>(null);
  const [typed, type] = useState("");
  const [active, activate] = useState(-1);
  /** How the point got its name. Words of the person are never replaced. */
  const [origin, setOrigin] = useState<"typed" | "spot" | "near" | "map">(
    value.place ? "typed" : "map",
  );
  const [near, setNear] = useState(false);
  /** The last chosen name: the text may add a floor to it. */
  const [name, setName] = useState(value.place);
  /** Grows with every change: a late name of an old point is of no use. */
  const change = useRef(0);
  const { spots, done } = usePlaces(locale, slug, typed);
  const found = typed.trim() ? join(known(typed, places), spots) : [];
  const pin =
    value.lat !== null && value.lng !== null
      ? { lat: value.lat, lng: value.lng }
      : null;

  function close() {
    type("");
    activate(-1);
  }
  function choose(spot: Named, exact = true) {
    close();
    change.current++;
    setOrigin(exact ? "spot" : "near");
    setNear(!exact);
    setName(spot.name);
    set({ place: spot.name, lat: spot.lat, lng: spot.lng });
    // On a phone the button of the form would cover the pin.
    frame.current
      ?.querySelector(".ev-map")
      ?.scrollIntoView({ block: "nearest" });
  }
  function write(text: string) {
    type(text);
    change.current++;
    activate(-1);
    setNear(false);
    // A point put by hand is certain. A point of another address would send people there.
    const keep = origin === "map" || stillAbout(text, name);
    if (!keep || !pin) setOrigin("typed");
    set(
      keep
        ? { place: text, lat: value.lat, lng: value.lng }
        : { place: text, lat: null, lng: null },
    );
  }
  async function drop(at: Place) {
    close();
    setNear(false);
    const mine = ++change.current;
    // The words written before the point, or the house whose pin is only corrected.
    const own =
      (origin === "typed" || origin === "near") && value.place.trim()
        ? value.place
        : value.place !== name && pin
          ? value.place
          : null;
    setOrigin("map");
    if (own) {
      setName(own);
      return set({ place: own, ...at });
    }
    set({ place: e.point, ...at });
    setName(e.point);
    const under = await namePoint(locale, slug, at).catch(() => null);
    if (!under?.name || mine !== change.current) return;
    const words = under.exact ? under.name : fill(e.near, { name: under.name });
    setName(words);
    set({ place: words, ...at });
  }
  function keys(event: KeyboardEvent) {
    if (!found.length) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      activate((i) => (i + step + found.length) % found.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const spot = found[Math.max(active, 0)];
      if (spot) choose(spot, spot.exact);
    } else if (event.key === "Escape") {
      // Closes the hints, not the whole form.
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }
  const kinds: Record<Spot["kind"], string | null> = {
    street: e.street,
    house: null,
    place: null,
  };
  const note = near
    ? e.whereNear
    : !pin && typed.trim().length > 2 && done && !found.length
      ? e.whereNone
      : value.place.trim() && !pin && !found.length
        ? e.whereNoPoint
        : pin
          ? e.whereNote
          : e.whereHow;
  return (
    <section className="ev-where" aria-labelledby="ev-where" ref={frame}>
      <h3 id="ev-where">{e.where}</h3>
      <div className="ev-where-text">
        <div
          className="ev-search"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) close();
          }}
        >
          <Search />
          <input
            className="ev-field"
            role="combobox"
            aria-label={e.place}
            aria-expanded={found.length > 0}
            aria-controls={list}
            aria-autocomplete="list"
            aria-activedescendant={active < 0 ? undefined : list + active}
            placeholder={e.search}
            autoComplete="off"
            maxLength={80}
            value={value.place}
            aria-invalid={!!trouble}
            aria-describedby="where-error"
            onChange={(event) => write(event.target.value)}
            onKeyDown={keys}
          />
          {found.length > 0 && (
            <ul id={list} role="listbox" aria-label={e.place}>
              {found.map((spot, i) => {
                const detail = spot.detail ?? kinds[spot.kind];
                return (
                  <li
                    key={[spot.kind, spot.name, spot.lat, spot.lng].join()}
                    id={list + i}
                    role="option"
                    aria-selected={i === active}
                    // The field keeps the focus, so the list does not close before the click.
                    onPointerDown={(event) => event.preventDefault()}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) => {
                      // The keyboard of a phone leaves and shows the map.
                      event.currentTarget
                        .closest(".ev-search")
                        ?.querySelector("input")
                        ?.blur();
                      choose(spot, spot.exact);
                    }}
                  >
                    {spot.name}
                    {(detail || !spot.exact) && (
                      <small>{spot.exact ? detail : e.roughly}</small>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <Trouble id="where-error" text={trouble} />
        {places.length > 0 && (
          <div className="ev-chips">
            {places.slice(0, 3).map((place) => (
              <button
                key={place.name}
                type="button"
                aria-pressed={!!pin && value.place === place.name}
                onClick={() => choose(place)}
              >
                {place.name}
              </button>
            ))}
          </div>
        )}
        <p className="ev-note" role="status">
          {note}
        </p>
      </div>
      {bounds && (
        <MapView
          key={slug}
          bounds={bounds}
          pin={pin}
          area={pin && roughly(pin)}
          start={places[0]}
          pick={(at) => void drop(at)}
          wrong={!!trouble}
        />
      )}
    </section>
  );
}
