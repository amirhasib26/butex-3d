import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Block, BuildingSpec, Side } from "@/data/building-specs";

const FLOOR_H = 3.2;
const PLINTH = 0.6;

/** Materials are shared by every building so draw calls and GPU memory stay low. */
export function createMaterialLibrary() {
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const get = (key: string, params: THREE.MeshStandardMaterialParameters) => {
    let m = cache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial(params);
      cache.set(key, m);
    }
    return m;
  };
  return {
    plaster: (color: number) => get(`w${color}`, { color, roughness: 0.88, metalness: 0 }),
    concrete: () => get("concrete", { color: 0xaaa79e, roughness: 0.95 }),
    roof: () => get("roof", { color: 0x8b877f, roughness: 0.97 }),
    tile: () => get("tile", { color: 0x8a4636, roughness: 0.8 }),
    frame: () => get("frame", { color: 0xe9e6de, roughness: 0.55, metalness: 0.15 }),
    metal: () => get("metal", { color: 0x3d474b, roughness: 0.42, metalness: 0.75 }),
    tank: () => get("tank", { color: 0x2f3436, roughness: 0.6, metalness: 0.2 }),
    glass: () => get("glass", { color: 0x44606d, roughness: 0.12, metalness: 0.65 }),
    glassLit: () => get("glassLit", { color: 0x4c6572, roughness: 0.14, metalness: 0.6, emissive: 0xffc77a, emissiveIntensity: 0 }),
    all: () => [...cache.values()],
  };
}
export type MaterialLibrary = ReturnType<typeof createMaterialLibrary>;

/** Collects geometry per material, then merges it into one mesh per material. */
class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(material: THREE.Material, geometry: THREE.BufferGeometry) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    const list = this.parts.get(material);
    if (list) list.push(flat);
    else this.parts.set(material, [flat]);
  }

  box(material: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    this.add(material, g);
  }

  toGroup(castShadow: boolean): THREE.Group {
    const group = new THREE.Group();
    for (const [material, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

const SIDES: Side[] = ["north", "south", "east", "west"];

/** A facade as origin + tangent + outward normal, so detail code is written once. */
function facade(b: Block, side: Side) {
  const alongX = side === "north" || side === "south";
  const sign = side === "south" || side === "east" ? 1 : -1;
  const length = alongX ? b.w : b.d;
  const at = (t: number, out: number): [number, number] =>
    alongX ? [b.x + t, b.z + sign * (b.d / 2 + out)] : [b.x + sign * (b.w / 2 + out), b.z + t];
  const size = (along: number, depth: number): [number, number] =>
    alongX ? [along, depth] : [depth, along];
  return { length, at, size };
}

function hiddenBy(x: number, z: number, y: number, self: Block, blocks: Block[]) {
  return blocks.some(
    (o) =>
      o !== self &&
      Math.abs(x - o.x) < o.w / 2 + 0.05 &&
      Math.abs(z - o.z) < o.d / 2 + 0.05 &&
      y < PLINTH + o.floors * (o.floorHeight ?? FLOOR_H)
  );
}

interface Opening {
  width: number;
  height: number;
  sill: number;
  count: number;
}

function opening(style: string, bay: number, fh: number): Opening {
  switch (style) {
    case "ribbon":
      return { width: bay * 0.86, height: fh * 0.42, sill: fh * 0.34, count: 1 };
    case "tall":
      return { width: bay * 0.46, height: fh * 0.68, sill: fh * 0.16, count: 1 };
    case "paired":
      return { width: bay * 0.27, height: fh * 0.52, sill: fh * 0.27, count: 2 };
    default:
      return { width: bay * 0.48, height: fh * 0.48, sill: fh * 0.3, count: 1 };
  }
}

/** Visits every visible window position of a block. */
function forEachWindow(
  b: Block,
  blocks: Block[],
  skip: (side: Side, t: number, floor: number) => boolean,
  fn: (side: Side, t: number, y: number, o: Opening, index: number) => void
) {
  if (!b.window) return;
  const fh = b.floorHeight ?? FLOOR_H;
  let index = 0;
  for (const side of SIDES) {
    const f = facade(b, side);
    const bays = Math.max(1, Math.floor((f.length - 0.8) / b.window.bay));
    const bay = (f.length - 0.8) / bays;
    const o = opening(b.window.style, bay, fh);
    for (let floor = 0; floor < b.floors; floor++) {
      const y = PLINTH + floor * fh + o.sill + o.height / 2;
      for (let i = 0; i < bays; i++) {
        const centre = -f.length / 2 + 0.4 + bay * (i + 0.5);
        for (let p = 0; p < o.count; p++) {
          const t = o.count === 2 ? centre + (p === 0 ? -1 : 1) * bay * 0.19 : centre;
          const [x, z] = f.at(t, 0.1);
          index++;
          if (hiddenBy(x, z, y, b, blocks) || skip(side, t, floor)) continue;
          fn(side, t, y, o, index);
        }
      }
    }
  }
}

function hipRoof(w: number, d: number, rise: number): THREE.BufferGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const ridge = Math.max(0, hw - hd);
  const a = [-hw, 0, -hd], b = [hw, 0, -hd], c = [hw, 0, hd], e = [-hw, 0, hd];
  const r1 = [-ridge, rise, 0], r2 = [ridge, rise, 0];
  const tris = [e, c, r2, e, r2, r1, b, a, r1, b, r1, r2, c, b, r2, a, e, r1];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(tris.length * 2).fill(0), 2));
  g.computeVertexNormals();
  return g;
}

