"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type {
  BasemapMode,
  CameraTelemetry,
  CampusGeoData,
  CampusLandmark,
  LightingMode,
  RouteResult,
} from "@/lib/types";
import { BUTEX_CENTER, CATEGORY_META } from "@/data/campus-data";
import { CAMPUS_MODEL_SLOTS } from "@/data/model-registry";
import { getFocusPoint, BUILDING_SPECS, offsetLngLat } from "@/data/building-specs";
import { footprintBounds } from "@/lib/architecture";
import { withBasePath } from "@/lib/assets";
import { buildBaseStyle } from "@/data/map-styles";
import { buildDraftingGridGeoJSON } from "@/lib/geo";
import {
  createThreeCampusController,
  type ThreeCampusController,
} from "@/lib/three-campus-layer";

export interface MapCameraAction {
  type:
    | "flyTo"
    | "zoomIn"
    | "zoomOut"
    | "resetNorth"
    | "togglePitch"
    | "recenter"
    | "toggleOrbit";
  coordinates?: [number, number];
  zoom?: number;
  pitch?: number;
  nonce: number;
}

interface CampusMap3DProps {
  geoData: CampusGeoData;
  landmarks: CampusLandmark[];
  selectedLandmarkId: string | null;
  onSelectLandmark: (id: string | null) => void;
  basemap: BasemapMode;
  lighting: LightingMode;
  activeRoute: RouteResult | null;
  cameraAction: MapCameraAction | null;
  isOrbiting: boolean;
  showLabels: boolean;
  onOrbitChange: (orbiting: boolean) => void;
  onTelemetry: (t: CameraTelemetry) => void;
  onReady: () => void;
  onWebGLUnavailable: () => void;
}

const DRAFTING_GRID = buildDraftingGridGeoJSON(BUTEX_CENTER, 750, 600, 50);

function getThemeColors(basemap: BasemapMode, lighting: LightingMode) {
  const dark = lighting === "night" || basemap === "satellite";
  return {
    dark,
    gridMinor: dark ? "rgba(180, 210, 212, 0.08)" : "rgba(40, 65, 70, 0.08)",
    gridMajor: dark ? "rgba(199, 122, 70, 0.16)" : "rgba(40, 92, 96, 0.16)",
    boundaryFill:
      basemap === "satellite" ? "rgba(78, 176, 181, 0.08)" : dark ? "rgba(74, 112, 78, 0.34)" : "rgba(122, 160, 100, 0.36)",
    paving: dark ? "#39464a" : "#c9c4b8",
    boundaryLine: dark ? "#4eb0b5" : "#285c60",
    roadArterial: dark ? "rgba(218, 224, 220, 0.42)" : "rgba(62, 74, 77, 0.42)",
    roadWalkway: dark ? "rgba(130, 185, 188, 0.45)" : "rgba(40, 92, 96, 0.4)",
    osmBuilding: dark ? "#2a3f45" : "#c8cbc4",
    placeholderFill: dark ? "#315359" : "#7d999b",
    routeGlow: dark ? "rgba(232, 162, 111, 0.34)" : "rgba(199, 122, 70, 0.28)",
    routeLine: dark ? "#e8a26f" : "#b8622a",
  };
}

/**
 * Splits building features into extrusions (no 3D model there) and outlines
 * (a model stands there; keep the source footprint visible for comparison).
 */
