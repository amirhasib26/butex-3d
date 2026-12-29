import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as maplibregl from "maplibre-gl";
import type {
  CustomLayerInterface,
  CustomRenderMethodInput,
} from "maplibre-gl";
import type { CampusModelSlot, LightingMode } from "./types";
import { withBasePath } from "./assets";
import { BUTEX_CENTER } from "@/data/campus-data";

interface SlotRuntime {
  slot: CampusModelSlot;
  group: THREE.Group;
  ringMesh?: THREE.Mesh;
  beaconGroup?: THREE.Group;
  hasLoadedGlb: boolean;
}

export interface ThreeCampusController {
  layer: CustomLayerInterface;
  setLighting: (mode: LightingMode) => void;
  setSelectedLandmark: (landmarkId: string | null) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

/**
 * Reusable MapLibre GL JS v6 CustomLayerInterface powered by Three.js.
 *
 * Uses a local campus tangent coordinate frame centered at BUTEX_CENTER (in real meters:
 * +X east, +Y up, -Z north) so both procedural translucent anchor markers AND Blender
 * Y-up GLB models sit accurately on Earth with zero floating-point jitter.
 */
export function createThreeCampusController(
  slots: CampusModelSlot[],
  initialLighting: LightingMode = "day"
): ThreeCampusController {
  const originMercator = maplibregl.MercatorCoordinate.fromLngLat(
    BUTEX_CENTER,
    0
  );
  const meterScale = originMercator.meterInMercatorCoordinateUnits();

  // Compute local meter offsets relative to BUTEX_CENTER
  const metersPerDegLat = 111320;
  const metersPerDegLng = Math.cos((BUTEX_CENTER[1] * Math.PI) / 180) * 111320;

  let mapRef: maplibregl.Map | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.Camera | null = null;
  let sunLight: THREE.DirectionalLight | null = null;
  let fillLight: THREE.HemisphereLight | null = null;
  let rimLight: THREE.DirectionalLight | null = null;
  let lightingMode: LightingMode = initialLighting;
  let selectedId: string | null = null;
  let isVisible = true;
  let rafStart = 0;

  const slotRuntimes: SlotRuntime[] = [];
  const gltfLoader = new GLTFLoader();

  function buildArchitecturalBeacon(
    slot: CampusModelSlot,
    isSelected: boolean,
    mode: LightingMode
  ): { beaconGroup: THREE.Group; ringMesh: THREE.Mesh } {
    const group = new THREE.Group();
    const radius = slot.placeholderRadiusMeters ?? 10;
    const height = slot.placeholderHeightMeters ?? 12;

    const accentColor = isSelected
      ? 0xc77a46
      : mode === "night"
      ? 0x4eb0b5
      : 0x285c60;

    // 1. Ground precision survey ring
    const ringGeo = new THREE.RingGeometry(radius * 0.92, radius * 1.12, 40);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: isSelected ? 0.85 : mode === "night" ? 0.52 : 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.25;
    group.add(ringMesh);

    // 2. Subtle inner translucent drafting prism (clearly non-photoreal placeholder!)
    const prismGeo = new THREE.CylinderGeometry(
      radius * 0.68,
      radius * 0.72,
      height,
      8,
      1,
      true
    );
    const prismMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      transparent: true,
      opacity: isSelected ? 0.24 : mode === "night" ? 0.16 : 0.12,
      roughness: 0.35,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const prism = new THREE.Mesh(prismGeo, prismMat);
    prism.position.y = height / 2;
    group.add(prism);

    // 3. Crisp architectural wireframe edges so placeholder massing never looks fake
    const edges = new THREE.EdgesGeometry(
      new THREE.CylinderGeometry(radius * 0.68, radius * 0.72, height, 8)
    );
    const lineMat = new THREE.LineBasicMaterial({
      color: isSelected ? 0xe8a26f : accentColor,
      transparent: true,
      opacity: isSelected ? 0.95 : mode === "night" ? 0.72 : 0.55,
    });
    const wireframe = new THREE.LineSegments(edges, lineMat);
    wireframe.position.y = height / 2;
    group.add(wireframe);

    // 4. Vertical survey pin mast & floating diamond marker above placeholder massing
    const mastHeight = height + 9;
    const mastGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, height, 0),
      new THREE.Vector3(0, mastHeight, 0),
    ]);
    const mast = new THREE.Line(
      mastGeo,
      new THREE.LineBasicMaterial({
        color: isSelected ? 0xe8a26f : mode === "night" ? 0xf4f1e9 : 0x162226,
        transparent: true,
        opacity: 0.65,
      })
    );
    group.add(mast);

    const gemGeo = new THREE.OctahedronGeometry(isSelected ? 3.1 : 2.1, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: isSelected ? 0xc77a46 : mode === "night" ? 0x73d4d9 : 0x2f6f73,
      emissive: isSelected ? 0x7a3b14 : mode === "night" ? 0x1e5c61 : 0x0c2426,
      emissiveIntensity: mode === "night" ? 0.85 : 0.25,
      roughness: 0.25,
      metalness: 0.4,
    });
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.y = mastHeight + 2.2;
    gem.name = "floating-marker";
    group.add(gem);

    return { beaconGroup: group, ringMesh };
  }

  function applyLighting(mode: LightingMode) {
    if (!sunLight || !fillLight || !rimLight) return;
    if (mode === "night") {
      sunLight.color.setHex(0x88a8cf);
      sunLight.intensity = 1.1;
      sunLight.position.set(-140, 220, -100);
      fillLight.color.setHex(0x2d4b57);
      fillLight.groundColor.setHex(0x0b1215);
      fillLight.intensity = 1.15;
      rimLight.color.setHex(0xc77a46);
      rimLight.intensity = 0.7;
    } else {
      sunLight.color.setHex(0xfff4e2);
      sunLight.intensity = 2.4;
      sunLight.position.set(180, 260, 140);
      fillLight.color.setHex(0xe8f1f2);
      fillLight.groundColor.setHex(0x8b8476);
      fillLight.intensity = 1.05;
      rimLight.color.setHex(0xa8c8cc);
      rimLight.intensity = 0.65;
    }
  }

  function rebuildBeacons() {
    for (const rt of slotRuntimes) {
      if (rt.hasLoadedGlb) continue;
      if (rt.beaconGroup) {
        rt.group.remove(rt.beaconGroup);
      }
      const { beaconGroup, ringMesh } = buildArchitecturalBeacon(
        rt.slot,
        rt.slot.landmarkId === selectedId,
        lightingMode
      );
      rt.beaconGroup = beaconGroup;
      rt.ringMesh = ringMesh;
      rt.group.add(beaconGroup);
    }
    mapRef?.triggerRepaint();
  }

  const layer: CustomLayerInterface = {
    id: "butex-three-campus-layer",
    type: "custom",
    renderingMode: "3d",

    onAdd(map: maplibregl.Map, gl: WebGL2RenderingContext) {
      mapRef = map;
      camera = new THREE.Camera();
      scene = new THREE.Scene();
      rafStart = performance.now();

      // Lighting calibrated for architectural digital twin day/night modes
      sunLight = new THREE.DirectionalLight(0xfff4e2, 2.4);
      sunLight.position.set(180, 260, 140);
      scene.add(sunLight);

      fillLight = new THREE.HemisphereLight(0xe8f1f2, 0x8b8476, 1.05);
      scene.add(fillLight);

      rimLight = new THREE.DirectionalLight(0xa8c8cc, 0.65);
      rimLight.position.set(-160, 110, -180);
      scene.add(rimLight);

      applyLighting(lightingMode);

      // Build scene nodes for every registered campus slot
      for (const slot of slots) {
        const group = new THREE.Group();
        group.name = slot.id;
        const dx = (slot.originLngLat[0] - BUTEX_CENTER[0]) * metersPerDegLng;
        const dz = -(slot.originLngLat[1] - BUTEX_CENTER[1]) * metersPerDegLat;
        group.position.set(dx, slot.altitudeMeters, dz);

        const rt: SlotRuntime = {
          slot,
          group,
          hasLoadedGlb: false,
        };
        slotRuntimes.push(rt);

        const { beaconGroup, ringMesh } = buildArchitecturalBeacon(
          slot,
          slot.landmarkId === selectedId,
          lightingMode
        );
        rt.beaconGroup = beaconGroup;
        rt.ringMesh = ringMesh;
        group.add(beaconGroup);
        scene.add(group);

        // Progressively load Blender GLB if configured
        if (slot.glbUrl) {
          gltfLoader.load(
            withBasePath(slot.glbUrl),
            (gltf) => {
              if (!scene) return;
              if (rt.beaconGroup) {
                group.remove(rt.beaconGroup);
                rt.beaconGroup = undefined;
              }
              const model = gltf.scene;
              model.scale.setScalar(slot.scale);
              model.rotation.set(
                (slot.rotationDeg[0] * Math.PI) / 180,
                (slot.rotationDeg[1] * Math.PI) / 180,
                (slot.rotationDeg[2] * Math.PI) / 180
              );
              group.add(model);
              rt.hasLoadedGlb = true;
              mapRef?.triggerRepaint();
            },
            undefined,
            () => {
              // Keep honest placeholder beacon visible if GLB is missing
              rt.hasLoadedGlb = false;
            }
          );
        }
      }

      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
        antialias: true,
      });
      renderer.autoClear = false;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
    },

    render(_gl: WebGL2RenderingContext, options: CustomRenderMethodInput) {
      if (!renderer || !scene || !camera || !isVisible) return;

      // Subtle breathing/rotation animation on survey beacon markers only
      const elapsed = (performance.now() - rafStart) * 0.001;
      for (const rt of slotRuntimes) {
        if (!rt.beaconGroup) continue;
        const marker = rt.beaconGroup.getObjectByName("floating-marker");
        if (marker) {
          marker.rotation.y = elapsed * 0.85;
          const baseHeight = (rt.slot.placeholderHeightMeters ?? 12) + 11.2;
          marker.position.y = baseHeight + Math.sin(elapsed * 1.9 + rt.group.position.x * 0.03) * 0.85;
        }
      }

      // MapLibre v6 provides defaultProjectionData.mainMatrix (Mercator -> clip space)
      const mainMatrix =
        options.defaultProjectionData?.mainMatrix ??
        options.modelViewProjectionMatrix;

      const rotationX = new THREE.Matrix4().makeRotationAxis(
        new THREE.Vector3(1, 0, 0),
        Math.PI / 2
      );

      // Transform from local tangent meters (X east, Y up, Z south) to Mercator space
      const worldMatrix = new THREE.Matrix4()
        .makeTranslation(
          originMercator.x,
          originMercator.y,
          originMercator.z
        )
        .scale(new THREE.Vector3(meterScale, -meterScale, meterScale))
        .multiply(rotationX);

      const m = new THREE.Matrix4().fromArray(
        Array.from(mainMatrix as ArrayLike<number>)
      );
      camera.projectionMatrix = m.multiply(worldMatrix);

      renderer.resetState();
      renderer.render(scene, camera);

      // Keep subtle marker animation responsive without starving CPU on static views
      if (selectedId) {
        mapRef?.triggerRepaint();
      }
    },

    onRemove() {
      scene?.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else {
            mat?.dispose();
          }
        }
      });
      renderer = null;
      scene = null;
      camera = null;
      slotRuntimes.length = 0;
      mapRef = null;
    },
  };

  return {
    layer,
    setLighting(mode: LightingMode) {
      lightingMode = mode;
      applyLighting(mode);
      rebuildBeacons();
    },
    setSelectedLandmark(landmarkId: string | null) {
      selectedId = landmarkId;
      rebuildBeacons();
    },
    setVisible(visible: boolean) {
      isVisible = visible;
      mapRef?.triggerRepaint();
    },
    dispose() {
      slotRuntimes.length = 0;
      renderer?.dispose();
      renderer = null;
      scene = null;
      camera = null;
      mapRef = null;
    },
  };
}