function buildEntrance(spec: BuildingSpec, batch: Batch, mats: MaterialLibrary) {
  const e = spec.entrance;
  if (!e) return;
  const b = spec.blocks[e.block];
  const f = facade(b, e.side);
  const put = (mat: THREE.Material, along: number, h: number, depth: number, t: number, out: number, y: number) => {
    const [sx, sz] = f.size(along, depth);
    const [x, z] = f.at(t, out);
    batch.box(mat, sx, h, sz, x, y, z);
  };
  const trim = mats.plaster(spec.trim);
  // Door leaves, frame and steps
  put(mats.metal(), 3.2, 2.9, 0.16, 0, 0.08, PLINTH + 1.45);
  put(mats.glassLit(), 1.3, 2.6, 0.1, -0.72, 0.18, PLINTH + 1.34);
  put(mats.glassLit(), 1.3, 2.6, 0.1, 0.72, 0.18, PLINTH + 1.34);
  for (let i = 0; i < 3; i++) {
    put(mats.concrete(), e.width * 0.8, 0.2, 0.45, 0, 2.2 + i * 0.45, PLINTH - 0.1 - i * 0.2);
  }
  put(mats.concrete(), e.width, PLINTH, 2, 0, 1, PLINTH / 2);

  if (e.type === "portico") {
    for (const t of [-0.45, -0.16, 0.16, 0.45]) {
      put(mats.frame(), 0.34, 3.5, 0.34, t * e.width, 1.8, PLINTH + 1.75);
    }
    put(trim, e.width, 0.55, 2.5, 0, 1.15, PLINTH + 3.75);
  } else if (e.type === "canopy") {
    put(trim, e.width, 0.24, 2.4, 0, 1.2, PLINTH + 3.15);
    for (const t of [-0.45, 0.45]) {
      put(mats.metal(), 0.14, 3.05, 0.14, t * e.width, 2.25, PLINTH + 1.52);
    }
  } else {
    put(mats.glassLit(), e.width, 3.1, 0.08, 0, 0.06, PLINTH + 1.55);
    for (let t = -e.width / 2; t <= e.width / 2 + 0.01; t += e.width / 6) {
      put(mats.metal(), 0.09, 3.2, 0.1, t, 0.14, PLINTH + 1.6);
    }
    put(trim, e.width + 1, 0.3, 1.8, 0, 0.9, PLINTH + 3.4);
  }
}

function buildGate(spec: BuildingSpec, batch: Batch, mats: MaterialLibrary) {
  // Opening faces west toward the avenue; the walking route passes between the piers.
  const brick = mats.plaster(spec.trim);
  for (const z of [-5.5, 5.5]) {
    batch.box(mats.concrete(), 2.2, 0.5, 2.6, 0, 0.25, z);
    batch.box(brick, 1.8, 6, 2.2, 0, 3.5, z);
    batch.box(mats.frame(), 2.1, 0.35, 2.5, 0, 6.6, z);
  }
  batch.box(mats.frame(), 1.5, 1.2, 13.4, 0, 7.3, 0);
  batch.box(brick, 1.7, 0.3, 13.8, 0, 8.05, 0);
  // Guard room
  batch.box(mats.plaster(0xd8d2c4), 3, 3, 3, 0.2, 1.5, 8.5);
  batch.box(mats.concrete(), 3.6, 0.25, 3.6, 0.2, 3.1, 8.5);
  batch.box(mats.glass(), 0.1, 1.1, 1.8, -1.34, 1.8, 8.5);
}

