export type Place = { lat: number; lng: number };
/** West, south, east and north of the part of the city where events are held. */
export type Bounds = readonly [number, number, number, number];

/** The radius of the public circle. The server moves its centre by less: CityAreas.php. */
const RADIUS_KM = 0.6;
const KM_IN_DEGREE = 111.32;

export const middle = ([west, south, east, north]: Bounds): Place => ({
  lat: (south + north) / 2,
  lng: (west + east) / 2,
});

/** The surroundings of one place, for an event that is already there. */
export const around = ({ lat, lng }: Place): Bounds => [
  lng - 0.1,
  lat - 0.1,
  lng + 0.1,
  lat + 0.1,
];

/** What others will see around the pin. The server chooses another random shift. */
export const roughly = ({ lat, lng }: Place): Place => ({
  lat: lat + 0.0015,
  lng: lng + 0.0018,
});

/** A circle on the ground: on the screen it grows together with the map. */
export function circle(center: Place | null) {
  const ring = center
    ? Array.from({ length: 65 }, (_, i) => {
        const angle = ((i % 64) / 32) * Math.PI;
        const size = RADIUS_KM / KM_IN_DEGREE;
        return [
          center.lng +
            (size * Math.cos(angle)) / Math.cos((center.lat * Math.PI) / 180),
          center.lat + size * Math.sin(angle),
        ];
      })
    : [];
  return {
    type: "FeatureCollection" as const,
    features: center
      ? [
          {
            type: "Feature" as const,
            properties: {},
            geometry: { type: "Polygon" as const, coordinates: [ring] },
          },
        ]
      : [],
  };
}

export type Spot = Place & {
  kind: "street" | "house" | "place";
  name: string;
  detail: string | null;
  /** False when the map does not know the house and the point is next to it. */
  exact: boolean;
};

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

/** The well-known places of the city are found at once, without the server. */
export function known(
  text: string,
  places: (Place & { name: string })[],
): Spot[] {
  const asked = plain(text.trim());
  if (!asked) return [];
  return places
    .filter((place) =>
      plain(place.name)
        .split(/\s+/)
        .some((_, i, words) => words.slice(i).join(" ").startsWith(asked)),
    )
    .map(({ name, lat, lng }) => ({
      kind: "place",
      name,
      detail: null,
      lat,
      lng,
      exact: true,
    }));
}

/** One list without the same place twice: 0.002 degrees are about 200 metres. */
export const join = (first: Spot[], rest: Spot[]) =>
  [
    ...first,
    ...rest.filter(
      (spot) =>
        !first.some(
          (other) =>
            other.name === spot.name &&
            Math.hypot(other.lat - spot.lat, other.lng - spot.lng) < 0.006,
        ),
    ),
  ].slice(0, 7);

/** "Cà phê, tầng 2" still tells about the point named "Cà phê". */
export const stillAbout = (text: string, name: string) =>
  plain(text).includes(plain(name));
