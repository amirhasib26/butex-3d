"use client";

import { useMemo } from "react";
import type {
  CampusGeoData,
  CampusLandmark,
  LightingMode,
  LngLat,
  RouteResult,
} from "@/lib/types";
import { CATEGORY_META } from "@/data/campus-data";
import { formatDistance } from "@/lib/geo";

interface CampusFallback2DProps {
  geoData: CampusGeoData;
  landmarks: CampusLandmark[];
  selectedLandmarkId: string | null;
  onSelectLandmark: (id: string) => void;
  activeRoute: RouteResult | null;
  lighting: LightingMode;
  reason?: string;
  showLabels: boolean;
}

/**
 * Lightweight, zero-WebGL interactive SVG schematic fallback.
 * Strictly projects real WGS84 coordinates onto a local tangent plane so
 * relative distances and bearings remain geographically faithful.
 */
export function CampusFallback2D({
  geoData,
  landmarks,
  selectedLandmarkId,
  onSelectLandmark,
  activeRoute,
  lighting,
  reason,
  showLabels,
}: CampusFallback2DProps) {
  const dark = lighting === "night";

  // Bounds cover the main campus and all four halls, at equal x/y scale
  const bounds = useMemo(() => {
    return {
      minLng: 90.3971,
      maxLng: 90.40684,
      minLat: 23.759,
      maxLat: 23.7647,
    };
  }, []);

  const W = 1000;
  const H = 640;

  const project = ([lng, lat]: LngLat): [number, number] => {
    const x = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * W;
    const y = H - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * H;
    return [x, y];
  };

  const ringToPath = (ring: LngLat[]) =>
    ring
      .map((pt, i) => {
        const [x, y] = project(pt);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ") + " Z";

  const lineToPath = (coords: LngLat[]) =>
    coords
      .map((pt, i) => {
        const [x, y] = project(pt);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <div
      id="butex-2d-fallback"
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${
        dark ? "bg-[#0e171a] text-[#eef2ef]" : "bg-[#eae6dd] text-[#162226]"
      }`}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-full w-full max-w-[1440px] select-none"
        role="img"
        aria-label="2D geographic schematic map of BUTEX campus"
      >
        <defs>
          <pattern
            id="butex-grid"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke={dark ? "rgba(220,235,235,0.06)" : "rgba(22,34,38,0.07)"}
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#butex-grid)" />

        {/* Campus Boundary */}
        {geoData.boundary.features.map((f, i) => {
          if (f.geometry.type !== "Polygon") return null;
          return (
            <path
              key={i}
              d={ringToPath(f.geometry.coordinates[0] as LngLat[])}
              fill={dark ? "rgba(78,176,181,0.12)" : "rgba(40,92,96,0.09)"}
              stroke={dark ? "#4eb0b5" : "#285c60"}
              strokeWidth="2.5"
              strokeDasharray="8 6"
            />
          );
        })}

        {/* Paths */}
        {geoData.paths.features.map((f, i) => {
          const isArterial = f.properties?.kind === "arterial";
          return (
            <path
              key={i}
              d={lineToPath(f.geometry.coordinates as LngLat[])}
              fill="none"
              stroke={
                isArterial
                  ? dark
                    ? "rgba(220,226,222,0.38)"
                    : "rgba(50,62,65,0.42)"
                  : dark
                  ? "rgba(130,185,188,0.4)"
                  : "rgba(40,92,96,0.38)"
              }
              strokeWidth={isArterial ? 7 : 2.5}
              strokeDasharray={isArterial ? undefined : "5 5"}
              strokeLinecap="round"
            />
          );
        })}

        {/* Building footprints / placeholder plinths */}
        {geoData.buildings.features.map((f, i) => {
          if (f.geometry.type !== "Polygon") return null;
          const isPlaceholder = Boolean(f.properties?.isPlaceholder);
          return (
            <path
              key={i}
              d={ringToPath(f.geometry.coordinates[0] as LngLat[])}
              fill={
                isPlaceholder
                  ? dark
                    ? "rgba(78,176,181,0.16)"
                    : "rgba(40,92,96,0.14)"
                  : dark
                  ? "rgba(120,145,150,0.48)"
                  : "rgba(155,162,155,0.65)"
              }
              stroke={dark ? "rgba(130,185,188,0.5)" : "rgba(40,92,96,0.45)"}
              strokeWidth="1.2"
            />
          );
        })}

        {/* Active route */}
        {activeRoute && (
          <path
            d={lineToPath(activeRoute.coordinates)}
            fill="none"
            stroke="#c77a46"
            strokeWidth="5"
            strokeDasharray="10 6"
            strokeLinecap="round"
          />
        )}

        {/* Compass rose */}
        <g transform="translate(930, 86)">
          <circle
            r="22"
            fill={dark ? "rgba(15,26,30,0.8)" : "rgba(250,248,242,0.86)"}
            stroke={dark ? "rgba(244,241,233,0.2)" : "rgba(22,34,38,0.18)"}
          />
          <polygon points="0,-14 4,2 -4,2" fill="#c77a46" />
          <polygon
            points="0,14 4,2 -4,2"
            fill={dark ? "rgba(244,241,233,0.3)" : "rgba(22,34,38,0.3)"}
          />
          <text
            y="-28"
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fill={dark ? "#f4f1e9" : "#162226"}
          >
            N
          </text>
        </g>

        {/* Verified campus label */}
        <text
          x={project([90.4006, 23.76158])[0]}
          y={project([90.4006, 23.76158])[1]}
          textAnchor="middle"
          fontSize="11"
          letterSpacing="1.6"
          fontWeight="600"
          fill={dark ? "#7fd1d6" : "#285c60"}
        >
          {geoData.isOsmLive
            ? "BUTEX CAMPUS (OSM BOUNDARY)"
            : "APPROXIMATE CAMPUS ENVELOPE (~11.6 ACRES)"}
        </text>

        {/* Avenue label */}
        <text
          x={project([90.39954, 23.7604])[0]}
          y={project([90.39954, 23.7604])[1]}
          textAnchor="middle"
          fontSize="10"
          letterSpacing="1"
          fill={dark ? "rgba(238,242,239,0.55)" : "rgba(22,34,38,0.55)"}
          transform={`rotate(-90, ${project([90.39954, 23.7604])[0]}, ${project([90.39954, 23.7604])[1]})`}
        >
          SHAHEED TAJUDDIN AHMED AVENUE
        </text>

        {/* Interactive Landmark Markers */}
        {landmarks.map((lm) => {
          if (!lm.coordinates) return null;
          const [cx, cy] = project(lm.coordinates);
          const selected = lm.id === selectedLandmarkId;
          const meta = CATEGORY_META[lm.category];
          const color = dark ? meta.colorNight : meta.colorDay;
          return (
            <g
              key={lm.id}
              transform={`translate(${cx}, ${cy})`}
              onClick={() => onSelectLandmark(lm.id)}
              className="cursor-pointer"
            >
              <circle
                r={selected ? 16 : 11}
                fill={selected ? "rgba(199,122,70,0.22)" : "transparent"}
              />
              <circle
                r={selected ? 8 : 6}
                fill={selected ? "#c77a46" : color}
                stroke={dark ? "#0e171a" : "#faf8f2"}
                strokeWidth="2.5"
              />
              {(showLabels || selected) && (
              <text
                y={-14}
                textAnchor="middle"
                fontSize={selected ? "12" : "10.5"}
                fontWeight={selected ? "700" : "600"}
                fill={dark ? "#f4f1e9" : "#162226"}
              >
                {(lm.geometryAccuracy === "estimated-placement" || lm.geometryAccuracy === "approximate-point" ? "≈ " : "") + lm.shortName}
              </text>
              )}
            </g>
          );
        })}

        {/* Graphic scale bar */}
        <g transform="translate(36, 594)">
          <line
            x1="0"
            y1="0"
            x2="100"
            y2="0"
            stroke={dark ? "#f4f1e9" : "#162226"}
            strokeWidth="2"
          />
          <line x1="0" y1="-5" x2="0" y2="5" stroke={dark ? "#f4f1e9" : "#162226"} strokeWidth="1.5" />
          <line x1="100" y1="-5" x2="100" y2="5" stroke={dark ? "#f4f1e9" : "#162226"} strokeWidth="1.5" />
          <text
            x="50"
            y="-9"
            textAnchor="middle"
            fontSize="10"
            fill={dark ? "rgba(244,241,233,0.72)" : "rgba(22,34,38,0.72)"}
          >
            ~{formatDistance(Math.round((100 / W) * (bounds.maxLng - bounds.minLng) * 101800))}
          </text>
        </g>
      </svg>

      {reason && (
        <div
          className={`fixed bottom-16 left-4 z-10 rounded-lg border px-3 py-1.5 text-[11px] backdrop-blur-md ${
            dark
              ? "border-white/15 bg-[#0f1a1e]/85 text-[#eef2ef]/85"
              : "border-black/15 bg-[#faf8f2]/90 text-[#162226]/85"
          }`}
        >
          {reason}
        </div>
      )}
    </div>
  );
}