/** Medium level of detail: massing, floor slabs, glazing, entrance and roof. */
export function buildMassing(spec: BuildingSpec, mats: MaterialLibrary): THREE.Group {
  const batch = new Batch();
  if (spec.kind === "gate") {
    buildGate(spec, batch, mats);
    return batch.toGroup(true);
  }

  spec.blocks.forEach((b, bi) => {
    const fh = b.floorHeight ?? FLOOR_H;
    const top = PLINTH + b.floors * fh;
    batch.box(mats.concrete(), b.w + 0.5, PLINTH, b.d + 0.5, b.x, PLINTH / 2, b.z);
    batch.box(mats.plaster(b.wall), b.w, top - PLINTH, b.d, b.x, (top + PLINTH) / 2, b.z);
    // Floor divisions (tiny per-block offset avoids z-fighting between joined blocks)
    for (let i = 1; i <= b.floors; i++) {
      const j = bi * 0.012;
      batch.box(mats.plaster(spec.trim), b.w + 0.3 + j, 0.2, b.d + 0.3 + j, b.x, PLINTH + i * fh - 0.1 + j, b.z);
    }

    const entranceBlock = spec.entrance?.block === bi;
    forEachWindow(
      b,
      spec.blocks,
      (side, t, floor) =>
        entranceBlock && floor === 0 && side === spec.entrance!.side && Math.abs(t) < spec.entrance!.width / 2 + 0.6,
      (side, t, y, o, index) => {
        const f = facade(b, side);
        const [sx, sz] = f.size(o.width, 0.08);
        const [x, z] = f.at(t, 0.03);
        batch.box((index * 7 + bi * 3) % 11 < 4 ? mats.glassLit() : mats.glass(), sx, o.height, sz, x, y, z);
      }
    );

    if (b.roof === "hip") {
      batch.box(mats.plaster(spec.trim), b.w + 0.9, 0.22, b.d + 0.9, b.x, top + 0.11, b.z);
      const roof = hipRoof(b.w + 1, b.d + 1, Math.min(2.8, b.d * 0.22));
      roof.translate(b.x, top + 0.22, b.z);
      batch.add(mats.tile(), roof);
    } else {
      batch.box(mats.roof(), b.w - 0.4, 0.12, b.d - 0.4, b.x, top + 0.06, b.z);
      const wall = mats.plaster(b.wall);
      for (const side of SIDES) {
        const f = facade(b, side);
        const segments = Math.ceil(f.length / 2);
        const step = f.length / segments;
        for (let i = 0; i < segments; i++) {
          const t = -f.length / 2 + step * (i + 0.5);
          const [x, z] = f.at(t, -0.125);
          // No parapet where a joined block covers this edge
          if (hiddenBy(x, z, top + 0.5, b, spec.blocks)) continue;
          const [sx, sz] = f.size(step, 0.25);
          batch.box(wall, sx, 0.95, sz, x, top + 0.47, z);
          batch.box(mats.concrete(), sx + 0.08, 0.12, sz + 0.08, x, top + 1.0, z);
        }
      }
    }

    if (b.roof === "dome") {
      const dome = new THREE.SphereGeometry(4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      dome.translate(b.x, top + 1.1, b.z);
      batch.add(mats.plaster(spec.trim), dome);
      batch.box(mats.plaster(b.wall), 8.4, 1, 8.4, b.x, top + 0.6, b.z);
      batch.box(mats.plaster(b.wall), 1.6, 15, 1.6, b.x + b.w / 2 + 0.9, 7.5, b.z - b.d / 2 + 0.8);
      const cap = new THREE.ConeGeometry(1.4, 2.2, 8);
      cap.translate(b.x + b.w / 2 + 0.9, 16.1, b.z - b.d / 2 + 0.8);
      batch.add(mats.plaster(spec.trim), cap);
    }
  });

  const roofAt = (x: number, z: number) =>
    Math.max(
      0,
      ...spec.blocks
        .filter((b) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(z - b.z) <= b.d / 2)
        .map((b) => PLINTH + b.floors * (b.floorHeight ?? FLOOR_H))
    );
  for (const [x, z] of spec.stairRooms ?? []) {
    const y = roofAt(x, z);
    batch.box(mats.plaster(spec.blocks[0].wall), 4, 2.6, 4, x, y + 1.3, z);
    batch.box(mats.concrete(), 4.4, 0.2, 4.4, x, y + 2.7, z);
  }
  for (const [x, z] of spec.tanks ?? []) {
    const y = roofAt(x, z);
    batch.box(mats.concrete(), 2.2, 0.5, 2.2, x, y + 0.25, z);
    const tank = new THREE.CylinderGeometry(1, 1, 1.9, 14);
    tank.translate(x, y + 1.45, z);
    batch.add(mats.tank(), tank);
  }

  buildEntrance(spec, batch, mats);
  return batch.toGroup(true);
}

/** Close-range detail: sills, sunshades, mullions, balconies and roof railings. */
export function buildDetail(spec: BuildingSpec, mats: MaterialLibrary): THREE.Group {
  const batch = new Batch();
  spec.blocks.forEach((b) => {
    const fh = b.floorHeight ?? FLOOR_H;
    const top = PLINTH + b.floors * fh;
    forEachWindow(b, spec.blocks, () => false, (side, t, y, o) => {
      const f = facade(b, side);
      const put = (mat: THREE.Material, along: number, h: number, depth: number, dt: number, out: number, py: number) => {
        const [sx, sz] = f.size(along, depth);
        const [x, z] = f.at(t + dt, out);
        batch.box(mat, sx, h, sz, x, py, z);
      };
      // Ground-floor details behind the entrance are skipped by the massing pass too
      const e = spec.entrance;
      if (e && spec.blocks[e.block] === b && e.side === side && y < PLINTH + fh && Math.abs(t) < e.width / 2 + 0.6) return;
      put(mats.concrete(), o.width + 0.25, 0.1, 0.28, 0, 0.12, y - o.height / 2 - 0.05);
      put(mats.concrete(), o.width + 0.35, 0.1, 0.5, 0, 0.22, y + o.height / 2 + 0.12);
      put(mats.frame(), 0.07, o.height, 0.06, 0, 0.1, y);
      put(mats.frame(), o.width, 0.07, 0.06, 0, 0.1, y + o.height * 0.22);
      for (const s of [-1, 1]) put(mats.frame(), 0.09, o.height, 0.1, (s * o.width) / 2, 0.08, y);
    });

    for (const side of b.balconies ?? []) {
      const f = facade(b, side);
      for (let i = 1; i < b.floors; i++) {
        const y = PLINTH + i * fh;
        const [sx, sz] = f.size(f.length - 0.6, 1.1);
        const [x, z] = f.at(0, 0.55);
        batch.box(mats.concrete(), sx, 0.16, sz, x, y, z);
        const [rx, rz] = f.size(f.length - 0.6, 0.07);
        const [ox, oz] = f.at(0, 1.08);
        batch.box(mats.metal(), rx, 0.07, rz, ox, y + 1.05, oz);
        for (let t = -f.length / 2 + 0.4; t < f.length / 2 - 0.3; t += 0.45) {
          const [px, pz] = f.at(t, 1.08);
          batch.box(mats.metal(), 0.05, 1, 0.05, px, y + 0.55, pz);
        }
      }
    }

    // Drain pipes at the corners
    for (const sx of [-1, 1]) {
      const x = b.x + sx * (b.w / 2 - 0.35);
      const z = b.z - b.d / 2 - 0.09;
      if (!hiddenBy(x, z, 2, b, spec.blocks)) batch.box(mats.metal(), 0.14, top - PLINTH, 0.14, x, (top + PLINTH) / 2, z);
    }
  });
  return batch.toGroup(false);
}

/** Footprint bounds in the model's own frame. */
export function footprintBounds(spec: BuildingSpec) {
  if (spec.kind === "gate") return { minX: -2, maxX: 2, minZ: -7, maxZ: 10, height: 8.2 };
  const out = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity, height: 0 };
  for (const b of spec.blocks) {
    out.minX = Math.min(out.minX, b.x - b.w / 2);
    out.maxX = Math.max(out.maxX, b.x + b.w / 2);
    out.minZ = Math.min(out.minZ, b.z - b.d / 2);
    out.maxZ = Math.max(out.maxZ, b.z + b.d / 2);
    const top = PLINTH + b.floors * (b.floorHeight ?? FLOOR_H);
    out.height = Math.max(out.height, top + (b.roof === "dome" ? 6 : b.roof === "hip" ? 3 : 2));
  }
  return out;
}