function splitBuildings(geoData: CampusGeoData) {
  const boxes = BUILDING_SPECS.flatMap((spec) => {
    const slot = CAMPUS_MODEL_SLOTS.find((s) => s.landmarkId === spec.id);
    if (!slot) return [];
    const f = footprintBounds(spec);
    const c = getFocusPoint(spec.id, slot.originLngLat);
    return [[offsetLngLat(c, f.minX, -f.maxZ), offsetLngLat(c, f.maxX, -f.minZ)] as const];
  });
  const covered: typeof geoData.buildings.features = [];
  const open: typeof geoData.buildings.features = [];
  for (const feature of geoData.buildings.features) {
    if (BUILDING_SPECS.some((s) => s.id === feature.properties?.id)) continue;
    const ring = (
      feature.geometry.type === "Polygon"
        ? feature.geometry.coordinates[0]
        : feature.geometry.coordinates[0][0]
    ) as [number, number][];
    const lngs = ring.map((p) => p[0]);
    const lats = ring.map((p) => p[1]);
    const overlaps = boxes.some(
      ([sw, ne]) =>
        Math.min(...lngs) < ne[0] && Math.max(...lngs) > sw[0] &&
        Math.min(...lats) < ne[1] && Math.max(...lats) > sw[1]
    );
    (overlaps ? covered : open).push(feature);
  }
  return {
    open: { type: "FeatureCollection" as const, features: open },
    covered: { type: "FeatureCollection" as const, features: covered },
  };
}

function attachCampusOverlayLayers(
  map: maplibregl.Map,
  geoData: CampusGeoData,
  route: RouteResult | null,
  basemap: BasemapMode,
  lighting: LightingMode,
  threeController: ThreeCampusController
) {
  const colors = getThemeColors(basemap, lighting);

  if (!map.getSource("drafting-grid")) {
    map.addSource("drafting-grid", { type: "geojson", data: DRAFTING_GRID });
  }
  if (!map.getSource("campus-boundary")) {
    map.addSource("campus-boundary", { type: "geojson", data: geoData.boundary });
  }
  if (!map.getSource("campus-paths")) {
    map.addSource("campus-paths", { type: "geojson", data: geoData.paths });
  }
  if (!map.getSource("campus-buildings")) {
    map.addSource("campus-buildings", { type: "geojson", data: splitBuildings(geoData).open });
  }
  if (!map.getSource("covered-footprints")) {
    map.addSource("covered-footprints", { type: "geojson", data: splitBuildings(geoData).covered });
  }
  if (!map.getSource("campus-route")) {
    map.addSource("campus-route", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: route
          ? [
              {
                type: "Feature",
                properties: {},
                geometry: { type: "LineString", coordinates: route.coordinates },
              },
            ]
          : [],
      },
    });
  }

  // Subtle architectural drafting grid below overlays
  if (!map.getLayer("drafting-grid-minor")) {
    map.addLayer({
      id: "drafting-grid-minor",
      type: "line",
      source: "drafting-grid",
      filter: ["==", ["get", "major"], false],
      paint: { "line-color": colors.gridMinor, "line-width": 1 },
    });
  }
  if (!map.getLayer("drafting-grid-major")) {
    map.addLayer({
      id: "drafting-grid-major",
      type: "line",
      source: "drafting-grid",
      filter: ["==", ["get", "major"], true],
      paint: { "line-color": colors.gridMajor, "line-width": 1.2 },
    });
  }

  // Campus boundary polygon
  if (!map.getLayer("campus-boundary-fill")) {
    map.addLayer({
      id: "campus-boundary-fill",
      type: "fill",
      source: "campus-boundary",
      paint: { "fill-color": colors.boundaryFill },
    });
  }
  if (!map.getLayer("campus-boundary-outline")) {
    map.addLayer({
      id: "campus-boundary-outline",
      type: "line",
      source: "campus-boundary",
      paint: {
        "line-color": colors.boundaryLine,
        "line-width": 2.2,
        "line-dasharray": [4, 2.5],
      },
    });
  }

  if (!map.getLayer("covered-footprints-outline")) {
    map.addLayer({
      id: "covered-footprints-outline",
      type: "line",
      source: "covered-footprints",
      paint: { "line-color": colors.boundaryLine, "line-width": 1.5 },
    });
  }

  // Paved casing under roads and walkways
  if (!map.getLayer("campus-paths-casing")) {
    map.addLayer({
      id: "campus-paths-casing",
      type: "line",
      source: "campus-paths",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": colors.paving,
        "line-opacity": basemap === "satellite" ? 0.25 : 1,
        "line-width": ["interpolate", ["exponential", 2], ["zoom"], 15, 3, 20, 70],
      },
    });
  }

  // Roads and walkways
  if (!map.getLayer("campus-paths-arterial")) {
    map.addLayer({
      id: "campus-paths-arterial",
      type: "line",
      source: "campus-paths",
      filter: ["==", ["get", "kind"], "arterial"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": colors.roadArterial, "line-width": 4.2 },
    });
  }
  if (!map.getLayer("campus-paths-walkway")) {
    map.addLayer({
      id: "campus-paths-walkway",
      type: "line",
      source: "campus-paths",
      filter: ["!=", ["get", "kind"], "arterial"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": colors.roadWalkway,
        "line-width": 2.2,
        "line-dasharray": [2.2, 2],
      },
    });
  }

  // Building extrusions: real OSM footprints are solid architectural volumes;
  // fallback verified-anchor plinths stay semi-translucent so nobody confuses them with real buildings.
  if (!map.getLayer("campus-buildings-extrusion")) {
    map.addLayer({
      id: "campus-buildings-extrusion",
      type: "fill-extrusion",
      source: "campus-buildings",
      paint: {
        "fill-extrusion-color": [
          "case",
          ["boolean", ["get", "isPlaceholder"], false],
          colors.placeholderFill,
          colors.osmBuilding,
        ],
        "fill-extrusion-height": ["coalesce", ["get", "height"], 10],
        "fill-extrusion-base": 0,
        "fill-extrusion-opacity": [
          "case",
          ["boolean", ["get", "isPlaceholder"], false],
          0.32,
          0.84,
        ],
      },
    });
  }

  // Active walking route highlight
  if (!map.getLayer("campus-route-glow")) {
    map.addLayer({
      id: "campus-route-glow",
      type: "line",
      source: "campus-route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": colors.routeGlow, "line-width": 10 },
    });
  }
  if (!map.getLayer("campus-route-line")) {
    map.addLayer({
      id: "campus-route-line",
      type: "line",
      source: "campus-route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": colors.routeLine,
        "line-width": 3.5,
        "line-dasharray": [2, 1.5],
      },
    });
  }

  // Custom Three.js layer (Blender GLB slots + procedural building models)
  if (!map.getLayer(threeController.layer.id)) {
    map.addLayer(threeController.layer);
  }
}

