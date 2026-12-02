/**
 * Compiles OpenStreetMap geometry for the OAU campus into public/campus-map.svg,
 * a static file the browser can cache. Run it only when the campus changes:
 *
 *   npm run map:build                 # fetch fresh data from Overpass
 *   npm run map:build -- ./osm.json   # reuse a saved Overpass response
 *
 * Map data © OpenStreetMap contributors, ODbL.
 */
import { readFileSync, writeFileSync } from "node:fs";

// Keep in sync with MAP_BOUNDS in src/lib/geo.ts (tests/geo.test.ts guards this).
const BOUNDS = { south: 7.5098, north: 7.5256, west: 4.5108, east: 4.5322 };
const UNITS_PER_METRE = 0.5;
const M_PER_LAT = 110_574;
const M_PER_LON = 111_320 * Math.cos((7.5177 * Math.PI) / 180);

const width = Math.round((BOUNDS.east - BOUNDS.west) * M_PER_LON * UNITS_PER_METRE);
const height = Math.round((BOUNDS.north - BOUNDS.south) * M_PER_LAT * UNITS_PER_METRE);

const project = ({ lat, lon }) => [
  (lon - BOUNDS.west) * M_PER_LON * UNITS_PER_METRE,
  (BOUNDS.north - lat) * M_PER_LAT * UNITS_PER_METRE,
];

const QUERY = `[out:json][timeout:90];
(way["highway"](${bbox()});
 way["building"](${bbox()});
 way["amenity"](${bbox()});
 way["waterway"](${bbox()});
 way["natural"="water"](${bbox()});
 way["leisure"~"pitch|stadium|track|sports_centre"](${bbox()}););
out geom;`;

function bbox() {
  return [BOUNDS.south, BOUNDS.west, BOUNDS.north, BOUNDS.east].join(",");
}

async function load() {
  const file = process.argv[2];
  if (file) return JSON.parse(readFileSync(file, "utf8"));
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "User-Agent": "campus-map-build/1.0" },
    body: new URLSearchParams({ data: QUERY }),
  });
  if (!res.ok) throw new Error(`Overpass responded ${res.status}`);
  return res.json();
}

/** Douglas–Peucker: drops points the eye cannot see at this scale. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let max = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const distance = length
      ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length
      : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (distance > max) [max, index] = [distance, i];
  }
  if (max <= tolerance) return [a, b];
  return [
    ...simplify(points.slice(0, index + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(index), tolerance),
  ];
}

const inFrame = (points) =>
  points.some(([x, y]) => x > -20 && y > -20 && x < width + 20 && y < height + 20);

function toPath(geometry, { closed = false, tolerance = 0.4 } = {}) {
  const points = geometry.map(project);
  if (!inFrame(points)) return "";
  const simple = simplify(points, tolerance);
  if (closed && simple.length < 4) return "";
  const body = simple.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
  return `M${body}${closed ? "Z" : ""}`;
}

const MAIN = /^(primary|secondary|tertiary)/;
const LANE = /^(residential|unclassified|living_street|service)$/;
const WALK = /^(footway|path|steps|track|pedestrian)$/;

const layers = { main: "", lane: "", walk: "", water: "", pitch: "", building: "" };

for (const { tags = {}, geometry, type } of (await load()).elements) {
  if (type !== "way" || !geometry) continue;
  const road = tags.highway;
  if (road && MAIN.test(road)) layers.main += toPath(geometry);
  else if (road && LANE.test(road)) layers.lane += toPath(geometry);
  else if (road && WALK.test(road)) layers.walk += toPath(geometry);
  else if (tags.building) layers.building += toPath(geometry, { closed: true });
  else if (tags.waterway) layers.water += toPath(geometry);
  else if (tags.leisure) layers.pitch += toPath(geometry, { closed: true });
}

const stroke = (name, color, strokeWidth, extra = "") =>
  `<path d="${layers[name]}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const fill = (name, color) => `<path d="${layers[name]}" fill="${color}"/>`;

const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
  "<!-- Map data © OpenStreetMap contributors, ODbL -->",
  `<rect width="${width}" height="${height}" fill="#111a5c"/>`,
  fill("pitch", "#1d2c86"),
  stroke("water", "#2f52d0", 2),
  stroke("walk", "#4257bd", 1, 'stroke-dasharray="2 3"'),
  stroke("lane", "#3d52bd", 2.4),
  stroke("main", "#c9d3ff", 3.4),
  fill("building", "#7d90ea"),
  "</svg>",
].join("");

writeFileSync(new URL("../public/campus-map.svg", import.meta.url), svg);
console.log(`campus-map.svg written (${width}x${height}, ${Math.round(svg.length / 1024)} KB)`);
