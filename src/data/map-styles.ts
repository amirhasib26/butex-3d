import type { StyleSpecification } from "maplibre-gl";
import type { BasemapMode, LightingMode } from "@/lib/types";

const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY || "";
const CUSTOM_SATELLITE_URL = process.env.NEXT_PUBLIC_SATELLITE_TILE_URL || "";
const CUSTOM_MAP_TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "";

export interface TileSourceConfig {
  tiles: string[];
  attribution: string;
  maxzoom: number;
  label: string;
}

export function resolveRasterConfig(
  basemap: BasemapMode,
  lighting: LightingMode
): TileSourceConfig {
  if (basemap === "satellite") {
    if (CUSTOM_SATELLITE_URL) {
      return {
        tiles: [CUSTOM_SATELLITE_URL],
        attribution: "Custom Satellite Imagery Provider",
        maxzoom: 19,
        label: "Custom Satellite",
      };
    }
    if (MAPTILER_KEY) {
      return {
        tiles: [
          `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${MAPTILER_KEY}`,
        ],
        attribution: "© MapTiler © Satellite Imagery Contributors",
        maxzoom: 20,
        label: "MapTiler Satellite",
      };
    }
    // Open zero-key Esri World Imagery fallback with clear attribution
    return {
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      attribution: "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics",
      maxzoom: 19,
      label: "Esri World Imagery",
    };
  }

  if (CUSTOM_MAP_TILE_URL) {
    return {
      tiles: [CUSTOM_MAP_TILE_URL],
      attribution: "Custom Basemap Provider",
      maxzoom: 19,
      label: "Custom Vector/Raster",
    };
  }

  if (MAPTILER_KEY) {
    const styleId = lighting === "night" ? "dataviz-dark" : "streets-v2";
    return {
      tiles: [
        `https://api.maptiler.com/maps/${styleId}/256/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`,
      ],
      attribution: "© MapTiler © OpenStreetMap contributors",
      maxzoom: 20,
      label: `MapTiler ${lighting === "night" ? "Dark" : "Streets"}`,
    };
  }

  // Zero-key CARTO architectural basemap tiles
  const cartoVariant = lighting === "night" ? "dark_all" : "light_all";
  return {
    tiles: [
      `https://a.basemaps.cartocdn.com/${cartoVariant}/{z}/{x}/{y}@2x.png`,
      `https://b.basemaps.cartocdn.com/${cartoVariant}/{z}/{x}/{y}@2x.png`,
      `https://c.basemaps.cartocdn.com/${cartoVariant}/{z}/{x}/{y}@2x.png`,
    ],
    attribution: "© OpenStreetMap contributors © CARTO",
    maxzoom: 20,
    label: lighting === "night" ? "CARTO Dark Matter" : "CARTO Positron",
  };
}

/**
 * Builds an inline MapLibre StyleSpecification so the map ALWAYS initializes immediately
 * without waiting on a remote style.json request. Even if raster tiles fail offline,
 * the architectural drafting surface, campus boundary, paths, and 3D layer remain crisp.
 */
export function buildBaseStyle(
  basemap: BasemapMode,
  lighting: LightingMode
): StyleSpecification {
  const raster = resolveRasterConfig(basemap, lighting);
  const bgColor =
    basemap === "satellite"
      ? "#0c1417"
      : lighting === "night"
      ? "#0e171a"
      : "#eae6dd";

  return {
    version: 8,
    name: `BUTEX 3D ${basemap} ${lighting}`,
    sources: {
      "basemap-raster": {
        type: "raster",
        tiles: raster.tiles,
        tileSize: 256,
        attribution: raster.attribution,
        maxzoom: raster.maxzoom,
      },
    },
    layers: [
      {
        id: "architectural-canvas-bg",
        type: "background",
        paint: {
          "background-color": bgColor,
        },
      },
      {
        id: "basemap-raster-layer",
        type: "raster",
        source: "basemap-raster",
        paint: {
          "raster-opacity": basemap === "satellite" ? (lighting === "night" ? 0.62 : 0.96) : lighting === "night" ? 0.88 : 0.92,
          "raster-contrast": basemap === "satellite" ? 0.08 : lighting === "night" ? 0.05 : 0.04,
          "raster-saturation": basemap === "satellite" ? -0.05 : -0.15,
          "raster-brightness-max": lighting === "night" && basemap === "satellite" ? 0.68 : 1,
        },
      },
    ],
  };
}
