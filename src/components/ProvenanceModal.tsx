"use client";

import Image from "next/image";
import { Box, CheckCircle2, ExternalLink, Layers, ShieldCheck, X } from "lucide-react";
import type { BasemapMode, LightingMode, OsmSyncState } from "@/lib/types";
import { withBasePath } from "@/lib/assets";
import { UNIVERSITY_PROFILE } from "@/data/campus-data";
import { CAMPUS_MODEL_SLOTS } from "@/data/model-registry";

interface ProvenanceModalProps {
  open: boolean;
  onClose: () => void;
  lighting: LightingMode;
  basemap: BasemapMode;
  osmSync: OsmSyncState;
}

export function ProvenanceModal({
  open,
  onClose,
  lighting,
  basemap,
  osmSync,
}: ProvenanceModalProps) {
  if (!open) return null;
  const dark = lighting === "night" || basemap === "satellite";

  const surface = dark
    ? "border-white/14 bg-[#0e191d] text-[#f4f1e9]"
    : "border-[#162226]/12 bg-[#faf8f2] text-[#162226]";
  const muted = dark ? "text-[#f4f1e9]/66" : "text-[#162226]/66";
  const box = dark
    ? "border-white/10 bg-white/4"
    : "border-[#162226]/10 bg-[#162226]/[0.03]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="provenance-title"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border shadow-2xl ${surface}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-current/10 px-6 py-4">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#c77a46]">
              Digital Twin · Attribution & Accuracy Audit
            </div>
            <h2 id="provenance-title" className="mt-1 text-lg font-semibold tracking-tight">
              {UNIVERSITY_PROFILE.name}
            </h2>
            <p className={`font-bengali text-xs ${muted}`}>
              {UNIVERSITY_PROFILE.nameBn} · “{UNIVERSITY_PROFILE.mottoBn}”
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`flex h-8 w-8 items-center justify-center rounded-xl ${
              dark ? "hover:bg-white/10" : "hover:bg-black/6"
            }`}
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs leading-relaxed">
          {/* Illustrative Concept Banner */}
          <figure className={`overflow-hidden rounded-2xl border ${box}`}>
            <div className="relative h-40 w-full">
              <Image
                src={withBasePath("/images/og-digital-twin.jpg")}
                alt="Illustrative architectural wireframe digital-twin schematic representing urban textile campus geometry"
                fill
                className="object-cover"
                priority
              />
            </div>
            <figcaption className={`px-3.5 py-2 font-mono text-[10px] ${muted}`}>
              Illustrative digital-twin schematic artwork — not a documentary photograph or surveyed campus plan.
            </figcaption>
          </figure>

          {/* Official History & Campus Facts */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#c77a46]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Official University Facts
            </h3>
            <p>{UNIVERSITY_PROFILE.infrastructureNote}</p>
            <p className={muted}>{UNIVERSITY_PROFILE.masterPlanNote}</p>
            <div className={`grid grid-cols-1 gap-2 rounded-2xl border p-3 sm:grid-cols-2 ${box}`}>
              <div>
                <div className={`font-mono text-[10px] uppercase ${muted}`}>Origins</div>
                <div className="mt-0.5 font-medium">{UNIVERSITY_PROFILE.establishedWeavingSchool}</div>
              </div>
              <div>
                <div className={`font-mono text-[10px] uppercase ${muted}`}>University Act</div>
                <div className="mt-0.5 font-medium">{UNIVERSITY_PROFILE.upgradedToUniversity}</div>
              </div>
              <div>
                <div className={`font-mono text-[10px] uppercase ${muted}`}>Land Area (Official vs Wiki)</div>
                <div className="mt-0.5 font-medium">11.67 acres (official) · 11.57 acres (Wikipedia)</div>
              </div>
              <div>
                <div className={`font-mono text-[10px] uppercase ${muted}`}>Address</div>
                <div className="mt-0.5 font-medium">{UNIVERSITY_PROFILE.address}</div>
              </div>
            </div>
          </section>

          {/* Geographic Accuracy Audit */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#c77a46]">
              <Layers className="h-3.5 w-3.5" />
              Geographic Data Accuracy Status
            </h3>
            <div className={`space-y-2 rounded-2xl border p-3.5 ${box}`}>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <div>
                  <strong>Verified Anchor Coordinates:</strong> Center (Wikipedia 23.7604°N, 90.4001°E), Main Gate/Auditorium (Q96X+4WX), Central Library (QC62+85H), Academic/Club Hub (QC62+78F), Shaheed Aziz Hall (QC53+R99), and neighboring DPI Jame Mosque reference (QC62+4P4).
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c77a46]" />
                <div>
                  <strong>Provisional 3D Models:</strong> While live OSM Sync status is{" "}
                  <span className="font-mono font-semibold">{osmSync.status}</span>
                  {osmSync.buildingCount > 0 ? ` (${osmSync.buildingCount} footprints loaded)` : " (bundled anchor prototype active)"}. The campus envelope is approximate, and every building model is an <em>estimate</em> of size, colour, windows, entrance and roof. Only Osmani Hall&apos;s four storeys is officially stated. Trees are illustrative.
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4eb0b5]" />
                <div>
                  <strong>Unconfirmed positions:</strong> Osmani and Syed Nazrul Islam Halls use approximate third-party directory listings. Sitara Begum Hall&apos;s position is an estimate only. Medical Center and Central Playground remain unpinned.
                </div>
              </div>
            </div>
          </section>

          {/* Progressive Blender GLB Pipeline */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#c77a46]">
              <Box className="h-3.5 w-3.5" />
              Blender GLB Model Slots ({CAMPUS_MODEL_SLOTS.filter((s) => s.status === "verified-glb").length}/{CAMPUS_MODEL_SLOTS.length} Complete)
            </h3>
            <ul className="space-y-1.5">
              {CAMPUS_MODEL_SLOTS.map((slot) => (
                <li
                  key={slot.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${box}`}
                >
                  <span className="font-medium">{slot.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase ${
                      slot.status === "verified-glb"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : dark
                        ? "bg-white/10 text-[#f4f1e9]/70"
                        : "bg-black/8 text-[#162226]/70"
                    }`}
                  >
                    {slot.status}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Links & Attribution */}
          <section className="space-y-2">
            <h3 className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${muted}`}>
              Official Sources & Map Attribution
            </h3>
            <div className="flex flex-wrap gap-2">
              {[
                { label: "butex.edu.bd", url: UNIVERSITY_PROFILE.officialWebsite },
                { label: "newsite.butex.edu.bd", url: UNIVERSITY_PROFILE.newPortal },
                { label: "Wikimedia Commons (BUTEX)", url: UNIVERSITY_PROFILE.wikimediaCommonsUrl },
                { label: "OpenStreetMap (ODbL)", url: "https://www.openstreetmap.org/copyright" },
              ].map((l) => (
                <a
                  key={l.url}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${box} ${
                    dark ? "hover:bg-white/10" : "hover:bg-black/6"
                  }`}
                >
                  {l.label}
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              ))}
            </div>
            <p className={`text-[11px] ${muted}`}>
              Independent student/academic digital-twin initiative compiled from public BUTEX sources, OpenStreetMap, CARTO, and Esri World Imagery attribution. Not an officially endorsed BUTEX portal unless formally adopted.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
