import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useLanguage } from "../../i18n/language";
import { middle, type Bounds, type Place } from "./city-map";
import { openMap, type Engine } from "./map-engine";

/** A living map of the whole city. Without WebGL or the network its words stay. */
export function MapView({
  bounds,
  pin,
  area,
  pick,
  start,
  wrong,
}: {
  bounds: Bounds;
  pin: Place | null;
  area: Place | null;
  /** Lets a person put the pin. */
  pick?: (place: Place) => void;
  start?: Place | undefined;
  wrong?: boolean;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const box = useRef<HTMLDivElement>(null);
  const [engine, set] = useState<Engine | null>(null);
  const [state, turn] = useState<"loading" | "drawn" | "off">("loading");
  const picked = useEffectEvent((place: Place) => pick?.(place));
  const open = useEffectEvent((element: HTMLElement) =>
    openMap({
      box: element,
      bounds,
      start: pin ?? area ?? start ?? middle(bounds),
      zoom: pin ? 15 : area ? 13.4 : 13,
      locale,
      title: pick ? e.mapPick : e.map,
      pick: pick ? picked : null,
      drawn: (well) => turn(well ? "drawn" : "off"),
    }),
  );
  useEffect(() => {
    if (!box.current) return;
    let gone = false;
    let map: Engine | undefined;
    open(box.current).then(
      (opened) => {
        if (gone) return opened.close();
        map = opened;
        set(opened);
      },
      () => !gone && turn("off"),
    );
    return () => {
      gone = true;
      map?.close();
    };
  }, [locale]);
  const { lat, lng } = pin ?? {};
  const { lat: areaLat, lng: areaLng } = area ?? {};
  useEffect(() => {
    if (!engine) return;
    engine.show({
      pin: lat === undefined || lng === undefined ? null : { lat, lng },
      area:
        areaLat === undefined || areaLng === undefined
          ? null
          : { lat: areaLat, lng: areaLng },
    });
  }, [engine, lat, lng, areaLat, areaLng]);
  return (
    <div className="ev-map" data-wrong={wrong || undefined} data-state={state}>
      <div className="ev-map-box" ref={box} />
      {state !== "drawn" && (
        <p className="ev-map-off">
          {state === "off" ? e.mapOff : e.mapLoading}
        </p>
      )}
      {engine && (
        <>
          {pick && <span className="ev-cross" aria-hidden="true" />}
          <span className="ev-zoom">
            <button
              type="button"
              aria-label={e.zoomIn}
              onClick={() => engine.zoom(1)}
            >
              +
            </button>
            <button
              type="button"
              aria-label={e.zoomOut}
              onClick={() => engine.zoom(-1)}
            >
              −
            </button>
          </span>
        </>
      )}
      <small className="ev-credit">
        <a href="https://openfreemap.org" target="_blank" rel="noreferrer">
          OpenFreeMap
        </a>{" "}
        <a href="https://openmaptiles.org" target="_blank" rel="noreferrer">
          © OpenMapTiles
        </a>{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          © OpenStreetMap
        </a>
      </small>
    </div>
  );
}
