"use client";

import { AlertTriangle, ArrowUpDown, Clock, Navigation, Route, X } from "lucide-react";
import type {
  BasemapMode,
  CampusLandmark,
  LightingMode,
  RouteResult,
} from "@/lib/types";
import { formatDistance } from "@/lib/geo";

interface RoutePanelProps {
  routableLandmarks: CampusLandmark[];
  fromId: string;
  toId: string;
  onChangeFrom: (id: string) => void;
  onChangeTo: (id: string) => void;
  onSwap: () => void;
  onClear: () => void;
  onClose: () => void;
  activeRoute: RouteResult | null;
  lighting: LightingMode;
  basemap: BasemapMode;
}

export function RoutePanel({
  routableLandmarks,
  fromId,
  toId,
  onChangeFrom,
  onChangeTo,
  onSwap,
  onClear,
  onClose,
  activeRoute,
  lighting,
  basemap,
}: RoutePanelProps) {
  const dark = lighting === "night" || basemap === "satellite";
  const surface = dark
    ? "border-white/14 bg-[#0f1a1e]/92 text-[#f4f1e9] shadow-[0_18px_48px_rgba(0,0,0,0.48)]"
    : "border-[#162226]/12 bg-[#faf8f2]/95 text-[#162226] shadow-[0_18px_44px_rgba(22,34,38,0.18)]";
  const muted = dark ? "text-[#f4f1e9]/62" : "text-[#162226]/62";
  const selectCls = dark
    ? "border-white/14 bg-[#16262b] text-[#f4f1e9]"
    : "border-[#162226]/15 bg-white text-[#162226]";

  return (
    <section
      id="campus-route-panel"
      aria-label="Campus route navigation"
      className={`fixed left-3 top-[118px] z-30 w-[calc(100vw-1.5rem)] max-w-[356px] rounded-2xl border p-4 backdrop-blur-lg sm:left-4 sm:top-[116px] ${surface}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-[#c77a46]" />
          <h2 className="text-sm font-semibold tracking-tight">
            Campus Wayfinding
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={`flex h-7 w-7 items-center justify-center rounded-lg ${
            dark ? "hover:bg-white/10" : "hover:bg-black/6"
          }`}
          aria-label="Close route panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-2.5">
        <div>
          <label
            htmlFor="route-from-select"
            className={`mb-1 block font-mono text-[10px] uppercase tracking-wider ${muted}`}
          >
            Start (A)
          </label>
          <select
            id="route-from-select"
            value={fromId}
            onChange={(e) => onChangeFrom(e.target.value)}
            className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${selectCls}`}
          >
            {routableLandmarks.map((l) => (
              <option key={l.id} value={l.id}>
                {l.shortName} {l.plusCode ? `(${l.plusCode})` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onSwap}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] transition-colors ${
              dark
                ? "border-white/12 bg-white/6 hover:bg-white/12"
                : "border-[#162226]/12 bg-[#162226]/4 hover:bg-[#162226]/8"
            }`}
          >
            <ArrowUpDown className="h-3 w-3" />
            Swap
          </button>
        </div>

        <div>
          <label
            htmlFor="route-to-select"
            className={`mb-1 block font-mono text-[10px] uppercase tracking-wider ${muted}`}
          >
            Destination (B)
          </label>
          <select
            id="route-to-select"
            value={toId}
            onChange={(e) => onChangeTo(e.target.value)}
            className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${selectCls}`}
          >
            {routableLandmarks.map((l) => (
              <option key={l.id} value={l.id}>
                {l.shortName} {l.plusCode ? `(${l.plusCode})` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeRoute ? (
        <div
          className={`mt-4 rounded-xl border p-3 ${
            dark
              ? "border-white/12 bg-white/5"
              : "border-[#162226]/10 bg-[#162226]/[0.03]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">
              <Route className="h-4 w-4 text-[#c77a46]" />
              {formatDistance(activeRoute.distanceMeters)}
            </div>
            <div className={`flex items-center gap-1 font-mono text-xs tabular-nums ${muted}`}>
              <Clock className="h-3.5 w-3.5" />~{activeRoute.walkingMinutes} min walk
            </div>
          </div>
          {activeRoute.hasApproximateSegments && (
            <p className={`mt-2 flex items-start gap-1.5 text-[11px] leading-snug ${muted}`}>
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c77a46]" />
              <span>
                Approximate schematic corridor connecting verified Plus Code anchors. Run{" "}
                <strong className="text-current">OSM Sync</strong> for mapped street/footpath alignments.
              </span>
            </p>
          )}
          <button
            type="button"
            onClick={onClear}
            className={`mt-2.5 w-full rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
              dark
                ? "border-white/12 hover:bg-white/10"
                : "border-[#162226]/12 hover:bg-[#162226]/6"
            }`}
          >
            Clear Route
          </button>
        </div>
      ) : (
        <p className={`mt-3 text-[11px] ${muted}`}>
          Select two distinct verified locations to visualize campus walking distance and direction.
        </p>
      )}
    </section>
  );
}
