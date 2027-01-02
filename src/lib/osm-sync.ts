import type { CampusGeoData, LngLat } from "./types";
import { BUNDLED_CAMPUS_GEODATA, BUTEX_CENTER } from "@/data/campus-data";

const OVERPASS_ENDPOINT =
  process.env.NEXT_PUBLIC_OVERPASS_API_URL ||
  "https://overpass-api.de/api/interpreter";

const CACHE_KEY = "butex3d:osm-cache:v1";
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface OverpassGeomPoint {
  lat: number;
  lon: number;
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  tags?: Record<string, string>;
  geometry?: OverpassGeomPoint[];
  members?: Array<{
    type: "node" | "way" | "relation";
    role: string;
    geometry?: OverpassGeomPoint[];
  }>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
}

export interface OsmCachePayload {
  fetchedAt: string;
  data: CampusGeoData;
  buildingCount: number;
  pathCount: number;
  hasCampusPolygon: boolean;
}

function toRing(points?: OverpassGeomPoint[]): LngLat[] | null {
  if (!points || points.length < 4) return null;
  const ring: LngLat[] = points.map((p) => [p.lon, p.lat]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([first[0], first[1]]);
  }
  return ring;
}

function parseLevelsToHeight(tags?: Record<string, string>): {
  height: number;
  isOfficialHeight: boolean;
  floors?: number;
} {
  if (!tags) return { height: 10, isOfficialHeight: false };
  const rawHeight = tags.height ? parseFloat(tags.height) : NaN;
  const rawLevels = tags["building:levels"]
    ? parseInt(tags["building:levels"], 10)
    : NaN;

  if (Number.isFinite(rawHeight) && rawHeight > 0 && rawHeight < 180) {
    return {
      height: rawHeight,
      isOfficialHeight: true,
      floors: Number.isFinite(rawLevels) ? rawLevels : undefined,
    };
  }
  if (Number.isFinite(rawLevels) && rawLevels > 0 && rawLevels < 50) {
    // Standard 3.4m/storey assumption clearly flagged as derived from OSM levels tag
    return {
      height: rawLevels * 3.4,
      isOfficialHeight: false,
      floors: rawLevels,
    };
  }
  // Unverified fallback height for OSM footprint extrusion
  return { height: 10, isOfficialHeight: false };
}

