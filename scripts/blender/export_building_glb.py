"""
Blender Python Export Script for BUTEX 3D Digital Campus.

Usage (inside Blender 3.6+ or headless CLI):
  blender --background my_building.blend --python scripts/blender/export_building_glb.py -- \
      --output public/models/central-library.glb

Conventions expected by src/lib/three-campus-layer.ts:
  - Real-world meter scale (1 Blender unit = 1 meter)
  - Ground base centered at Z = 0 in Blender (exported as Y = 0 in glTF Y-up)
  - Building origin placed at the anchor coordinate registered in src/data/model-registry.ts
  - Draco compression optional; keep triangles lightweight (< 25k tris/building) for mobile WebGL.
"""
import os
import sys
import bpy


def parse_output_path() -> str:
    argv = sys.argv
    if "--" in argv:
        custom = argv[argv.index("--") + 1 :]
        for i, token in enumerate(custom):
            if token == "--output" and i + 1 < len(custom):
                return os.path.abspath(custom[i + 1])
    return os.path.abspath("public/models/exported-building.glb")


def main() -> None:
    out_path = parse_output_path()
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    # Apply transforms so exported scale & orientation match real-world meters
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.select_set(True)
    if bpy.context.selected_objects:
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_draco_mesh_compression_enable=False,
    )
    print(f"[BUTEX 3D] Exported GLB -> {out_path}")


if __name__ == "__main__":
    main()
