import type { LngLat } from "@/lib/types";

/**
 * Parametric architectural descriptions (metres; local frame +x east, +z south).
 *
 * EVIDENCE: apart from G. M. A. G. Osmani Hall's officially stated four storeys,
 * every dimension, floor count, colour, window rhythm, entrance and roof below is
 * an ESTIMATE chosen to give each building a distinct provisional massing.
 * None of it is taken from drawings or a survey. Edit these values as evidence
 * arrives. `balconies` is intentionally empty everywhere: add a side only when a
 * photograph or drawing shows one.
 */

export type Side = "north" | "south" | "east" | "west";
export type WindowStyle = "punched" | "paired" | "ribbon" | "tall";

export interface Block {
  x: number;
  z: number;
  w: number;
  d: number;
  floors: number;
  floorHeight?: number;
  wall: number;
  window?: { style: WindowStyle; bay: number };
  balconies?: Side[];
  roof?: "parapet" | "hip" | "dome";
}

export interface BuildingSpec {
  id: string;
  /** Model centre relative to the landmark anchor, metres [east, north]. */
  offset?: [number, number];
  blocks: Block[];
  entrance?: {
    block: number;
    side: Side;
    type: "portico" | "canopy" | "glass";
    width: number;
  };
  /** Rooftop stair rooms and water tanks: [x, z] relative to model centre. */
  stairRooms?: [number, number][];
  tanks?: [number, number][];
  trim: number;
  kind?: "building" | "gate" | "mosque";
  floorsNote: string;
}

