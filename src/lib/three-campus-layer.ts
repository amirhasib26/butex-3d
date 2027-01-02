import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as maplibregl from "maplibre-gl";
import type { CustomLayerInterface, CustomRenderMethodInput } from "maplibre-gl";
import type { BasemapMode, CampusModelSlot, LightingMode, LngLat } from "./types";
import { withBasePath } from "./assets";
import { buildDetail, buildMassing, createMaterialLibrary, footprintBounds } from "./architecture";
import { getBuildingSpec } from "@/data/building-specs";
import { BUTEX_CENTER } from "@/data/campus-data";

/** Map zoom at which close-range facade detail is built (lazily) and shown. */
const DETAIL_ZOOM = 17.7;

export interface SceneContext {
  /** Campus boundary ring and path polylines, used to place illustrative planting. */
  boundary: LngLat[];
  paths: LngLat[][];
}

export interface ThreeCampusController {
  layer: CustomLayerInterface;
  setLighting: (mode: LightingMode) => void;
  setBasemap: (mode: BasemapMode) => void;
  setSelectedLandmark: (landmarkId: string | null) => void;
  /** Landmark id of the model under a screen point (CSS px), or null. */
  pick: (point: { x: number; y: number }) => string | null;
  /** Screen position (CSS px) just above a model's roof, for label placement. */
  roofScreenPoint: (landmarkId: string) => { x: number; y: number } | null;
  dispose: () => void;
}

interface Runtime {
  slot: CampusModelSlot;
  group: THREE.Group;
  massing?: THREE.Group;
  detail?: THREE.Group;
  box: THREE.Box3;
  roof: THREE.Vector3;
}

const metersPerDegLat = 111320;
const metersPerDegLng = Math.cos((BUTEX_CENTER[1] * Math.PI) / 180) * 111320;
const toLocal = ([lng, lat]: LngLat): [number, number] => [
  (lng - BUTEX_CENTER[0]) * metersPerDegLng,
  -(lat - BUTEX_CENTER[1]) * metersPerDegLat,
];

function contactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.shadowColor = "rgba(0,0,0,0.9)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 200;
  ctx.fillStyle = "#000";
  ctx.fillRect(-176, 24, 80, 80);
  return new THREE.CanvasTexture(canvas);
}

function segmentDistance(px: number, pz: number, a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
}

