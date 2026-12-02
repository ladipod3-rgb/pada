export type LatLon = { lat: number; lon: number };

/** Keep in sync with BOUNDS in scripts/build-map.mjs (tests/geo.test.ts guards this). */
export const MAP_BOUNDS = { south: 7.5098, north: 7.5256, west: 4.5108, east: 4.5322 } as const;
export const MAP_SIZE = { width: 1181, height: 874 } as const;

const M_PER_LAT = 110_574;
const M_PER_LON = 111_320 * Math.cos((7.5177 * Math.PI) / 180);

/** Real-world coordinate to campus map SVG units. */
export function project({ lat, lon }: LatLon) {
  return {
    x: ((lon - MAP_BOUNDS.west) / (MAP_BOUNDS.east - MAP_BOUNDS.west)) * MAP_SIZE.width,
    y: ((MAP_BOUNDS.north - lat) / (MAP_BOUNDS.north - MAP_BOUNDS.south)) * MAP_SIZE.height,
  };
}

export function isOnMap({ lat, lon }: LatLon) {
  const { south, north, west, east } = MAP_BOUNDS;
  return lat > south && lat < north && lon > west && lon < east;
}

/** Straight-line metres. Flat-earth maths is more than accurate enough at campus scale. */
export function distanceMetres(a: LatLon, b: LatLon) {
  return Math.hypot((a.lat - b.lat) * M_PER_LAT, (a.lon - b.lon) * M_PER_LON);
}

/** Paths are never straight, so pad the distance by 30% and assume 80 m a minute. */
export function walkingMinutes(metres: number) {
  return Math.max(1, Math.round((metres * 1.3) / 80));
}
