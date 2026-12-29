#!/usr/bin/env node
/**
 * Syncs verified OpenStreetMap campus boundary, building footprints, and pedestrian paths
 * around Bangladesh University of Textiles (BUTEX), Tejgaon, Dhaka into public/data/.
 *
 * Usage:
 *   node scripts/fetch-osm-campus.mjs
 *
 * Data License: © OpenStreetMap contributors (ODbL).
 */
import fs from "node:fs/promises";
import path from "node:path";

const CENTER = { lat: 23.7604, lng: 90.4001 };
const BBOX = [
  (CENTER.lat - 0.0028).toFixed(5),
  (CENTER.lng - 0.0046).toFixed(5),
  (CENTER.lat + 0.0028).toFixed(5),
  (CENTER.lng + 0.0046).toFixed(5),
].join(",");

const OVERPASS_URL =
  process.env.OVERPASS_API_URL || "https://overpass-api.de/api/interpreter";

const QUERY = `[out:json][timeout:30];
(
  way["amenity"="university"](${BBOX});
  relation["amenity"="university"](${BBOX});
  way["building"](${BBOX});
  way["highway"~"footway|path|service|primary|secondary|tertiary|residential"](${BBOX});
);
out geom;`;

function toRing(geom = []) {
  if (geom.length < 4) return null;
  const ring = geom.map((p) => [p.lon, p.lat]);
  const [fx, fy] = ring[0];
  const [lx, ly] = ring[ring.length - 1];
  if (fx !== lx || fy !== ly) ring.push([fx, fy]);
  return ring;
}

async function main() {
  console.log(`Fetching OSM data around BUTEX (${BBOX})...`);
  const res = await fetch(`${OVERPASS_URL}?data=${encodeURIComponent(QUERY)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${OVERPASS_URL}`);
  const data = await res.json();
  const elements = data.elements ?? [];

  const buildings = [];
  const boundary = [];
  const paths = [];

  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = tags.name || tags["name:en"] || "";
    const isButex =
      (tags.amenity === "university" || tags.landuse === "education") &&
      /textile|butex/i.test(`${name} ${tags.short_name || ""}`);

    if (el.type === "way" && el.geometry) {
      if (isButex) {
        const ring = toRing(el.geometry);
        if (ring) {
          boundary.push({
            type: "Feature",
            properties: {
              id: `osm-way-${el.id}`,
              name: name || "BUTEX Campus",
              accuracy: "osm-footprint",
              source: `OpenStreetMap way/${el.id} (ODbL)`,
            },
            geometry: { type: "Polygon", coordinates: [ring] },
          });
        }
      } else if (tags.building) {
        const ring = toRing(el.geometry);
        if (ring) {
          const levels = tags["building:levels"]
            ? Number.parseInt(tags["building:levels"], 10)
            : null;
          const height = tags.height
            ? Number.parseFloat(tags.height)
            : levels
            ? levels * 3.4
            : 10;
          buildings.push({
            type: "Feature",
            properties: {
              id: `osm-building-${el.id}`,
              name: name || "Building (OSM)",
              levels,
              height,
              isOfficialHeight: Boolean(tags.height),
              accuracy: "osm-footprint",
              source: `OpenStreetMap way/${el.id} (ODbL)`,
            },
            geometry: { type: "Polygon", coordinates: [ring] },
          });
        }
      } else if (tags.highway) {
        paths.push({
          type: "Feature",
          properties: {
            id: `osm-road-${el.id}`,
            name: name || tags.highway,
            highway: tags.highway,
            accuracy: "osm-footprint",
          },
          geometry: {
            type: "LineString",
            coordinates: el.geometry.map((p) => [p.lon, p.lat]),
          },
        });
      }
    }
  }

  const outDir = path.resolve(process.cwd(), "public/data");
  await fs.mkdir(outDir, { recursive: true });

  await fs.writeFile(
    path.join(outDir, "osm-buildings.geojson"),
    JSON.stringify({ type: "FeatureCollection", features: buildings }, null, 2)
  );
  await fs.writeFile(
    path.join(outDir, "osm-boundary.geojson"),
    JSON.stringify({ type: "FeatureCollection", features: boundary }, null, 2)
  );
  await fs.writeFile(
    path.join(outDir, "osm-paths.geojson"),
    JSON.stringify({ type: "FeatureCollection", features: paths }, null, 2)
  );

  console.log(
    `Saved ${boundary.length} boundary polygon(s), ${buildings.length} building footprint(s), and ${paths.length} path(s) to public/data/osm-*.geojson.`
  );
}

main().catch((err) => {
  console.error("OSM sync failed:", err.message);
  process.exit(1);
});