export function createThreeCampusController(
  slots: CampusModelSlot[],
  context: SceneContext,
  initialLighting: LightingMode = "day",
  initialBasemap: BasemapMode = "map"
): ThreeCampusController {
  const origin = maplibregl.MercatorCoordinate.fromLngLat(BUTEX_CENTER, 0);
  const meterScale = origin.meterInMercatorCoordinateUnits();
  // Local metres (x east, y up, z south) -> Mercator units
  const worldMatrix = new THREE.Matrix4()
    .makeTranslation(origin.x, origin.y, origin.z)
    .scale(new THREE.Vector3(meterScale, -meterScale, meterScale))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));

  let map: maplibregl.Map | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.Camera | null = null;
  let sun: THREE.DirectionalLight | null = null;
  let sky: THREE.HemisphereLight | null = null;
  let envTexture: THREE.Texture | null = null;
  let materials = createMaterialLibrary();
  let planting: THREE.Group | null = null;
  let ground: THREE.Group | null = null;
  let highlight: THREE.LineSegments | null = null;
  let lighting = initialLighting;
  let basemap = initialBasemap;
  let selectedId: string | null = null;
  const runtimes = new Map<string, Runtime>();
  const viewProjection = new THREE.Matrix4();
  let hasFrame = false;

  function markShadowsDirty() {
    if (renderer) renderer.shadowMap.needsUpdate = true;
    map?.triggerRepaint();
  }

  function applyLighting() {
    if (!sun || !sky || !renderer || !scene) return;
    const night = lighting === "night";
    sun.color.setHex(night ? 0x8fa9d6 : 0xfff1da);
    sun.intensity = night ? 0.55 : 2.5;
    sky.color.setHex(night ? 0x34506a : 0xdcecff);
    sky.groundColor.setHex(night ? 0x11171a : 0x8f866f);
    sky.intensity = night ? 0.7 : 0.95;
    scene.environmentIntensity = night ? 0.12 : 0.45;
    materials.glassLit().emissiveIntensity = night ? 0.95 : 0;
    markShadowsDirty();
  }

  function applyBasemap() {
    // Over satellite imagery the modelled ground would hide real evidence.
    if (ground) ground.visible = basemap === "map";
    if (planting) planting.visible = basemap === "map";
    markShadowsDirty();
  }

  function applySelection() {
    if (!scene) return;
    if (highlight) {
      scene.remove(highlight);
      highlight.geometry.dispose();
      (highlight.material as THREE.Material).dispose();
      highlight = null;
    }
    const rt = [...runtimes.values()].find((r) => r.slot.landmarkId === selectedId);
    if (rt) {
      const size = rt.box.getSize(new THREE.Vector3()).addScalar(1.6);
      const centre = rt.box.getCenter(new THREE.Vector3());
      const box = new THREE.BoxGeometry(size.x, 0.1, size.z);
      highlight = new THREE.LineSegments(
        new THREE.EdgesGeometry(box),
        new THREE.LineBasicMaterial({ color: 0x3b9dff })
      );
      box.dispose();
      highlight.position.set(centre.x, 0.35, centre.z);
      scene.add(highlight);
    }
    map?.triggerRepaint();
  }

  function addGround(shadowTexture: THREE.Texture) {
    if (!scene) return;
    ground = new THREE.Group();
    const apronMat = new THREE.MeshStandardMaterial({ color: 0xbcb6a8, roughness: 1 });
    const aoMat = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.5, depthWrite: false });
    const contact = new THREE.Group();
    for (const rt of runtimes.values()) {
      const size = rt.box.getSize(new THREE.Vector3());
      const centre = rt.box.getCenter(new THREE.Vector3());
      const apron = new THREE.Mesh(new THREE.PlaneGeometry(size.x + 5, size.z + 5).rotateX(-Math.PI / 2), apronMat);
      apron.position.set(centre.x, 0.04, centre.z);
      apron.receiveShadow = true;
      ground.add(apron);
      const ao = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 1.6, size.z * 1.6).rotateX(-Math.PI / 2), aoMat);
      ao.position.set(centre.x, 0.09, centre.z);
      contact.add(ao);
    }
    const catcher = new THREE.Mesh(
      new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ opacity: 0.26, depthWrite: false })
    );
    catcher.position.set(150, 0.12, -150);
    catcher.receiveShadow = true;
    scene.add(ground, contact, catcher);
  }

  /** Instanced trees. Positions are illustrative, not surveyed. */
  function addPlanting() {
    if (!scene || context.boundary.length < 3) return;
    const ring = context.boundary.map(toLocal);
    const lines = context.paths.map((p) => p.map(toLocal));
    const inside = (x: number, z: number) => {
      let hit = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, zi] = ring[i];
        const [xj, zj] = ring[j];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
      }
      return hit;
    };
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const xs = ring.map((p) => p[0]);
    const zs = ring.map((p) => p[1]);
    const spots: [number, number, number][] = [];
    for (let i = 0; i < 1600 && spots.length < 130; i++) {
      const x = Math.min(...xs) + random() * (Math.max(...xs) - Math.min(...xs));
      const z = Math.min(...zs) + random() * (Math.max(...zs) - Math.min(...zs));
      const clear =
        inside(x, z) &&
        spots.every(([sx, sz]) => Math.hypot(x - sx, z - sz) > 5.5) &&
        [...runtimes.values()].every(
          (r) => x < r.box.min.x - 6 || x > r.box.max.x + 6 || z < r.box.min.z - 6 || z > r.box.max.z + 6
        ) &&
        lines.every((l) => l.slice(1).every((b, k) => segmentDistance(x, z, l[k], b) > 5));
      if (clear) spots.push([x, z, 0.75 + random() * 0.55]);
    }
    const trunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.16, 0.26, 2.6, 6).translate(0, 1.3, 0),
      new THREE.MeshStandardMaterial({ color: 0x6b5138, roughness: 1 }),
      spots.length
    );
    const crowns = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(2.1, 1).scale(1, 0.85, 1).translate(0, 3.9, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }),
      spots.length
    );
    const m = new THREE.Matrix4();
    const greens = [0x4f7a45, 0x5d8a4c, 0x456b41, 0x6a8f4e];
    spots.forEach(([x, z, s], i) => {
      m.makeScale(s, s, s).setPosition(x, 0, z);
      trunks.setMatrixAt(i, m);
      crowns.setMatrixAt(i, m);
      crowns.setColorAt(i, new THREE.Color(greens[i % greens.length]));
    });
    trunks.castShadow = crowns.castShadow = true;
    planting = new THREE.Group();
    planting.add(trunks, crowns);
    scene.add(planting);
  }

  function disposeScene() {
    scene?.traverse((obj) => {
      const o = obj as THREE.Mesh;
      o.geometry?.dispose();
      const mat = o.material;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) => {
        (m as THREE.MeshBasicMaterial).map?.dispose();
        m.dispose();
      });
      if ((obj as THREE.InstancedMesh).isInstancedMesh) (obj as THREE.InstancedMesh).dispose();
    });
    sun?.shadow.dispose();
    envTexture?.dispose();
    renderer?.dispose();
    runtimes.clear();
    renderer = null;
    scene = null;
    camera = null;
    sun = null;
    sky = null;
    envTexture = null;
    planting = null;
    ground = null;
    highlight = null;
    hasFrame = false;
  }

  const layer: CustomLayerInterface = {
    id: "butex-three-campus-layer",
    type: "custom",
    renderingMode: "3d",

    onAdd(m: maplibregl.Map, gl: WebGL2RenderingContext) {
      map = m;
      camera = new THREE.Camera();
      scene = new THREE.Scene();
      materials = createMaterialLibrary();
      const compact = window.matchMedia("(max-width: 768px)").matches;

      renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
      renderer.autoClear = false;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      // The scene is static, so shadows are re-rendered only when something changes.
      renderer.shadowMap.autoUpdate = false;

      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      envTexture = pmrem.fromScene(room, 0.04).texture;
      room.dispose();
      pmrem.dispose();
      scene.environment = envTexture;

      sun = new THREE.DirectionalLight(0xfff1da, 2.5);
      sun.position.set(150 + 190, 300, -130 + 150);
      sun.target.position.set(150, 0, -130);
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
      const s = sun.shadow.camera;
      s.left = s.bottom = -320;
      s.right = s.top = 320;
      s.near = 50;
      s.far = 800;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.6;
      sky = new THREE.HemisphereLight(0xdcecff, 0x8f866f, 0.95);
      scene.add(sun, sun.target, sky);

      const loader = new GLTFLoader();
      const activeScene = scene;
      for (const slot of slots) {
        const spec = getBuildingSpec(slot.landmarkId);
        if (!spec) continue;
        const group = new THREE.Group();
        group.name = slot.id;
        const [x, z] = toLocal(slot.originLngLat);
        group.position.set(x + (spec.offset?.[0] ?? 0), slot.altitudeMeters, z - (spec.offset?.[1] ?? 0));
        const massing = buildMassing(spec, materials);
        group.add(massing);
        activeScene.add(group);

        const f = footprintBounds(spec);
        const box = new THREE.Box3(
          new THREE.Vector3(f.minX, 0, f.minZ),
          new THREE.Vector3(f.maxX, f.height, f.maxZ)
        ).translate(group.position);
        const roof = box.getCenter(new THREE.Vector3()).setY(f.height + 1);
        const rt: Runtime = { slot, group, massing, box, roof };
        runtimes.set(slot.id, rt);

        // A surveyed Blender model, when registered, replaces the procedural one.
        if (slot.glbUrl) {
          loader.load(withBasePath(slot.glbUrl), (gltf) => {
            if (scene !== activeScene) return;
            const model = gltf.scene;
            model.scale.setScalar(slot.scale);
            model.rotation.set(...(slot.rotationDeg.map((d) => (d * Math.PI) / 180) as [number, number, number]));
            model.traverse((o) => {
              o.castShadow = o.receiveShadow = true;
            });
            group.clear();
            rt.massing = undefined;
            rt.detail = undefined;
            group.add(model);
            markShadowsDirty();
          });
        }
      }

      const shadowTexture = contactShadowTexture();
      addGround(shadowTexture);
      addPlanting();
      applyLighting();
      applyBasemap();
      applySelection();
    },

    render(_gl: WebGL2RenderingContext, options: CustomRenderMethodInput) {
      if (!renderer || !scene || !camera || !map) return;

      const main = options.defaultProjectionData?.mainMatrix ?? options.modelViewProjectionMatrix;
      viewProjection.fromArray(Array.from(main as ArrayLike<number>)).multiply(worldMatrix);
      hasFrame = true;

      // Recover the eye position so reflections and highlights use a true view vector.
      const eye = new THREE.Vector4(0, 0, 1, 0).applyMatrix4(viewProjection.clone().invert());
      camera.position.set(eye.x / eye.w, eye.y / eye.w, eye.z / eye.w);
      camera.updateMatrixWorld();
      camera.projectionMatrix.copy(viewProjection).multiply(camera.matrixWorld);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

      // Close-range detail: built on first need, then toggled.
      const showDetail = map.getZoom() >= DETAIL_ZOOM;
      for (const rt of runtimes.values()) {
        if (!rt.massing) continue;
        const spec = getBuildingSpec(rt.slot.landmarkId)!;
        if (showDetail && !rt.detail && spec.kind !== "gate") {
          rt.detail = buildDetail(spec, materials);
          rt.group.add(rt.detail);
        }
        if (rt.detail) rt.detail.visible = showDetail;
      }

      renderer.resetState();
      // MapLibre may have resized the shared canvas since the renderer was created.
      const canvas = map.getCanvas();
      renderer.setViewport(0, 0, canvas.width / renderer.getPixelRatio(), canvas.height / renderer.getPixelRatio());
      renderer.render(scene, camera);
    },

    onRemove() {
      disposeScene();
    },
  };

  return {
    layer,
    setLighting(mode) {
      lighting = mode;
      applyLighting();
    },
    setBasemap(mode) {
      basemap = mode;
      applyBasemap();
    },
    setSelectedLandmark(id) {
      selectedId = id;
      applySelection();
    },
    pick(point) {
      if (!map || !hasFrame) return null;
      const el = map.getCanvas();
      const x = (point.x / el.clientWidth) * 2 - 1;
      const y = -(point.y / el.clientHeight) * 2 + 1;
      const inverse = viewProjection.clone().invert();
      const near = new THREE.Vector3(x, y, -1).applyMatrix4(inverse);
      const far = new THREE.Vector3(x, y, 1).applyMatrix4(inverse);
      const ray = new THREE.Ray(near, far.sub(near).normalize());
      const hit = new THREE.Vector3();
      let best: string | null = null;
      let distance = Infinity;
      for (const rt of runtimes.values()) {
        if (ray.intersectBox(rt.box, hit)) {
          const d = hit.distanceTo(near);
          if (d < distance) {
            distance = d;
            best = rt.slot.landmarkId;
          }
        }
      }
      return best;
    },
    roofScreenPoint(id) {
      if (!map || !hasFrame) return null;
      const rt = [...runtimes.values()].find((r) => r.slot.landmarkId === id);
      if (!rt) return null;
      const p = new THREE.Vector4(rt.roof.x, rt.roof.y, rt.roof.z, 1).applyMatrix4(viewProjection);
      if (p.w <= 0) return null;
      const el = map.getCanvas();
      return { x: ((p.x / p.w + 1) / 2) * el.clientWidth, y: ((1 - p.y / p.w) / 2) * el.clientHeight };
    },
    dispose() {
      disposeScene();
      map = null;
    },
  };
}
