"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  Navigation,
  X,
} from "lucide-react";
import type {
  BasemapMode,
  CampusLandmark,
  DepartmentRecord,
  LightingMode,
} from "@/lib/types";
import { CATEGORY_META } from "@/data/campus-data";
import { getBuildingSpec } from "@/data/building-specs";
import { formatCoord } from "@/lib/geo";

interface LandmarkInspectorProps {
  landmark: CampusLandmark;
  departments: DepartmentRecord[];
  lighting: LightingMode;
  basemap: BasemapMode;
  onClose: () => void;
  onFlyTo: (coords: [number, number]) => void;
  onNavigateTo: (landmarkId: string) => void;
}

const ACCURACY_LABELS: Record<
  CampusLandmark["geometryAccuracy"],
  { label: string; isVerified: boolean }
> = {
  "verified-point": { label: "Verified Coordinate Anchor", isVerified: true },
  "approximate-point": { label: "Approximate Position", isVerified: false },
  "estimated-placement": { label: "Estimated Placement, Not Confirmed", isVerified: false },
  "osm-footprint": { label: "OpenStreetMap Footprint", isVerified: true },
  "glb-model": { label: "Verified Blender GLB Model", isVerified: true },
  "approximate-boundary": { label: "Approximate Envelope", isVerified: false },
  "placeholder-massing": { label: "Approximate Placeholder Massing", isVerified: false },
  "pending-verification": { label: "Exact Coordinates Pending Verification", isVerified: false },
};

