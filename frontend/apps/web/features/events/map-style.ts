import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  StyleSpecification,
} from "maplibre-gl";

/** Tiles and letters of the map: free, without a key and without a promise to work. */
const host = "https://tiles.openfreemap.org/";

const isClass = (...names: string[]): FilterSpecification => [
  "match",
  ["get", "class"],
  names,
  true,
  false,
];
const wide = (...stops: number[]): ExpressionSpecification => [
  "interpolate",
  ["exponential", 1.5],
  ["zoom"],
  ...(stops as [number, number]),
];
const main = isClass("motorway", "trunk", "primary");
const middle = isClass("secondary", "tertiary");
const small = isClass("minor", "service", "track", "busway", "raceway");
const round = { "line-cap": "round", "line-join": "round" } as const;

/** The colours of the city cards, so the map looks like a part of the site. */
export function mapStyle(locale: string): StyleSpecification {
  const from = { source: "map" };
  const name: ExpressionSpecification = [
    "coalesce",
    ["get", "name:" + locale],
    ["get", "name"],
  ];
  const label = (
    id: string,
    layer: string,
    minzoom: number,
    filter: FilterSpecification,
    more: { size: number; color: string; along?: boolean; bold?: boolean },
  ): LayerSpecification => ({
    id,
    type: "symbol",
    ...from,
    "source-layer": layer,
    minzoom,
    filter,
    layout: {
      "text-field": more.along ? ["get", "name"] : name,
      "text-font": [more.bold ? "Noto Sans Bold" : "Noto Sans Regular"],
      "text-size": more.size,
      "text-max-width": 8,
      "text-padding": 6,
      "symbol-placement": more.along ? "line" : "point",
    },
    paint: {
      "text-color": more.color,
      "text-halo-color": "#fffdf7",
      "text-halo-width": 1.6,
    },
  });
  const road = (
    id: string,
    filter: FilterSpecification,
    color: string,
    width: ExpressionSpecification,
    minzoom = 5,
  ): LayerSpecification => ({
    id,
    type: "line",
    ...from,
    "source-layer": "transportation",
    minzoom,
    filter,
    layout: round,
    paint: { "line-color": color, "line-width": width },
  });
  const area = (
    id: string,
    layer: string,
    color: string,
    filter: FilterSpecification = true,
    minzoom = 0,
  ): LayerSpecification => ({
    id,
    type: "fill",
    ...from,
    "source-layer": layer,
    minzoom,
    filter,
    paint: { "fill-color": color },
  });
  return {
    version: 8,
    glyphs: host + "fonts/{fontstack}/{range}.pbf",
    sources: { map: { type: "vector", url: host + "planet" } },
    layers: [
      {
        id: "land",
        type: "background",
        paint: { "background-color": "#f6f0e1" },
      },
      area("wood", "landcover", "#dbe8cb", isClass("wood", "grass", "wetland")),
      area("sand", "landcover", "#fbe3a4", isClass("sand")),
      area("park", "park", "#cfe3bf"),
      area("water", "water", "#a9d8d3"),
      {
        id: "stream",
        type: "line",
        ...from,
        "source-layer": "waterway",
        paint: { "line-color": "#a9d8d3", "line-width": wide(12, 1, 18, 6) },
      },
      area("runway", "aeroway", "#e9e1cf"),
      area("house", "building", "#ebe3d0", true, 14),
      road(
        "path",
        isClass("path", "pedestrian"),
        "#fffdf7",
        wide(14, 1, 18, 5),
        14,
      ),
      road("small-edge", small, "#e6dcc4", wide(13, 1.6, 18, 17), 13),
      road("middle-edge", middle, "#dccfb0", wide(11, 1.6, 18, 25), 11),
      road("main-edge", main, "#e3bd86", wide(9, 1.6, 18, 31)),
      road("small", small, "#fffdf7", wide(13, 0.9, 18, 14), 12),
      road("middle", middle, "#fff", wide(11, 1, 18, 21), 10),
      road("main", main, "#fbdcae", wide(9, 1, 18, 27)),
      label("water-name", "water_name", 11, true, {
        size: 13,
        color: "#2f6f74",
      }),
      label(
        "place-name",
        "poi",
        15.5,
        ["<=", ["coalesce", ["get", "rank"], 99], 12],
        { size: 12, color: "#5c5f5e" },
      ),
      label("small-name", "transportation_name", 15, small, {
        size: 12,
        color: "#5b5340",
        along: true,
      }),
      label("middle-name", "transportation_name", 13.5, middle, {
        size: 12.5,
        color: "#4f4836",
        along: true,
      }),
      label("main-name", "transportation_name", 12.5, main, {
        size: 13,
        color: "#4f4836",
        along: true,
      }),
      label(
        "quarter-name",
        "place",
        11,
        isClass("suburb", "quarter", "neighbourhood", "village", "island"),
        { size: 13, color: "#37463f", bold: true },
      ),
      label("town-name", "place", 7, isClass("city", "town"), {
        size: 16,
        color: "#14252a",
        bold: true,
      }),
    ],
  };
}
