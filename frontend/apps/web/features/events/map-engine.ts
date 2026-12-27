import { mapStyle } from "./map-style";
import { circle, type Bounds, type Place } from "./city-map";

export type Shown = { pin: Place | null; area: Place | null };
export type Engine = {
  show: (shown: Shown) => void;
  zoom: (by: number) => void;
  close: () => void;
};
type Options = {
  box: HTMLElement;
  bounds: Bounds;
  start: Place;
  zoom: number;
  locale: string;
  /** What a screen reader says about the map. */
  title: string;
  /** The map without it only shows. */
  pick: ((place: Place) => void) | null;
  /** The streets are on the screen, or it is clear that they will not come. */
  drawn: (well: boolean) => void;
};
/** A slow network gets this much time before the words about it. */
const PATIENCE = 12000;

const pinShape =
  '<svg viewBox="0 0 44 54"><path d="M22 53C16 44 3 34 3 21a19 19 0 0 1 38 0c0 13-13 23-19 32z" fill="#d9532c" stroke="#fff" stroke-width="2.5"/><path d="M22 12v18M14.2 16.5l15.6 9M14.2 25.5l15.6-9" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/></svg>';

/** The library is big, so it comes only to those who open a map. */
export async function openMap(options: Options): Promise<Engine> {
  const { box, bounds, start, zoom, locale, title, pick, drawn } = options;
  const lib = await import("maplibre-gl");
  lib.setWorkerUrl(
    new URL(
      "maplibre-gl/dist/maplibre-gl-worker.mjs",
      import.meta.url,
    ).toString(),
  );
  const [west, south, east, north] = bounds;
  const map = new lib.Map({
    container: box,
    style: mapStyle(locale),
    center: [start.lng, start.lat],
    zoom,
    minZoom: 9.5,
    maxZoom: 18,
    // The edges leave some air: a pin near them must not stick to the frame.
    maxBounds: [
      [west - 0.05, south - 0.05],
      [east + 0.05, north + 0.05],
    ],
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    scrollZoom: !!pick,
    interactive: !!pick,
    locale: { "Map.Title": title },
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  /** Where the person has put the pin: the map must not jump under the finger. */
  let own: Place | null = null;
  const choose = (at: { lng: number; lat: number }) => {
    own = { lat: Number(at.lat.toFixed(6)), lng: Number(at.lng.toFixed(6)) };
    pick?.(own);
  };
  const element = document.createElement("div");
  element.innerHTML = `<span class="ev-pin">${pinShape}</span>`;
  const marker = new lib.Marker({
    element,
    anchor: "bottom",
    draggable: !!pick,
  });
  marker.on("dragend", () => choose(marker.getLngLat()));
  if (pick) {
    map.on("click", (event) => choose(event.lngLat));
    map.getCanvas().addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      choose(map.getCenter());
    });
  }

  let loaded = false;
  let last: Shown = { pin: null, area: null };
  const draw = () => {
    const data = circle(last.area);
    const source = map.getSource("area");
    if (source)
      (source as InstanceType<typeof lib.GeoJSONSource>).setData(data);
    else {
      map.addSource("area", { type: "geojson", data });
      map.addLayer({
        id: "area",
        type: "fill",
        source: "area",
        paint: { "fill-color": "#d9532c", "fill-opacity": 0.1 },
      });
      map.addLayer({
        id: "area-edge",
        type: "line",
        source: "area",
        paint: { "line-color": "#d9532c", "line-width": 2 },
      });
    }
  };
  map.once("style.load", () => {
    loaded = true;
    draw();
  });
  const patience = setTimeout(() => drawn(false), PATIENCE);
  // The map says "load" even when every tile has failed.
  let streets = false;
  map.on("sourcedata", (event) => {
    if (streets || event.sourceId !== "map" || !event.tile) return;
    streets = true;
    if (map.loaded()) drawn(true);
  });
  map.once("load", () => {
    clearTimeout(patience);
    drawn(streets);
  });
  return {
    show(shown) {
      const { pin } = shown;
      last = shown;
      if (loaded) draw();
      if (!pin) marker.remove();
      else {
        marker.setLngLat([pin.lng, pin.lat]).addTo(map);
        element.setAttribute("aria-hidden", "true");
        const moved = own?.lat === pin.lat && own.lng === pin.lng;
        if (!moved)
          map.easeTo({
            center: [pin.lng, pin.lat],
            zoom: Math.max(map.getZoom(), 15),
          });
      }
    },
    zoom: (by) => map.easeTo({ zoom: map.getZoom() + by }),
    close: () => {
      clearTimeout(patience);
      map.remove();
    },
  };
}
