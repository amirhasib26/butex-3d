import type {
  CampusLandmark,
  LngLat,
  RouteEdge,
  RouteNode,
  RouteResult,
} from "./types";

const EARTH_RADIUS_M = 6371000;

export function haversineDistanceMeters(a: LngLat, b: LngLat): number {
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatCoord(value: number, pos: string, neg: string): string {
  return `${Math.abs(value).toFixed(5)}° ${value >= 0 ? pos : neg}`;
}

export function getBbox(
  coords: LngLat[]
): [[number, number], [number, number]] {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  for (const [lng, lat] of coords) {
    if (lng < minLng) minLng = lng;
    if (lat < minLat) minLat = lat;
    if (lng > maxLng) maxLng = lng;
    if (lat > maxLat) maxLat = lat;
  }

  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

/**
 * Generates a regular lat/lng architectural drafting grid centered around the campus.
 * Useful as a crisp visual reference even when external basemap tiles are offline.
 */
export function buildDraftingGridGeoJSON(
  center: LngLat,
  halfWidthMeters = 650,
  halfHeightMeters = 520,
  stepMeters = 50
): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const [cLng, cLat] = center;
  const metersPerDegLat = 111320;
  const metersPerDegLng = Math.cos((cLat * Math.PI) / 180) * 111320;

  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];

  for (let x = -halfWidthMeters; x <= halfWidthMeters; x += stepMeters) {
    const lng = cLng + x / metersPerDegLng;
    const isMajor = Math.abs(x) % (stepMeters * 4) === 0;
    features.push({
      type: "Feature",
      properties: { major: isMajor },
      geometry: {
        type: "LineString",
        coordinates: [
          [lng, cLat - halfHeightMeters / metersPerDegLat],
          [lng, cLat + halfHeightMeters / metersPerDegLat],
        ],
      },
    });
  }

  for (let y = -halfHeightMeters; y <= halfHeightMeters; y += stepMeters) {
    const lat = cLat + y / metersPerDegLat;
    const isMajor = Math.abs(y) % (stepMeters * 4) === 0;
    features.push({
      type: "Feature",
      properties: { major: isMajor },
      geometry: {
        type: "LineString",
        coordinates: [
          [cLng - halfWidthMeters / metersPerDegLng, lat],
          [cLng + halfWidthMeters / metersPerDegLng, lat],
        ],
      },
    });
  }

  return { type: "FeatureCollection", features };
}

/**
 * Builds a small approximate polygon footprint centered at a verified coordinate
 * solely for translucent placeholder massing until real OSM/Blender geometry is loaded.
 */
export function buildOctagonalPlinth(
  center: LngLat,
  radiusMeters: number,
  sides = 8
): GeoJSON.Polygon {
  const [cLng, cLat] = center;
  const metersPerDegLat = 111320;
  const metersPerDegLng = Math.cos((cLat * Math.PI) / 180) * 111320;
  const ring: LngLat[] = [];

  for (let i = 0; i <= sides; i++) {
    const angle = (i % sides) * ((Math.PI * 2) / sides) + Math.PI / sides;
    ring.push([
      cLng + (Math.cos(angle) * radiusMeters) / metersPerDegLng,
      cLat + (Math.sin(angle) * radiusMeters) / metersPerDegLat,
    ]);
  }

  return { type: "Polygon", coordinates: [ring] };
}

/**
 * Shortest-path Dijkstra routing over the campus navigation graph.
 * Flags approximate connector segments honestly so users understand accuracy.
 */
export function computeCampusRoute(
  fromId: string,
  toId: string,
  nodes: RouteNode[],
  edges: RouteEdge[],
  landmarks: CampusLandmark[]
): RouteResult | null {
  if (fromId === toId) return null;

  const nodeMap = new Map<string, RouteNode>();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  const startNode =
    nodeMap.get(fromId) ||
    nodes.find((n) => n.landmarkId === fromId) ||
    (() => {
      const lm = landmarks.find((l) => l.id === fromId);
      return lm?.routeNodeId ? nodeMap.get(lm.routeNodeId) : undefined;
    })();

  const endNode =
    nodeMap.get(toId) ||
    nodes.find((n) => n.landmarkId === toId) ||
    (() => {
      const lm = landmarks.find((l) => l.id === toId);
      return lm?.routeNodeId ? nodeMap.get(lm.routeNodeId) : undefined;
    })();

  if (!startNode || !endNode) return null;

  const adjacency = new Map<
    string,
    { to: string; weight: number; edge: RouteEdge }[]
  >();
  for (const node of nodes) {
    adjacency.set(node.id, []);
  }
  for (const edge of edges) {
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b) continue;
    const weight = haversineDistanceMeters(a.coordinates, b.coordinates);
    adjacency.get(edge.from)?.push({ to: edge.to, weight, edge });
    adjacency.get(edge.to)?.push({ to: edge.from, weight, edge });
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: RouteEdge }>();
  const unvisited = new Set<string>(nodes.map((n) => n.id));

  for (const node of nodes) {
    dist.set(node.id, Infinity);
  }
  dist.set(startNode.id, 0);

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        current = id;
      }
    }
    if (!current || best === Infinity || current === endNode.id) break;
    unvisited.delete(current);

    for (const { to, weight, edge } of adjacency.get(current) ?? []) {
      if (!unvisited.has(to)) continue;
      const alt = best + weight;
      if (alt < (dist.get(to) ?? Infinity)) {
        dist.set(to, alt);
        prev.set(to, { nodeId: current, edge });
      }
    }
  }

  if ((dist.get(endNode.id) ?? Infinity) === Infinity) return null;

  const pathIds: string[] = [];
  let hasApproximateSegments = false;
  let hasOffCampusSegment = false;
  let cursor: string | undefined = endNode.id;
  while (cursor) {
    pathIds.unshift(cursor);
    const step = prev.get(cursor);
    if (step) {
      if (step.edge.isApproximate) hasApproximateSegments = true;
      if (step.edge.surface === "avenue") hasOffCampusSegment = true;
      cursor = step.nodeId;
    } else {
      cursor = undefined;
    }
  }

  const coordinates = pathIds
    .map((id) => nodeMap.get(id)?.coordinates)
    .filter((c): c is LngLat => Boolean(c));

  const distanceMeters = dist.get(endNode.id) ?? 0;
  // Average urban campus walking speed ~75 m/min (4.5 km/h)
  const walkingMinutes = Math.max(1, Math.round(distanceMeters / 75));

  return {
    fromId,
    toId,
    coordinates,
    distanceMeters,
    walkingMinutes,
    hasApproximateSegments,
    hasOffCampusSegment,
  };
}