export const BUILDING_SPECS: BuildingSpec[] = [
  {
    // U-plan opening south around a small forecourt.
    id: "shaheed-aziz-hall",
    blocks: [
      { x: 0, z: -6, w: 34, d: 11, floors: 5, wall: 0xc9bda8, window: { style: "punched", bay: 3.2 } },
      { x: -12.5, z: 6, w: 9, d: 13, floors: 5, wall: 0xc2b49d, window: { style: "punched", bay: 3.2 } },
      { x: 12.5, z: 6, w: 9, d: 13, floors: 5, wall: 0xc2b49d, window: { style: "punched", bay: 3.2 } },
    ],
    entrance: { block: 0, side: "south", type: "portico", width: 8 },
    stairRooms: [[-12.5, -6], [12.5, -6]],
    tanks: [[0, -7]],
    trim: 0x8f5a44,
    floorsNote: "5 (estimated)",
  },
  {
    // Long low slab with a raised central bay and a hipped roof.
    id: "gmag-osmani-hall",
    blocks: [
      { x: -14.5, z: 0, w: 17, d: 11.5, floors: 4, wall: 0xa9624b, window: { style: "paired", bay: 4.1 }, roof: "hip" },
      { x: 0, z: 0, w: 12, d: 14, floors: 4, floorHeight: 3.5, wall: 0xd8ccb4, window: { style: "tall", bay: 2.8 } },
      { x: 14.5, z: 0, w: 17, d: 11.5, floors: 4, wall: 0xa9624b, window: { style: "paired", bay: 4.1 }, roof: "hip" },
    ],
    entrance: { block: 1, side: "south", type: "canopy", width: 7 },
    tanks: [[2.5, -3]],
    trim: 0xe3d8c2,
    floorsNote: "4 (officially stated)",
  },
  {
    // L-plan with horizontal window bands.
    id: "syed-nazrul-islam-hall",
    blocks: [
      { x: 0, z: -2, w: 30, d: 10.5, floors: 5, wall: 0xd9d6cd, window: { style: "ribbon", bay: 5 } },
      { x: -10.5, z: 7.5, w: 9, d: 8.5, floors: 5, wall: 0x8ea3a6, window: { style: "punched", bay: 2.9 } },
    ],
    entrance: { block: 0, side: "south", type: "canopy", width: 6 },
    stairRooms: [[-10.5, -2]],
    tanks: [[8, -2], [3, -2]],
    trim: 0x5f777c,
    floorsNote: "5 (estimated)",
  },
  {
    // Twin blocks joined by a recessed stair core.
    id: "sitara-begum-hall",
    blocks: [
      { x: -9.5, z: 0, w: 13, d: 15, floors: 6, wall: 0xd8b9a4, window: { style: "punched", bay: 2.7 } },
      { x: 0, z: -2.5, w: 6, d: 8, floors: 7, wall: 0xefe6d8, window: { style: "tall", bay: 2.4 } },
      { x: 9.5, z: 0, w: 13, d: 15, floors: 6, wall: 0xd8b9a4, window: { style: "punched", bay: 2.7 } },
    ],
    entrance: { block: 1, side: "south", type: "portico", width: 5 },
    tanks: [[-9.5, -3], [9.5, -3]],
    trim: 0x9c6b5c,
    floorsNote: "6 (estimated)",
  },
  {
    id: "academic-hub",
    blocks: [
      { x: 0, z: -4, w: 26, d: 11, floors: 6, floorHeight: 3.7, wall: 0xcfc6b4, window: { style: "ribbon", bay: 5.2 } },
      { x: -9, z: 6, w: 8, d: 9, floors: 5, floorHeight: 3.7, wall: 0x9d5f49, window: { style: "punched", bay: 3 } },
      { x: 9, z: 6, w: 8, d: 9, floors: 5, floorHeight: 3.7, wall: 0x9d5f49, window: { style: "punched", bay: 3 } },
    ],
    entrance: { block: 0, side: "south", type: "portico", width: 9 },
    stairRooms: [[-9, -4], [9, -4]],
    tanks: [[0, -5]],
    trim: 0xebe4d4,
    floorsNote: "6 (estimated)",
  },
  {
    id: "central-library",
    blocks: [
      { x: 0, z: 0, w: 21, d: 15, floors: 4, floorHeight: 3.8, wall: 0xd7d2c6, window: { style: "tall", bay: 2.6 } },
    ],
    entrance: { block: 0, side: "south", type: "glass", width: 7 },
    stairRooms: [[6, -3]],
    trim: 0x7a4f3c,
    floorsNote: "4 (estimated)",
  },
  {
    // Offset north-east of the shared Plus Code anchor so it does not sit on the gate or path.
    id: "butex-auditorium",
    offset: [14, 20],
    blocks: [
      { x: 0, z: -2, w: 22, d: 14, floors: 2, floorHeight: 4.6, wall: 0xb9b2a4, window: { style: "tall", bay: 3.6 }, roof: "hip" },
      { x: 0, z: 7.5, w: 14, d: 5, floors: 2, floorHeight: 3.4, wall: 0xded6c6, window: { style: "ribbon", bay: 4.5 } },
    ],
    entrance: { block: 1, side: "south", type: "glass", width: 8 },
    trim: 0x8a4b3a,
    floorsNote: "Double-height hall (estimated)",
  },
  { id: "main-gate", kind: "gate", blocks: [], trim: 0x9d5f49, floorsNote: "Gateway (estimated form)" },
  {
    id: "dpi-jame-mosque-ref",
    kind: "mosque",
    blocks: [
      { x: 0, z: 0, w: 16, d: 13, floors: 2, floorHeight: 3.6, wall: 0xe7e2d6, window: { style: "tall", bay: 2.8 }, roof: "dome" },
    ],
    entrance: { block: 0, side: "east", type: "canopy", width: 5 },
    trim: 0x4f7f6d,
    floorsNote: "2 (estimated)",
  },
];

const M_PER_DEG_LAT = 111320;

export function offsetLngLat(anchor: LngLat, east: number, north: number): LngLat {
  return [
    anchor[0] + east / (Math.cos((anchor[1] * Math.PI) / 180) * M_PER_DEG_LAT),
    anchor[1] + north / M_PER_DEG_LAT,
  ];
}

export function getBuildingSpec(id: string): BuildingSpec | undefined {
  return BUILDING_SPECS.find((s) => s.id === id);
}

/** Camera target: centre of the model, which may be offset from the marker anchor. */
export function getFocusPoint(id: string, anchor: LngLat): LngLat {
  const o = getBuildingSpec(id)?.offset;
  return o ? offsetLngLat(anchor, o[0], o[1]) : anchor;
}