function convertOverpassToGeoData(response: OverpassResponse): OsmCachePayload {
  const elements = response.elements ?? [];
  const boundaryFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const buildingFeatures: GeoJSON.Feature<GeoJSON.Polygon>[] = [];
  const pathFeatures: GeoJSON.Feature<GeoJSON.LineString>[] = [];

  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = tags.name || tags["name:en"] || "";
    const isButexBoundary =
      (tags.amenity === "university" || tags.landuse === "education") &&
      /textile|butex/i.test(`${name} ${tags.short_name || ""}`);

    if (el.type === "way" && el.geometry) {
      if (isButexBoundary) {
        const ring = toRing(el.geometry);
        if (ring) {
          boundaryFeatures.push({
            type: "Feature",
            properties: {
              id: `osm-way-${el.id}`,
              name: name || "Bangladesh University of Textiles (OSM)",
              accuracy: "osm-footprint",
              source: `OpenStreetMap way/${el.id} (ODbL)`,
            },
            geometry: { type: "Polygon", coordinates: [ring] },
          });
        }
        continue;
      }

      if (tags.building) {
        const ring = toRing(el.geometry);
        if (ring) {
          const { height, isOfficialHeight, floors } = parseLevelsToHeight(tags);
          buildingFeatures.push({
            type: "Feature",
            properties: {
              id: `osm-building-${el.id}`,
              osmId: `way/${el.id}`,
              name: name || "Campus / Neighboring Building (OSM)",
              category: "osm-building",
              height,
              floors: floors ?? null,
              isOfficialHeight,
              isPlaceholder: !isOfficialHeight && floors === undefined,
              accuracy: "osm-footprint",
              source: `OpenStreetMap way/${el.id}`,
            },
            geometry: { type: "Polygon", coordinates: [ring] },
          });
        }
        continue;
      }

      if (tags.highway) {
        const coords: LngLat[] = el.geometry.map((p) => [p.lon, p.lat]);
        if (coords.length >= 2) {
          pathFeatures.push({
            type: "Feature",
            properties: {
              id: `osm-road-${el.id}`,
              name: name || tags.highway,
              kind:
                tags.highway === "footway" || tags.highway === "path"
                  ? "walkway"
                  : tags.highway === "service"
                  ? "connector"
                  : "arterial",
              accuracy: "osm-footprint",
            },
            geometry: { type: "LineString", coordinates: coords },
          });
        }
      }
    }

    if (el.type === "relation" && isButexBoundary && el.members) {
      for (const m of el.members) {
        if (m.role === "outer" && m.geometry) {
          const ring = toRing(m.geometry);
          if (ring) {
            boundaryFeatures.push({
              type: "Feature",
              properties: {
                id: `osm-rel-${el.id}`,
                name: name || "Bangladesh University of Textiles (OSM)",
                accuracy: "osm-footprint",
                source: `OpenStreetMap relation/${el.id} (ODbL)`,
              },
              geometry: { type: "Polygon", coordinates: [ring] },
            });
          }
        }
      }
    }
  }

  const hasCampusPolygon = boundaryFeatures.length > 0;
  const data: CampusGeoData = {
    boundary: hasCampusPolygon
      ? { type: "FeatureCollection", features: boundaryFeatures }
      : BUNDLED_CAMPUS_GEODATA.boundary,
    buildings:
      buildingFeatures.length > 0
        ? { type: "FeatureCollection", features: buildingFeatures }
        : BUNDLED_CAMPUS_GEODATA.buildings,
    paths:
      pathFeatures.length > 0
        ? { type: "FeatureCollection", features: pathFeatures }
        : BUNDLED_CAMPUS_GEODATA.paths,
    landmarks: BUNDLED_CAMPUS_GEODATA.landmarks,
    isOsmLive: buildingFeatures.length > 0 || hasCampusPolygon,
  };

  return {
    fetchedAt: new Date().toISOString(),
    data,
    buildingCount: buildingFeatures.length,
    pathCount: pathFeatures.length,
    hasCampusPolygon,
  };
}

export function loadCachedOsmData(): OsmCachePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OsmCachePayload;
    const age = Date.now() - new Date(parsed.fetchedAt).getTime();
    if (age > CACHE_TTL_MS || !parsed.data?.buildings) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchOsmCampusData(
  center: LngLat = BUTEX_CENTER,
  timeoutMs = 12000
): Promise<OsmCachePayload> {
  const [lng, lat] = center;
  const padLat = 0.0038; // ~420 m N/S (reaches the Love Road halls)
  const padLng = 0.0044; // ~440 m E/W (reaches Shaheed Aziz Hall)
  const bbox = `${(lat - padLat).toFixed(5)},${(lng - padLng).toFixed(5)},${(
    lat + padLat
  ).toFixed(5)},${(lng + padLng).toFixed(5)}`;

  const query = `[out:json][timeout:18];
(
  way["amenity"="university"](${bbox});
  relation["amenity"="university"](${bbox});
  way["building"](${bbox});
  way["highway"~"footway|path|service|primary|secondary|tertiary|residential"](${bbox});
);
out geom;`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `${OVERPASS_ENDPOINT}?data=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`Overpass API returned HTTP ${res.status}`);
    }
    const json = (await res.json()) as OverpassResponse;
    const payload = convertOverpassToGeoData(json);

    if (typeof window !== "undefined" && payload.data.isOsmLive) {
      try {
        window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
}

export function clearOsmCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
}
