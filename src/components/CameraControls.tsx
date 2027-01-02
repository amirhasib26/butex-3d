"use client";

import {
  Box,
  Compass,
  Crosshair,
  Maximize,
  Tag,
  Minus,
  Pause,
  Play,
  Plus,
} from "lucide-react";
import type { BasemapMode, CameraTelemetry, LightingMode, ViewDimension } from "@/lib/types";
import { formatCoord } from "@/lib/geo";

interface CameraControlsProps {
  telemetry: CameraTelemetry;
  viewDimension: ViewDimension;
  lighting: LightingMode;
  basemap: BasemapMode;
  isOrbiting: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetNorth: () => void;
  onTogglePitch: () => void;
  onRecenter: () => void;
  onToggleOrbit: () => void;
  onOpenAttribution: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
}

export function CameraControls({
  telemetry,
  viewDimension,
  lighting,
  basemap,
  isOrbiting,
  onZoomIn,
  onZoomOut,
  onResetNorth,
  onTogglePitch,
  onRecenter,
  onToggleOrbit,
  onOpenAttribution,
  showLabels,
  onToggleLabels,
}: CameraControlsProps) {
  const dark = lighting === "night" || basemap === "satellite";
  const glass = dark
    ? "border-white/14 bg-[#0f1a1e]/82 text-[#f4f1e9] shadow-[0_10px_28px_rgba(0,0,0,0.34)]"
    : "border-[#162226]/12 bg-[#faf8f2]/88 text-[#162226] shadow-[0_8px_24px_rgba(22,34,38,0.12)]";
  const hover = dark ? "hover:bg-white/10" : "hover:bg-[#162226]/6";
  const muted = dark ? "text-[#f4f1e9]/62" : "text-[#162226]/62";

  const toggleFullscreen = () => {
    // Not available on iPhone Safari; the optional call makes it a no-op there
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const button = `flex h-8 w-8 items-center justify-center rounded-xl transition-colors`;

  return (
    <>
      {/* Bottom-Left Live Coordinate Telemetry & Attribution */}
      <div
        className={`fixed bottom-3 left-3 z-20 flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border px-3 py-1.5 font-mono text-[10px] backdrop-blur-md sm:bottom-4 sm:left-4 ${glass}`}
      >
        <span className="tabular-nums">
          {formatCoord(telemetry.lat, "N", "S")} ·{" "}
          {formatCoord(telemetry.lng, "E", "W")}
        </span>
        {viewDimension === "3d" && (
          <span className={`hidden sm:inline tabular-nums ${muted}`}>
            Z {telemetry.zoom.toFixed(1)} · P {Math.round(telemetry.pitch)}° · B{" "}
            {Math.round(((telemetry.bearing % 360) + 360) % 360)}°
          </span>
        )}
        <span className={dark ? "text-white/20" : "text-black/20"}>|</span>
        <button
          type="button"
          onClick={onOpenAttribution}
          className={`underline-offset-2 hover:underline ${muted}`}
        >
          © OSM · CARTO / Esri · BUTEX Sources
        </button>
      </div>

      {/* Bottom-Right Camera Stack (3D view) */}
        <div
          aria-label="Map controls"
          className={`fixed bottom-3 right-3 z-20 flex flex-col gap-1 rounded-2xl border p-1.5 backdrop-blur-md sm:bottom-4 sm:right-4 ${glass}`}
        >
        <button
          type="button"
          onClick={onToggleLabels}
          aria-pressed={showLabels}
          aria-label="Show or hide building labels"
          title="Show or hide building labels"
          className={`${button} ${showLabels ? "text-[#3b9dff]" : ""} ${hover}`}
        >
          <Tag className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="Toggle full screen"
          title="Toggle full screen"
          className={`${button} ${hover}`}
        >
          <Maximize className="h-4 w-4" />
        </button>
          {viewDimension === "3d" && (
          <>
          <div className={`my-0.5 h-px ${dark ? "bg-white/12" : "bg-[#162226]/12"}`} />
          <button
            type="button"
            onClick={onZoomIn}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${hover}`}
            title="Zoom in"
            aria-label="Zoom in"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${hover}`}
            title="Zoom out"
            aria-label="Zoom out"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className={`my-0.5 h-px ${dark ? "bg-white/12" : "bg-[#162226]/12"}`} />
          <button
            type="button"
            onClick={onTogglePitch}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${hover}`}
            title="Toggle Isometric 3D / Top-Down"
            aria-label="Toggle camera pitch"
          >
            <Box className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onResetNorth}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${hover}`}
            title="Reset North & Top-Down"
            aria-label="Reset north bearing"
          >
            <Compass className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onRecenter}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${hover}`}
            title="Recenter on BUTEX Campus"
            aria-label="Recenter on campus"
          >
            <Crosshair className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleOrbit}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
              isOrbiting ? "bg-[#c77a46] text-[#f4f1e9]" : hover
            }`}
            title={isOrbiting ? "Pause Orbit Tour" : "Start Orbit Tour"}
            aria-label="Toggle orbit tour"
          >
            {isOrbiting ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </button>
          </>
          )}
        </div>
    </>
  );
}