export function CampusMap3D({
  geoData,
  landmarks,
  selectedLandmarkId,
  onSelectLandmark,
  basemap,
  lighting,
  activeRoute,
  cameraAction,
  isOrbiting,
  showLabels,
  onOrbitChange,
  onTelemetry,
  onReady,
  onWebGLUnavailable,
}: CampusMap3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const threeRef = useRef<ThreeCampusController | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const routeMarkersRef = useRef<maplibregl.Marker[]>([]);
  const orbitRafRef = useRef<number | null>(null);
  const readyFiredRef = useRef(false);

  const geoDataRef = useRef(geoData);
  const routeRef = useRef(activeRoute);
  const basemapRef = useRef(basemap);
  const lightingRef = useRef(lighting);
  const onSelectRef = useRef(onSelectLandmark);
  const [tilesOfflineHint, setTilesOfflineHint] = useState(false);

  useEffect(() => {
    geoDataRef.current = geoData;
  }, [geoData]);
  useEffect(() => {
    routeRef.current = activeRoute;
  }, [activeRoute]);
  useEffect(() => {
    basemapRef.current = basemap;
  }, [basemap]);
  useEffect(() => {
    lightingRef.current = lighting;
  }, [lighting]);
  useEffect(() => {
    onSelectRef.current = onSelectLandmark;
  }, [onSelectLandmark]);

  // Initialize MapLibre GL JS once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // WebGL support guard for graceful 2D fallback
    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl2") || testCanvas.getContext("webgl");
      if (!gl) {
        onWebGLUnavailable();
        return;
      }
    } catch {
      onWebGLUnavailable();
      return;
    }

    const geo = geoDataRef.current;
    const threeController = createThreeCampusController(
      CAMPUS_MODEL_SLOTS,
      {
        boundary:
          geo.boundary.features[0]?.geometry.type === "Polygon"
            ? (geo.boundary.features[0].geometry.coordinates[0] as [number, number][])
            : [],
        paths: geo.paths.features.map((f) => f.geometry.coordinates as [number, number][]),
      },
      lightingRef.current,
      basemapRef.current
    );
    threeRef.current = threeController;

    maplibregl.setWorkerUrl(withBasePath("/maplibre/maplibre-gl-worker.mjs"));

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: buildBaseStyle(basemapRef.current, lightingRef.current),
        center: BUTEX_CENTER,
        zoom: 17.15,
        pitch: 52,
        bearing: -22,
        maxZoom: 20.5,
        minZoom: 14,
        maxPitch: 72,
        attributionControl: false,
      });
    } catch {
      threeController.dispose();
      onWebGLUnavailable();
      return;
    }

    mapRef.current = map;

    const emitTelemetry = () => {
      const c = map.getCenter();
      onTelemetry({
        lng: c.lng,
        lat: c.lat,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      });
    };

    const markReady = () => {
      if (!readyFiredRef.current) {
        readyFiredRef.current = true;
        onReady();
      }
    };

    // Never trap the user on the loader if remote raster tiles are blocked/slow
    const failsafeTimer = setTimeout(markReady, 1800);

    let tileErrorCount = 0;
    map.on("error", (ev: { error?: { message?: string } }) => {
      const msg = String(ev?.error?.message || "");
      if (msg.toLowerCase().includes("tile") || msg.includes("basemaps") || msg.includes("arcgisonline")) {
        tileErrorCount += 1;
        if (tileErrorCount >= 2) {
          setTilesOfflineHint(true);
        }
      }
    });

    map.on("load", () => {
      attachCampusOverlayLayers(
        map,
        geoDataRef.current,
        routeRef.current,
        basemapRef.current,
        lightingRef.current,
        threeController
      );
      emitTelemetry();
      markReady();

      map.on("click", (e: MapMouseEvent) => {
        const picked = threeController.pick(e.point);
        if (picked) onSelectRef.current(picked);
      });
      map.on("mousemove", (e: MapMouseEvent) => {
        map.getCanvas().style.cursor = threeController.pick(e.point) ? "pointer" : "";
      });
    });

    // Keep each label just above its roof as the camera moves
    map.on("render", () => {
      markersRef.current.forEach((marker, id) => {
        const roof = threeController.roofScreenPoint(id);
        if (!roof) return;
        const ground = map.project(marker.getLngLat());
        const dx = Math.round(roof.x - ground.x);
        const dy = Math.round(roof.y - ground.y);
        const current = marker.getOffset();
        if (current.x !== dx || current.y !== dy) marker.setOffset([dx, dy]);
      });
    });

    map.on("move", emitTelemetry);
    map.on("dragstart", () => onOrbitChange(false));
    map.on("wheel", () => onOrbitChange(false));

    const markersMap = markersRef.current;

    return () => {
      clearTimeout(failsafeTimer);
      if (orbitRafRef.current) cancelAnimationFrame(orbitRafRef.current);
      markersMap.forEach((m) => m.remove());
      markersMap.clear();
      routeMarkersRef.current.forEach((m) => m.remove());
      routeMarkersRef.current = [];
      map.remove();
      threeController.dispose();
      mapRef.current = null;
      threeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasStyleInitializedRef = useRef(false);

  // Re-apply base style cleanly on basemap or lighting toggle while keeping overlays
  useEffect(() => {
    const map = mapRef.current;
    const threeController = threeRef.current;
    if (!map || !threeController) return;

    if (!hasStyleInitializedRef.current) {
      hasStyleInitializedRef.current = true;
      return;
    }

    threeController.setLighting(lighting);
    threeController.setBasemap(basemap);
    setTilesOfflineHint(false);

    const onStyleLoad = () => {
      attachCampusOverlayLayers(
        map,
        geoDataRef.current,
        routeRef.current,
        basemap,
        lighting,
        threeController
      );
    };

    map.setStyle(buildBaseStyle(basemap, lighting), { diff: false });
    map.once("style.load", onStyleLoad);
  }, [basemap, lighting]);

  // Keep GeoJSON sources synced when OSM live footprints arrive
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getSource("campus-buildings")) return;

    (map.getSource("campus-boundary") as GeoJSONSource | undefined)?.setData(
      geoData.boundary
    );
    const split = splitBuildings(geoData);
    (map.getSource("campus-buildings") as GeoJSONSource | undefined)?.setData(split.open);
    (map.getSource("covered-footprints") as GeoJSONSource | undefined)?.setData(split.covered);
    (map.getSource("campus-paths") as GeoJSONSource | undefined)?.setData(
      geoData.paths
    );
  }, [geoData]);

  // Sync selected landmark in Three.js layer
  useEffect(() => {
    threeRef.current?.setSelectedLandmark(selectedLandmarkId);
  }, [selectedLandmarkId]);

  // Render crisp minimal HTML pins for verified coordinate landmarks only
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    const dark = lighting === "night" || basemap === "satellite";

    for (const lm of landmarks) {
      if (!lm.coordinates) continue;
      const isSelected = lm.id === selectedLandmarkId;
      const meta = CATEGORY_META[lm.category];
      const dotColor = dark ? meta.colorNight : meta.colorDay;

      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", `Inspect ${lm.name}`);
      el.className = "butex-marker-btn";
      const estimated = lm.geometryAccuracy === "estimated-placement" || lm.geometryAccuracy === "approximate-point";
      el.style.cssText = `
        display: flex;
        align-items: center;
        gap: 6px;
        padding: ${isSelected ? "5px 10px 5px 7px" : "4px 8px 4px 6px"};
        border-radius: 999px;
        border: 1px ${estimated ? "dashed" : "solid"} ${isSelected ? "#3b9dff" : dark ? "rgba(244,241,233,0.22)" : "rgba(22,34,38,0.16)"};
        background: ${isSelected ? "#142126" : dark ? "rgba(15,26,30,0.86)" : "rgba(250,248,242,0.92)"};
        color: ${isSelected ? "#f4f1e9" : dark ? "#eef2ef" : "#162226"};
        font-size: 11px;
        font-weight: ${isSelected ? "600" : "500"};
        letter-spacing: 0.01em;
        white-space: nowrap;
        cursor: pointer;
        box-shadow: ${isSelected ? "0 8px 24px rgba(0,0,0,0.34)" : "0 4px 12px rgba(0,0,0,0.18)"};
        backdrop-filter: blur(8px);
        transition: border-color 140ms ease;
      `;

      const dot = document.createElement("span");
      dot.style.cssText = `
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
        background: ${isSelected ? "#3b9dff" : dotColor};
        box-shadow: 0 0 0 2px ${isSelected ? "rgba(59,157,255,0.35)" : "transparent"};
      `;

      const label = document.createElement("span");
      label.textContent = (estimated ? "≈ " : "") + lm.shortName;
      if (lm.category === "hall") {
        // Distinct residential-hall marker: square "H" badge instead of a dot
        dot.textContent = "H";
        dot.style.width = dot.style.height = "14px";
        dot.style.borderRadius = "4px";
        dot.style.color = "#fff";
        dot.style.fontSize = "9px";
        dot.style.fontWeight = "700";
        dot.style.display = "grid";
        dot.style.placeItems = "center";
      }
      el.style.display = showLabels || isSelected ? "flex" : "none";

      el.appendChild(dot);
      el.appendChild(label);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectRef.current(lm.id);
      });

      const marker = new maplibregl.Marker({
        element: el,
        anchor: "bottom",
        offset: [0, -10],
      })
        .setLngLat(lm.coordinates)
        .addTo(map);

      markersRef.current.set(lm.id, marker);
    }
    map.triggerRepaint();
  }, [landmarks, selectedLandmarkId, lighting, basemap, showLabels]);

  // Update active route geometry + origin/destination badges
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const src = map.getSource("campus-route") as GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: "FeatureCollection",
        features: activeRoute
          ? [
              {
                type: "Feature",
                properties: {},
                geometry: {
                  type: "LineString",
                  coordinates: activeRoute.coordinates,
                },
              },
            ]
          : [],
      });
    }

    routeMarkersRef.current.forEach((m) => m.remove());
    routeMarkersRef.current = [];

    if (activeRoute && activeRoute.coordinates.length >= 2) {
      const start = activeRoute.coordinates[0];
      const end = activeRoute.coordinates[activeRoute.coordinates.length - 1];

      const makeEndpoint = (text: string, bg: string) => {
        const el = document.createElement("div");
        el.textContent = text;
        el.style.cssText = `
          width: 22px;
          height: 22px;
          border-radius: 999px;
          background: ${bg};
          color: #f4f1e9;
          font-size: 10px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #f4f1e9;
          box-shadow: 0 4px 12px rgba(0,0,0,0.35);
        `;
        return el;
      };

      routeMarkersRef.current.push(
        new maplibregl.Marker({ element: makeEndpoint("A", "#285c60") })
          .setLngLat(start)
          .addTo(map),
        new maplibregl.Marker({ element: makeEndpoint("B", "#c77a46") })
          .setLngLat(end)
          .addTo(map)
      );

      // Fit camera smoothly around active route
      const bounds = activeRoute.coordinates.reduce(
        (b, coord) => b.extend(coord),
        new maplibregl.LngLatBounds(start, start)
      );
      map.fitBounds(bounds, {
        padding: { top: 110, bottom: 130, left: 80, right: 380 },
        maxZoom: 18,
        duration: 850,
      });
    }
  }, [activeRoute]);

  // Execute camera controls
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cameraAction) return;

    if (cameraAction.type === "flyTo" && cameraAction.coordinates) {
      map.flyTo({
        center: cameraAction.coordinates,
        zoom: cameraAction.zoom ?? 18.2,
        // Keep the building clear of the details panel
        offset: window.innerWidth >= 640 ? [-180, 20] : [0, -window.innerHeight * 0.16],
        pitch: cameraAction.pitch ?? 54,
        duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1400,
        essential: true,
      });
    } else if (cameraAction.type === "zoomIn") {
      map.zoomIn({ duration: 300 });
    } else if (cameraAction.type === "zoomOut") {
      map.zoomOut({ duration: 300 });
    } else if (cameraAction.type === "resetNorth") {
      map.easeTo({ bearing: 0, pitch: 0, duration: 600 });
    } else if (cameraAction.type === "togglePitch") {
      const nextPitch = map.getPitch() > 25 ? 0 : 54;
      map.easeTo({ pitch: nextPitch, duration: 600 });
    } else if (cameraAction.type === "recenter") {
      map.flyTo({
        center: BUTEX_CENTER,
        zoom: 17.15,
        pitch: 52,
        bearing: -22,
        duration: 900,
      });
    }
  }, [cameraAction]);

  // Gentle architectural orbit tour
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!isOrbiting) {
      if (orbitRafRef.current) {
        cancelAnimationFrame(orbitRafRef.current);
        orbitRafRef.current = null;
      }
      return;
    }

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      map.setBearing((map.getBearing() + dt * 7.5) % 360);
      orbitRafRef.current = requestAnimationFrame(tick);
    };
    orbitRafRef.current = requestAnimationFrame(tick);

    return () => {
      if (orbitRafRef.current) cancelAnimationFrame(orbitRafRef.current);
    };
  }, [isOrbiting]);

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        id="butex-3d-map-canvas"
        className="h-full w-full"
        aria-label="Interactive 3D map of Bangladesh University of Textiles"
      />
      {tilesOfflineHint && (
        <div
          className={`pointer-events-none fixed bottom-16 left-4 z-10 max-w-xs rounded-lg border px-3 py-1.5 text-[11px] leading-snug backdrop-blur-md ${
            lighting === "night" || basemap === "satellite"
              ? "border-amber-300/25 bg-[#0f1a1e]/85 text-amber-100"
              : "border-amber-900/20 bg-[#f6f3ec]/90 text-amber-950"
          }`}
        >
          Basemap tiles are currently unreachable. Displaying interactive drafting
          grid with verified GeoJSON anchors.
        </div>
      )}
    </div>
  );
}
