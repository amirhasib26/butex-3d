# Blender → GLB → MapLibre 3D Pipeline

This project renders progressive building models directly on Earth coordinates using MapLibre GL JS v6's `CustomLayerInterface` powered by Three.js (`GLTFLoader`).

## Coordinate Frame Conventions

[`src/lib/three-campus-layer.ts`](../src/lib/three-campus-layer.ts) sets up a local right-handed tangent plane centered at BUTEX (`23.7604° N, 90.4001° E`):

| Axis | Direction | Units |
| --- | --- | --- |
| `+X` | East | Real meters |
| `+Y` | Up (elevation) | Real meters |
| `-Z` | North (`+Z` South) | Real meters |

## Step-by-Step Workflow

1. **Verify Footprint First**
   Run `npm run sync:osm` (or use the in-app **OSM Sync** button) to inspect verified OpenStreetMap building outlines before modeling. Do **not** guess footprints or heights — cross-check with site photos or campus drawings.

2. **Model in Blender (3.6+ / 4.x)**
   - Set **Scene Units** to `Metric`, `Unit Scale = 1.0`.
   - Center the building's base reference anchor at `(0, 0, 0)` with ground level resting on `Z = 0` (Blender exports Z-up to glTF Y-up automatically).
   - Align the building's north wall toward `+Y` in Blender (`-Z` in glTF/Three.js).
   - Keep geometry mobile-friendly: `< 25,000` triangles per building, `1024×1024` or `2048×2048` PBR textures (JPG/WebP/PNG), merged static materials.

3. **Export with the Calibrated Script**
   ```bash
   blender --background my_library.blend \
     --python scripts/blender/export_building_glb.py -- \
     --output public/models/central-library.glb
   ```

4. **Register the GLB Slot**
   Edit [`src/data/model-registry.ts`](../src/data/model-registry.ts):
   ```ts
   {
     id: "slot-central-library",
     landmarkId: "central-library",
     name: "Central Library & E-Library",
     glbUrl: "/models/central-library.glb",
     originLngLat: [90.400484, 23.760813],
     altitudeMeters: 0,
     rotationDeg: [0, 0, 0],
     scale: 1,
     status: "verified-glb",
     attribution: "Surveyed campus model by <author>",
     blenderSourceNote: "Modeled from verified footprint & measured elevation.",
   }
   ```

5. **Verify Alignment**
   Run `npm run dev`, switch to **Satellite** + **3D**, and confirm the GLB sits cleanly over the real roof footprint. Adjust `originLngLat` or `rotationDeg[1]` (yaw in degrees) as needed.
