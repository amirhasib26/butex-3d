"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BUNDLED_CAMPUS_GEODATA,
  BUTEX_CENTER,
  BUTEX_DEPARTMENTS,
  CAMPUS_LANDMARKS,
  ROUTE_EDGES,
  ROUTE_NODES,
} from "@/data/campus-data";
import { getFocusPoint } from "@/data/building-specs";
import { computeCampusRoute } from "@/lib/geo";
import { fetchOsmCampusData, loadCachedOsmData } from "@/lib/osm-sync";
import type {
  BasemapMode,
  CameraTelemetry,
  CampusGeoData,
  LightingMode,
  OsmSyncState,
  ViewDimension,
} from "@/lib/types";
import { CampusMap3D, type MapCameraAction } from "./CampusMap3D";
import { CampusFallback2D } from "./CampusFallback2D";
import { TopControlBar } from "./TopControlBar";
import { CameraControls } from "./CameraControls";
import { LandmarkInspector } from "./LandmarkInspector";
import { RoutePanel } from "./RoutePanel";
import { DirectoryDrawer } from "./DirectoryDrawer";
import { ProvenanceModal } from "./ProvenanceModal";
import { LoadingScreen } from "./LoadingScreen";

export function CampusApp() {
  const [geoData, setGeoData] = useState<CampusGeoData>(BUNDLED_CAMPUS_GEODATA);
  const [viewDimension, setViewDimension] = useState<ViewDimension>("3d");
  const [fallbackReason, setFallbackReason] = useState<string | undefined>();
  const [basemap, setBasemap] = useState<BasemapMode>("map");
  const [lighting, setLighting] = useState<LightingMode>("day");
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(null);
  const [routeOpen, setRouteOpen] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [provenanceOpen, setProvenanceOpen] = useState(false);
  const [isOrbiting, setIsOrbiting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  const [routeFromId, setRouteFromId] = useState("main-gate");
  const [routeToId, setRouteToId] = useState("academic-hub");
  const [routeActive, setRouteActive] = useState(false);

  const [cameraAction, setCameraAction] = useState<MapCameraAction | null>(null);
  const actionNonceRef = useRef(0);

  const [telemetry, setTelemetry] = useState<CameraTelemetry>({
    lng: BUTEX_CENTER[0],
    lat: BUTEX_CENTER[1],
    zoom: 17.15,
    pitch: 52,
    bearing: -22,
  });

  const [osmSync, setOsmSync] = useState<OsmSyncState>({
    status: "idle",
    sourceLabel: "Bundled Verified Anchors",
    buildingCount: 0,
    pathCount: 0,
    hasCampusPolygon: false,
  });

  const dispatchCamera = useCallback(
    (action: Omit<MapCameraAction, "nonce">) => {
      actionNonceRef.current += 1;
      setCameraAction({ ...action, nonce: actionNonceRef.current });
    },
    []
  );

  const handleOsmSync = useCallback(async () => {
    setOsmSync((prev) => ({
      ...prev,
      status: "loading",
      errorMessage: undefined,
    }));
    try {
      const payload = await fetchOsmCampusData(BUTEX_CENTER);
      setGeoData(payload.data);
      setOsmSync({
        status: "synced",
        sourceLabel: "OpenStreetMap Overpass (ODbL)",
        lastSyncedAt: payload.fetchedAt,
        buildingCount: payload.buildingCount,
        pathCount: payload.pathCount,
        hasCampusPolygon: payload.hasCampusPolygon,
      });
    } catch (err) {
      setOsmSync((prev) => ({
        ...prev,
        status: "error",
        errorMessage:
          err instanceof Error
            ? err.message
            : "Could not reach Overpass API; showing bundled verified anchors.",
      }));
    }
  }, []);

  // Load cached OSM footprints if previously synced in this browser
  useEffect(() => {
    const cached = loadCachedOsmData();
    if (cached && cached.data.isOsmLive) {
      setGeoData(cached.data);
      setOsmSync({
        status: "synced",
        sourceLabel: "OpenStreetMap Overpass (Cached)",
        lastSyncedAt: cached.fetchedAt,
        buildingCount: cached.buildingCount,
        pathCount: cached.pathCount,
        hasCampusPolygon: cached.hasCampusPolygon,
      });
    }
  }, []);

  const selectedLandmark = useMemo(
    () => CAMPUS_LANDMARKS.find((l) => l.id === selectedLandmarkId) ?? null,
    [selectedLandmarkId]
  );

  const routableLandmarks = useMemo(
    () => CAMPUS_LANDMARKS.filter((l) => Boolean(l.routeNodeId)),
    []
  );

  const activeRoute = useMemo(() => {
    if (!routeActive && !routeOpen) return null;
    if (!routeActive) return null;
    return computeCampusRoute(
      routeFromId,
      routeToId,
      ROUTE_NODES,
      ROUTE_EDGES,
      CAMPUS_LANDMARKS
    );
  }, [routeActive, routeOpen, routeFromId, routeToId]);

  const handleSelectLandmark = useCallback(
    (id: string | null) => {
      setSelectedLandmarkId(id);
      if (id) {
        const lm = CAMPUS_LANDMARKS.find((l) => l.id === id);
        if (lm?.coordinates && viewDimension === "3d") {
          setIsOrbiting(false);
          dispatchCamera({
            type: "flyTo",
            coordinates: getFocusPoint(lm.id, lm.coordinates),
            zoom: 18.6,
            pitch: 56,
          });
        }
      }
    },
    [dispatchCamera, viewDimension]
  );

  const handleNavigateTo = useCallback((landmarkId: string) => {
    setRouteToId(landmarkId);
    if (landmarkId === "main-gate") {
      setRouteFromId("academic-hub");
    }
    setRouteOpen(true);
    setDirectoryOpen(false);
    setRouteActive(true);
  }, []);

  const handleWebGLUnavailable = useCallback(() => {
    setFallbackReason(
      "WebGL 3D rendering is unavailable on this browser/device. Switched to interactive 2D geographic view."
    );
    setViewDimension("2d");
    setIsLoading(false);
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden select-none">
      {/* Primary Full-Screen Map Viewport */}
      {viewDimension === "3d" ? (
        <CampusMap3D
          geoData={geoData}
          landmarks={CAMPUS_LANDMARKS}
          selectedLandmarkId={selectedLandmarkId}
          onSelectLandmark={handleSelectLandmark}
          basemap={basemap}
          lighting={lighting}
          activeRoute={activeRoute}
          cameraAction={cameraAction}
          isOrbiting={isOrbiting}
          showLabels={showLabels}
          onOrbitChange={setIsOrbiting}
          onTelemetry={setTelemetry}
          onReady={() => setIsLoading(false)}
          onWebGLUnavailable={handleWebGLUnavailable}
        />
      ) : (
        <CampusFallback2D
          geoData={geoData}
          landmarks={CAMPUS_LANDMARKS}
          selectedLandmarkId={selectedLandmarkId}
          onSelectLandmark={handleSelectLandmark}
          activeRoute={activeRoute}
          lighting={lighting}
          reason={fallbackReason}
          showLabels={showLabels}
        />
      )}

      {/* Floating Top Control HUD */}
      <TopControlBar
        landmarks={CAMPUS_LANDMARKS}
        departments={BUTEX_DEPARTMENTS}
        viewDimension={viewDimension}
        onChangeViewDimension={(v) => {
          setViewDimension(v);
          if (v === "2d") {
            setIsLoading(false);
            setIsOrbiting(false);
          } else {
            setFallbackReason(undefined);
          }
        }}
        basemap={basemap}
        onChangeBasemap={setBasemap}
        lighting={lighting}
        onToggleLighting={() =>
          setLighting((prev) => (prev === "day" ? "night" : "day"))
        }
        routeOpen={routeOpen}
        onToggleRoute={() => {
          setRouteOpen((prev) => {
            const next = !prev;
            if (next) {
              setDirectoryOpen(false);
              setRouteActive(true);
            }
            return next;
          });
        }}
        directoryOpen={directoryOpen}
        onToggleDirectory={() => {
          setDirectoryOpen((prev) => {
            const next = !prev;
            if (next) setRouteOpen(false);
            return next;
          });
        }}
        onOpenProvenance={() => setProvenanceOpen(true)}
        onSelectLandmark={handleSelectLandmark}
        osmSync={osmSync}
        onSyncOsm={handleOsmSync}
      />

      {/* Left Route Panel */}
      {routeOpen && (
        <RoutePanel
          routableLandmarks={routableLandmarks}
          fromId={routeFromId}
          toId={routeToId}
          onChangeFrom={(id) => {
            setRouteFromId(id);
            setRouteActive(true);
          }}
          onChangeTo={(id) => {
            setRouteToId(id);
            setRouteActive(true);
          }}
          onSwap={() => {
            setRouteFromId(routeToId);
            setRouteToId(routeFromId);
            setRouteActive(true);
          }}
          onClear={() => {
            setRouteActive(false);
            setRouteOpen(false);
          }}
          onClose={() => setRouteOpen(false)}
          activeRoute={activeRoute}
          lighting={lighting}
          basemap={basemap}
        />
      )}

      {/* Left Directory Drawer */}
      {directoryOpen && (
        <DirectoryDrawer
          landmarks={CAMPUS_LANDMARKS}
          departments={BUTEX_DEPARTMENTS}
          selectedLandmarkId={selectedLandmarkId}
          lighting={lighting}
          basemap={basemap}
          onSelectLandmark={handleSelectLandmark}
          onClose={() => setDirectoryOpen(false)}
        />
      )}

      {/* Right / Bottom-Sheet Landmark Inspector */}
      {selectedLandmark && (
        <LandmarkInspector
          landmark={selectedLandmark}
          departments={BUTEX_DEPARTMENTS}
          lighting={lighting}
          basemap={basemap}
          onClose={() => setSelectedLandmarkId(null)}
          onFlyTo={(coords) => {
            setViewDimension("3d");
            setIsOrbiting(false);
            dispatchCamera({
              type: "flyTo",
              coordinates: getFocusPoint(selectedLandmark.id, coords),
              zoom: 18.8,
              pitch: 60,
            });
          }}
          onNavigateTo={handleNavigateTo}
        />
      )}

      {/* Inline Toast for OSM Sync feedback */}
      {osmSync.status === "error" && osmSync.errorMessage && (
        <div className="fixed bottom-16 right-16 z-30 max-w-xs rounded-xl border border-amber-400/30 bg-[#0f1a1e]/92 px-3 py-2 text-[11px] text-amber-100 shadow-lg backdrop-blur-md">
          OSM Sync unavailable: {osmSync.errorMessage}. Continuing with verified bundled anchors.
        </div>
      )}

      {/* Bottom Telemetry & 3D Camera Controls */}
      <CameraControls
        telemetry={telemetry}
        viewDimension={viewDimension}
        lighting={lighting}
        basemap={basemap}
        isOrbiting={isOrbiting}
        onZoomIn={() => dispatchCamera({ type: "zoomIn" })}
        onZoomOut={() => dispatchCamera({ type: "zoomOut" })}
        onResetNorth={() => {
          setIsOrbiting(false);
          dispatchCamera({ type: "resetNorth" });
        }}
        onTogglePitch={() => dispatchCamera({ type: "togglePitch" })}
        onRecenter={() => {
          setIsOrbiting(false);
          dispatchCamera({ type: "recenter" });
        }}
        onToggleOrbit={() => setIsOrbiting((prev) => !prev)}
        onOpenAttribution={() => setProvenanceOpen(true)}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((prev) => !prev)}
      />

      {/* About / Data Provenance Modal */}
      <ProvenanceModal
        open={provenanceOpen}
        onClose={() => setProvenanceOpen(false)}
        lighting={lighting}
        basemap={basemap}
        osmSync={osmSync}
      />

      {/* Initial Loading Overlay */}
      <LoadingScreen visible={isLoading} />
    </main>
  );
}