export function LandmarkInspector({
  landmark,
  departments,
  lighting,
  basemap,
  onClose,
  onFlyTo,
  onNavigateTo,
}: LandmarkInspectorProps) {
  const dark = lighting === "night" || basemap === "satellite";
  const acc = ACCURACY_LABELS[landmark.geometryAccuracy];
  const meta = CATEGORY_META[landmark.category];
  const linkedDepts = landmark.departments
    ? departments.filter((d) => landmark.departments?.includes(d.code))
    : [];

  const surface = dark
    ? "border-white/14 bg-[#0f1a1e]/92 text-[#f4f1e9] shadow-[0_18px_48px_rgba(0,0,0,0.48)]"
    : "border-[#162226]/12 bg-[#faf8f2]/95 text-[#162226] shadow-[0_18px_44px_rgba(22,34,38,0.18)]";
  const muted = dark ? "text-[#f4f1e9]/65" : "text-[#162226]/65";
  const subtleBox = dark
    ? "border-white/10 bg-white/5"
    : "border-[#162226]/10 bg-[#162226]/[0.03]";

  return (
    <aside
      id="landmark-inspector-panel"
      aria-label={`Details for ${landmark.name}`}
      className={`fixed inset-x-3 bottom-14 z-30 flex max-h-[48dvh] flex-col overflow-hidden rounded-2xl border backdrop-blur-lg sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-20 sm:max-h-[calc(100dvh-7.5rem)] sm:w-[376px] ${surface}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-current/10 px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: dark ? meta.colorNight : meta.colorDay }}
            />
            <span className={`font-mono text-[10px] uppercase tracking-wider ${muted}`}>
              {meta.label}
            </span>
            {landmark.modelStatus === "placeholder" && (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                  dark
                    ? "bg-amber-400/15 text-amber-200"
                    : "bg-amber-700/10 text-amber-900"
                }`}
              >
                Provisional 3D
              </span>
            )}
          </div>
          <h2 className="mt-1 text-base font-semibold leading-tight tracking-tight">
            {landmark.name}
          </h2>
          {landmark.nameBn && (
            <p className={`mt-0.5 font-bengali text-xs ${muted}`}>
              {landmark.nameBn}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
            dark ? "hover:bg-white/10" : "hover:bg-black/6"
          }`}
          aria-label="Close inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-xs leading-relaxed">
        {/* Accuracy Honesty Badge */}
        <div
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 ${
            acc.isVerified
              ? dark
                ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-100"
                : "border-emerald-700/20 bg-emerald-700/8 text-emerald-950"
              : dark
              ? "border-amber-300/25 bg-amber-400/10 text-amber-100"
              : "border-amber-700/25 bg-amber-600/8 text-amber-950"
          }`}
        >
          {acc.isVerified ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
          ) : (
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c77a46]" />
          )}
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wide">
              {acc.label}
            </div>
            {landmark.coordinateSource && (
              <p className="mt-0.5 text-[11px] opacity-85">
                {landmark.coordinateSource}
              </p>
            )}
          </div>
        </div>

        {/* Summary */}
        <p className={dark ? "text-[#f4f1e9]/88" : "text-[#162226]/88"}>
          {landmark.summary}
        </p>

        {/* Actions */}
        {landmark.coordinates && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onFlyTo(landmark.coordinates!)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                dark
                  ? "border-white/15 bg-white/8 hover:bg-white/14"
                  : "border-[#162226]/15 bg-[#162226]/5 hover:bg-[#162226]/10"
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              Focus 3D View
            </button>
            {landmark.routeNodeId && (
              <button
                type="button"
                onClick={() => onNavigateTo(landmark.id)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#c77a46] px-3 py-2 text-xs font-medium text-[#f4f1e9] transition-opacity hover:opacity-90"
              >
                <Navigation className="h-3.5 w-3.5" />
                Navigate Here
              </button>
            )}
          </div>
        )}

        {/* Placeholder Massing Notice */}
        {landmark.placeholderNote && (
          <p className={`rounded-xl border px-3 py-2 text-[11px] ${subtleBox} ${muted}`}>
            <strong className="font-semibold text-current">3D Geometry Note:</strong>{" "}
            {landmark.placeholderNote}
          </p>
        )}

        {getBuildingSpec(landmark.id) && (
          <p className={`rounded-xl border px-3 py-2 text-[11px] ${subtleBox} ${muted}`}>
            <strong className="font-semibold text-current">Modelled floors:</strong>{" "}
            {getBuildingSpec(landmark.id)!.floorsNote}
          </p>
        )}

        {/* Structured Official Facts */}
        <div className={`divide-y divide-current/8 rounded-xl border ${subtleBox}`}>
          {landmark.coordinates && (
            <div className="flex items-start justify-between gap-3 px-3 py-2">
              <span className={`font-mono text-[10px] uppercase ${muted}`}>
                Coordinates
              </span>
              <span className="text-right font-mono text-[11px] tabular-nums">
                {formatCoord(landmark.coordinates[1], "N", "S")},{" "}
                {formatCoord(landmark.coordinates[0], "E", "W")}
              </span>
            </div>
          )}
          {landmark.established && (
            <div className="flex items-start justify-between gap-3 px-3 py-2">
              <span className={`font-mono text-[10px] uppercase ${muted}`}>
                Established
              </span>
              <span className="text-right">{landmark.established}</span>
            </div>
          )}
          {landmark.hours && (
            <div className="flex items-start justify-between gap-3 px-3 py-2">
              <span className={`flex items-center gap-1 font-mono text-[10px] uppercase ${muted}`}>
                <Clock className="h-3 w-3" /> Hours
              </span>
              <span className="text-right">{landmark.hours}</span>
            </div>
          )}
          {landmark.details.map((row) => (
            <div
              key={row.label}
              className="flex items-start justify-between gap-3 px-3 py-2"
            >
              <span className={`shrink-0 font-mono text-[10px] uppercase ${muted}`}>
                {row.label}
              </span>
              <span className="text-right">{row.value}</span>
            </div>
          ))}
        </div>

        {/* Linked Departments (Academic Hub) */}
        {linkedDepts.length > 0 && (
          <div>
            <h3 className={`mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider ${muted}`}>
              Departments ({linkedDepts.length})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {linkedDepts.map((d) => (
                <a
                  key={d.code}
                  href={d.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={d.name}
                  className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                    dark
                      ? "border-white/12 bg-white/6 hover:border-[#4eb0b5]"
                      : "border-[#162226]/12 bg-[#162226]/4 hover:border-[#285c60]"
                  }`}
                >
                  {d.code}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Permitted / Wikimedia Photo References */}
        {landmark.media && landmark.media.length > 0 && (
          <div className="space-y-2">
            <h3 className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${muted}`}>
              Photographic References
            </h3>
            {landmark.media.map((m) => (
              <a
                key={m.sourcePageUrl}
                href={m.sourcePageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`block rounded-xl border p-3 transition-colors ${subtleBox} ${
                  dark ? "hover:border-white/25" : "hover:border-[#162226]/25"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 font-medium">
                    <ImageIcon className="h-3.5 w-3.5 text-[#c77a46]" />
                    <span>{m.title}</span>
                  </div>
                  <ExternalLink className={`h-3.5 w-3.5 shrink-0 ${muted}`} />
                </div>
                <p className={`mt-1 text-[11px] ${muted}`}>{m.caption}</p>
                <p className="mt-1 font-mono text-[10px] text-[#c77a46]">
                  {m.attribution}
                  {m.license ? ` · ${m.license}` : ""}
                </p>
              </a>
            ))}
          </div>
        )}

        {/* Official Links */}
        {landmark.officialLinks.length > 0 && (
          <div className="space-y-1.5">
            <h3 className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${muted}`}>
              Official & Verified Links
            </h3>
            {landmark.officialLinks.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${subtleBox} ${
                  dark ? "hover:bg-white/10" : "hover:bg-[#162226]/6"
                }`}
              >
                <span className="truncate">{link.label}</span>
                <ExternalLink className={`h-3.5 w-3.5 shrink-0 ${muted}`} />
              </a>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
