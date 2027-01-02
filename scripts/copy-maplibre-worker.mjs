// MapLibre GL v6 runs its tile/GeoJSON worker from a separate ES module that
// bundlers do not emit on their own. Serve it (and its shared chunk) from /public.
import { copyFile, mkdir } from "node:fs/promises";

await mkdir("public/maplibre", { recursive: true });
for (const file of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) {
  await copyFile(`node_modules/maplibre-gl/dist/${file}`, `public/maplibre/${file}`);
}
