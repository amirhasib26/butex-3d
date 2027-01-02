export type LngLat = [number, number];

export type FacilityCategory =
  | "academic"
  | "administration"
  | "library"
  | "auditorium"
  | "hall"
  | "medical"
  | "gate"
  | "club"
  | "sports"
  | "monument"
  | "utility"
  | "osm-building";

export type GeometryAccuracy =
  | "verified-point"
  | "approximate-point"
  | "estimated-placement"
  | "osm-footprint"
  | "approximate-boundary"
  | "placeholder-massing"
  | "glb-model"
  | "pending-verification";

export type ModelSlotStatus = "placeholder" | "in-progress" | "verified-glb";

export type BasemapMode = "map" | "satellite";
export type ViewDimension = "3d" | "2d";
export type LightingMode = "day" | "night";

export interface OfficialLink {
  label: string;
  url: string;
  kind?: "official" | "wikimedia" | "reference" | "map";
}

export interface MediaReference {
  title: string;
  caption: string;
  attribution: string;
  license?: string;
  sourcePageUrl: string;
  localSrc?: string;
  isIllustrative?: boolean;
}

export interface DepartmentRecord {
  code: string;
  name: string;
  nameBn?: string;
  faculty: string;
  established?: string;
  seats?: number;
  credits?: number;
  summary: string;
  officialUrl: string;
  buildingId: string;
}

export interface CampusLandmark {
  id: string;
  name: string;
  shortName: string;
  nameBn?: string;
  category: FacilityCategory;
  /** Exact verified coordinate when known; null when pending official/OSM verification. */
  coordinates: LngLat | null;
  plusCode?: string;
  address?: string;
  /** Clear honesty tag describing geometric source accuracy. */
  geometryAccuracy: GeometryAccuracy;
  coordinateSource?: string;
  /** Never invent building heights or floor counts. Only set when officially published. */
  officialFloors?: number;
  officialHeightMeters?: number;
  /** Used strictly for translucent placeholder massing height when official height is unknown. */
  placeholderHeightMeters?: number;
  placeholderNote?: string;
  established?: string;
  summary: string;
  details: { label: string; value: string }[];
  departments?: string[];
  hours?: string;
  officialLinks: OfficialLink[];
  media?: MediaReference[];
  modelStatus?: ModelSlotStatus;
  /** Optional graph node ID for campus route navigation. */
  routeNodeId?: string;
}

export interface CampusModelSlot {
  id: string;
  landmarkId: string;
  name: string;
  glbUrl: string | null;
  /** Geographic placement anchor (WGS84 [lng, lat]) */
  originLngLat: LngLat;
  /** Elevation offset in meters above ground */
  altitudeMeters: number;
  /** Rotation in degrees around vertical up axis */
  rotationDeg: [number, number, number];
  /** Uniform or per-axis scale multiplier */
  scale: number;
  status: ModelSlotStatus;
  attribution: string;
  blenderSourceNote: string;
  /** Fallback translucent plinth footprint radius (m) while GLB is absent */
  placeholderRadiusMeters?: number;
  placeholderHeightMeters?: number;
}

export interface RouteNode {
  id: string;
  coordinates: LngLat;
  label?: string;
  landmarkId?: string;
  isApproximate?: boolean;
}

export interface RouteEdge {
  from: string;
  to: string;
  surface?: "avenue" | "walkway" | "connector";
  isApproximate?: boolean;
}

export interface RouteResult {
  fromId: string;
  toId: string;
  coordinates: LngLat[];
  distanceMeters: number;
  walkingMinutes: number;
  hasApproximateSegments: boolean;
  hasOffCampusSegment: boolean;
}

export interface OsmSyncState {
  status: "idle" | "loading" | "synced" | "error";
  sourceLabel: string;
  lastSyncedAt?: string;
  buildingCount: number;
  pathCount: number;
  hasCampusPolygon: boolean;
  errorMessage?: string;
}

export interface CampusGeoData {
  boundary: GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
  buildings: GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
  paths: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  landmarks: GeoJSON.FeatureCollection<GeoJSON.Point>;
  isOsmLive: boolean;
}

export interface CameraTelemetry {
  lng: number;
  lat: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface AffiliatedCollege {
  name: string;
  acronym: string;
  location: string;
}
