import type { CampusModelSlot } from "@/lib/types";

/**
 * Progressive Blender GLB Model Registry.
 *
 * How to replace a placeholder with a verified Blender model:
 * 1. Model the building in Blender at real-world meter scale (1 unit = 1 m, +Y up on export).
 * 2. Export via `scripts/blender/export_building_glb.py` into `public/models/<id>.glb`.
 * 3. Set `glbUrl: "/models/<id>.glb"`, `status: "verified-glb"`, verify rotationDeg & scale,
 *    and record the survey/drawing attribution below.
 *
 * While `glbUrl` is `null`, the Three.js custom layer renders an honest, translucent
 * architectural reference beacon (NOT a fabricated building facade).
 */
export const CAMPUS_MODEL_SLOTS: CampusModelSlot[] = [
  {
    id: "slot-main-gate",
    landmarkId: "main-gate",
    name: "BUTEX Main Gate",
    glbUrl: null,
    originLngLat: [90.399859, 23.760363],
    altitudeMeters: 0,
    rotationDeg: [0, 0, 0],
    scale: 1,
    status: "placeholder",
    attribution: "Awaiting Blender GLB asset (public/models/main-gate.glb)",
    blenderSourceNote: "Drop surveyed main gate GLB with Shaheed Tajuddin Ahmed Ave frontage aligned to -X (west).",
    placeholderRadiusMeters: 6,
    placeholderHeightMeters: 7.5,
  },
  {
    id: "slot-central-library",
    landmarkId: "central-library",
    name: "Central Library & E-Library",
    glbUrl: null,
    originLngLat: [90.400484, 23.760813],
    altitudeMeters: 0,
    rotationDeg: [0, 0, 0],
    scale: 1,
    status: "placeholder",
    attribution: "Awaiting Blender GLB asset (public/models/central-library.glb)",
    blenderSourceNote: "Verify roof footprint from OSM/survey before modeling exact height and facade.",
    placeholderRadiusMeters: 12,
    placeholderHeightMeters: 14,
  },
  {
    id: "slot-academic-hub",
    landmarkId: "academic-hub",
    name: "Academic & Administrative Complex",
    glbUrl: null,
    originLngLat: [90.400797, 23.760688],
    altitudeMeters: 0,
    rotationDeg: [0, 0, 0],
    scale: 1,
    status: "placeholder",
    attribution: "Awaiting Blender GLB asset (public/models/academic-building.glb)",
    blenderSourceNote: "Split into individual academic/lab wings once real OSM building footprints are synced.",
    placeholderRadiusMeters: 15,
    placeholderHeightMeters: 20,
  },
  {
    id: "slot-auditorium",
    landmarkId: "butex-auditorium",
    name: "BUTEX Auditorium",
    glbUrl: null,
    originLngLat: [90.39991, 23.76042],
    altitudeMeters: 0,
    rotationDeg: [0, 0, 0],
    scale: 1,
    status: "placeholder",
    attribution: "Awaiting Blender GLB asset (public/models/auditorium.glb)",
    blenderSourceNote: "Anchor offset from Q96X+4WX sector; verify exact hall footprint before exporting.",
    placeholderRadiusMeters: 9,
    placeholderHeightMeters: 12,
  },
  {
    id: "slot-shaheed-aziz-hall",
    landmarkId: "shaheed-aziz-hall",
    name: "Shaheed Aziz Hall",
    glbUrl: null,
    originLngLat: [90.403484, 23.759538],
    altitudeMeters: 0,
    rotationDeg: [0, 0, 0],
    scale: 1,
    status: "placeholder",
    attribution: "Awaiting Blender GLB asset (public/models/shaheed-aziz-hall.glb)",
    blenderSourceNote: "Located on Latif Hostel Road (~360 m ESE of campus center).",
    placeholderRadiusMeters: 16,
    placeholderHeightMeters: 15,
  },
];
