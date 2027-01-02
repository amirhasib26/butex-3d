"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Compass,
  Info,
  Layers,
  List,
  Moon,
  Navigation,
  RefreshCw,
  Satellite,
  Search,
  Sun,
  X,
} from "lucide-react";
import type {
  BasemapMode,
  CampusLandmark,
  DepartmentRecord,
  LightingMode,
  OsmSyncState,
  ViewDimension,
} from "@/lib/types";

interface TopControlBarProps {
  landmarks: CampusLandmark[];
  departments: DepartmentRecord[];
  viewDimension: ViewDimension;
  onChangeViewDimension: (v: ViewDimension) => void;
  basemap: BasemapMode;
  onChangeBasemap: (b: BasemapMode) => void;
  lighting: LightingMode;
  onToggleLighting: () => void;
  routeOpen: boolean;
  onToggleRoute: () => void;
  directoryOpen: boolean;
  onToggleDirectory: () => void;
  onOpenProvenance: () => void;
  onSelectLandmark: (id: string) => void;
  osmSync: OsmSyncState;
  onSyncOsm: () => void;
}

export function TopControlBar({
  landmarks,
  departments,
  viewDimension,
  onChangeViewDimension,
  basemap,
  onChangeBasemap,
  lighting,
  onToggleLighting,
  routeOpen,
  onToggleRoute,
  directoryOpen,
  onToggleDirectory,
  onOpenProvenance,
  onSelectLandmark,
  osmSync,
  onSyncOsm,
}: TopControlBarProps) {
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dark = lighting === "night" || basemap === "satellite";

  // Keyboard shortcut: Cmd+K / Ctrl+K or '/'
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape") {
        setSearchFocused(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const lmMatches = landmarks
      .filter((l) =>
        `${l.name} ${l.shortName} ${l.nameBn ?? ""} ${l.category} ${l.address ?? ""} ${l.plusCode ?? ""}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6)
      .map((l) => ({
        key: `lm-${l.id}`,
        title: l.name,
        subtitle: l.coordinates
          ? l.plusCode || l.category
          : "Pending exact coordinates",
        landmarkId: l.id,
        kind: l.coordinates ? "Located" : "Directory",
      }));

    const deptMatches = departments
      .filter((d) =>
        `${d.code} ${d.name} ${d.nameBn ?? ""} ${d.faculty}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 4)
      .map((d) => ({
        key: `dept-${d.code}`,
        title: `${d.code} — ${d.name.replace("Department of ", "")}`,
        subtitle: d.faculty,
        landmarkId: d.buildingId,
        kind: "Dept",
      }));

    return [...lmMatches, ...deptMatches].slice(0, 8);
  }, [query, landmarks, departments]);

  const glass = dark
    ? "border-white/14 bg-[#0f1a1e]/82 text-[#f4f1e9] shadow-[0_10px_30px_rgba(0,0,0,0.34)]"
    : "border-[#162226]/12 bg-[#faf8f2]/88 text-[#162226] shadow-[0_8px_28px_rgba(22,34,38,0.12)]";

  const mutedText = dark ? "text-[#f4f1e9]/62" : "text-[#162226]/62";
  const btnHover = dark ? "hover:bg-white/10" : "hover:bg-[#162226]/6";
  const activeBtn = dark
    ? "bg-[#c77a46] text-[#f4f1e9]"
    : "bg-[#162226] text-[#f4f1e9]";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-2.5 p-3 sm:flex-row sm:items-start sm:justify-between sm:p-4">
      {/* Left Cluster: Brand + Search + Accuracy Status */}
      <div className="pointer-events-auto flex w-full flex-col gap-2 sm:w-auto sm:max-w-[390px]">
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 backdrop-blur-md transition-colors ${glass}`}
        >
          <button
            type="button"
            id="brand-provenance-btn"
            onClick={onOpenProvenance}
            className="flex shrink-0 items-center gap-2 text-left"
            title="About BUTEX 3D & Data Sources"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#285c60] text-[#f4f1e9] font-mono text-xs font-semibold">
              B3D
            </span>
            <div className="hidden sm:block">
              <div className="text-xs font-semibold tracking-tight leading-none">
                BUTEX 3D
              </div>
              <div className={`mt-0.5 font-mono text-[10px] leading-none ${mutedText}`}>
                Tejgaon, Dhaka
              </div>
            </div>
          </button>

          <span
            className={`hidden h-6 w-px sm:block ${
              dark ? "bg-white/12" : "bg-[#162226]/12"
            }`}
          />

          <div className="relative flex flex-1 items-center">
            <Search className={`h-3.5 w-3.5 shrink-0 ${mutedText}`} />
            <input
              ref={inputRef}
              id="campus-search-input"
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onClick={() => setSearchFocused(true)}
              onInput={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search halls, DCE, library, বাংলা..."
              className={`w-full min-w-[140px] bg-transparent px-2 text-xs outline-none placeholder:text-current/45`}
              aria-label="Search campus buildings, departments, and halls"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className={`rounded p-0.5 ${mutedText} ${btnHover}`}
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            id="directory-toggle-btn"
            onClick={onToggleDirectory}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
              directoryOpen ? activeBtn : `${mutedText} ${btnHover}`
            }`}
            title="Campus Directory (Faculties, Departments & Halls)"
            aria-label="Toggle campus directory"
          >
            <List className="h-4 w-4" />
          </button>
        </div>

        {/* Search Dropdown */}
        {searchFocused && query.trim().length > 0 && (
          <div
            className={`overflow-hidden rounded-2xl border backdrop-blur-md ${glass}`}
          >
            {results.length === 0 ? (
              <div className={`px-3.5 py-3 text-xs ${mutedText}`}>
                No matching building, hall, or department found.
              </div>
            ) : (
              <ul className="max-h-72 overflow-y-auto py-1">
                {results.map((r) => (
                  <li key={r.key}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onSelectLandmark(r.landmarkId);
                        setQuery("");
                        setSearchFocused(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left transition-colors ${btnHover}`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium">
                          {r.title}
                        </div>
                        <div className={`truncate font-mono text-[10px] ${mutedText}`}>
                          {r.subtitle}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider ${
                          dark
                            ? "bg-white/10 text-[#f4f1e9]/75"
                            : "bg-[#162226]/8 text-[#162226]/75"
                        }`}
                      >
                        {r.kind}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Data Honesty / Provenance Pill */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            id="accuracy-status-btn"
            onClick={onOpenProvenance}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-tight backdrop-blur-md transition-colors ${glass} ${btnHover}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                osmSync.status === "synced" && osmSync.buildingCount > 0
                  ? "bg-emerald-500"
                  : "bg-[#c77a46]"
              }`}
            />
            <span>
              {osmSync.status === "synced" && osmSync.buildingCount > 0
                ? `OSM Live · ${osmSync.buildingCount} footprints`
                : "Verified Anchors · Approx. Boundary"}
            </span>
            <Info className={`h-3 w-3 ${mutedText}`} />
          </button>
        </div>
      </div>

      {/* Right Cluster: Compact Map Mode Controls */}
      <nav
        aria-label="Map view controls"
        className={`pointer-events-auto flex flex-wrap items-center gap-1 self-start rounded-2xl border p-1.5 backdrop-blur-md transition-colors ${glass}`}
      >
        <div
          className={`flex items-center rounded-xl p-0.5 ${
            dark ? "bg-white/6" : "bg-[#162226]/6"
          }`}
        >
          <button
            type="button"
            id="view-3d-btn"
            onClick={() => onChangeViewDimension("3d")}
            className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
              viewDimension === "3d" ? activeBtn : mutedText
            }`}
          >
            3D
          </button>
          <button
            type="button"
            id="view-2d-btn"
            onClick={() => onChangeViewDimension("2d")}
            className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
              viewDimension === "2d" ? activeBtn : mutedText
            }`}
          >
            2D
          </button>
        </div>

        <button
          type="button"
          id="basemap-toggle-btn"
          onClick={() =>
            onChangeBasemap(basemap === "map" ? "satellite" : "map")
          }
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
            basemap === "satellite" ? activeBtn : btnHover
          }`}
          title="Toggle Map / Satellite Imagery"
        >
          {basemap === "satellite" ? (
            <Satellite className="h-3.5 w-3.5" />
          ) : (
            <Layers className="h-3.5 w-3.5" />
          )}
          <span className="hidden md:inline">
            {basemap === "satellite" ? "Satellite" : "Map"}
          </span>
        </button>

        <button
          type="button"
          id="lighting-toggle-btn"
          onClick={onToggleLighting}
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${btnHover}`}
          title="Toggle Day / Night lighting"
          aria-label="Toggle day and night lighting"
        >
          {lighting === "night" ? (
            <Sun className="h-3.5 w-3.5 text-[#e8a26f]" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
          <span className="hidden md:inline">
            {lighting === "night" ? "Night" : "Day"}
          </span>
        </button>

        <button
          type="button"
          id="route-toggle-btn"
          onClick={onToggleRoute}
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
            routeOpen ? activeBtn : btnHover
          }`}
          title="Campus Route Navigation"
        >
          <Navigation className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Route</span>
        </button>

        <button
          type="button"
          id="osm-sync-btn"
          onClick={onSyncOsm}
          disabled={osmSync.status === "loading"}
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 ${btnHover}`}
          title="Fetch live OpenStreetMap building footprints & campus boundary"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${
              osmSync.status === "loading" ? "animate-spin" : ""
            }`}
          />
          <span className="hidden lg:inline">
            {osmSync.status === "loading" ? "Syncing…" : "OSM Sync"}
          </span>
        </button>

        <button
          type="button"
          id="about-sources-btn"
          onClick={onOpenProvenance}
          className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${btnHover}`}
          title="About, Official Sources & Attribution"
          aria-label="About and data sources"
        >
          <Compass className="h-3.5 w-3.5" />
        </button>
      </nav>
    </header>
  );
}
