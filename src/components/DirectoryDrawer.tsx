"use client";

import { useState } from "react";
import { Building2, ExternalLink, GraduationCap, MapPin, X } from "lucide-react";
import type {
  BasemapMode,
  CampusLandmark,
  DepartmentRecord,
  LightingMode,
} from "@/lib/types";
import { AFFILIATED_COLLEGES } from "@/data/campus-data";

interface DirectoryDrawerProps {
  landmarks: CampusLandmark[];
  departments: DepartmentRecord[];
  selectedLandmarkId: string | null;
  lighting: LightingMode;
  basemap: BasemapMode;
  onSelectLandmark: (id: string) => void;
  onClose: () => void;
}

type TabKey = "locations" | "departments" | "affiliated";

export function DirectoryDrawer({
  landmarks,
  departments,
  selectedLandmarkId,
  lighting,
  basemap,
  onSelectLandmark,
  onClose,
}: DirectoryDrawerProps) {
  const [tab, setTab] = useState<TabKey>("locations");
  const dark = lighting === "night" || basemap === "satellite";

  const located = landmarks.filter((l) => l.coordinates !== null);
  const pending = landmarks.filter((l) => l.coordinates === null);

  const surface = dark
    ? "border-white/14 bg-[#0f1a1e]/92 text-[#f4f1e9] shadow-[0_18px_48px_rgba(0,0,0,0.48)]"
    : "border-[#162226]/12 bg-[#faf8f2]/95 text-[#162226] shadow-[0_18px_44px_rgba(22,34,38,0.18)]";
  const muted = dark ? "text-[#f4f1e9]/62" : "text-[#162226]/62";
  const hover = dark ? "hover:bg-white/8" : "hover:bg-[#162226]/5";

  return (
    <aside
      id="campus-directory-drawer"
      aria-label="BUTEX campus directory"
      className={`fixed left-3 top-[118px] z-30 flex max-h-[calc(100dvh-9rem)] w-[calc(100vw-1.5rem)] max-w-[376px] flex-col overflow-hidden rounded-2xl border backdrop-blur-lg sm:left-4 sm:top-[116px] sm:max-h-[calc(100dvh-10.5rem)] ${surface}`}
    >
      <div className="flex items-center justify-between border-b border-current/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#c77a46]" />
          <h2 className="text-sm font-semibold tracking-tight">
            Campus Directory
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={`flex h-7 w-7 items-center justify-center rounded-lg ${hover}`}
          aria-label="Close directory"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-current/10 p-2">
        {(
          [
            { key: "locations", label: `Places (${landmarks.length})` },
            { key: "departments", label: `Depts (${departments.length})` },
            { key: "affiliated", label: "Affiliated (10)" },
          ] as { key: TabKey; label: string }[]
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`flex-1 rounded-lg px-2 py-1.5 font-mono text-[10px] font-medium transition-colors ${
              tab === item.key
                ? dark
                  ? "bg-[#c77a46] text-[#f4f1e9]"
                  : "bg-[#162226] text-[#f4f1e9]"
                : `${muted} ${hover}`
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3 text-xs">
        {tab === "locations" && (
          <div className="space-y-4">
            <div>
              <div className={`mb-1.5 px-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${muted}`}>
                Mapped Verified Anchors ({located.length})
              </div>
              <ul className="space-y-1">
                {located.map((l) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => onSelectLandmark(l.id)}
                      className={`flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                        selectedLandmarkId === l.id
                          ? dark
                            ? "bg-[#c77a46]/25 ring-1 ring-[#c77a46]/50"
                            : "bg-[#285c60]/12 ring-1 ring-[#285c60]/30"
                          : hover
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">{l.name}</div>
                        {l.nameBn && (
                          <div className={`truncate font-bengali text-[10px] ${muted}`}>
                            {l.nameBn}
                          </div>
                        )}
                      </div>
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4eb0b5]" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className={`mb-1.5 px-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${muted}`}>
                Pending Exact Coordinates ({pending.length})
              </div>
              <ul className="space-y-1">
                {pending.map((l) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => onSelectLandmark(l.id)}
                      className={`flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                        selectedLandmarkId === l.id
                          ? dark
                            ? "bg-[#c77a46]/25"
                            : "bg-[#285c60]/10"
                          : hover
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">{l.name}</div>
                        <div className={`truncate text-[10px] ${muted}`}>
                          {l.address}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                          dark
                            ? "bg-amber-400/15 text-amber-200"
                            : "bg-amber-700/10 text-amber-900"
                        }`}
                      >
                        Unpinned
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "departments" && (
          <ul className="space-y-2">
            {departments.map((d) => (
              <li
                key={d.code}
                className={`rounded-xl border p-2.5 ${
                  dark
                    ? "border-white/10 bg-white/4"
                    : "border-[#162226]/10 bg-[#162226]/[0.02]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="mr-1.5 font-mono text-[10px] font-bold text-[#c77a46]">
                      {d.code}
                    </span>
                    <span className="font-medium">{d.name}</span>
                  </div>
                  <a
                    href={d.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`shrink-0 ${muted} hover:text-current`}
                    title={`Official ${d.code} page`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                {d.nameBn && (
                  <div className={`mt-0.5 font-bengali text-[10px] ${muted}`}>
                    {d.nameBn}
                  </div>
                )}
                <div className={`mt-1 text-[10px] ${muted}`}>{d.faculty}</div>
              </li>
            ))}
          </ul>
        )}

        {tab === "affiliated" && (
          <div className="space-y-2">
            <p className={`px-1 text-[11px] ${muted}`}>
              10 government textile engineering colleges/institutes affiliated academically with BUTEX across Bangladesh.
            </p>
            <ul className="space-y-1.5">
              {AFFILIATED_COLLEGES.map((c) => (
                <li
                  key={c.name}
                  className={`flex items-start gap-2 rounded-xl border px-2.5 py-2 ${
                    dark
                      ? "border-white/10 bg-white/4"
                      : "border-[#162226]/10 bg-[#162226]/[0.02]"
                  }`}
                >
                  <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4eb0b5]" />
                  <div className="min-w-0">
                    <div className="font-medium leading-snug">{c.name}</div>
                    <div className={`font-mono text-[10px] ${muted}`}>
                      {c.acronym} · {c.location}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}
