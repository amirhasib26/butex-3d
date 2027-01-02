# BUTEX 3D — Interactive Digital Campus

An interactive, full-screen architectural 3D digital twin prototype for **Bangladesh University of Textiles (BUTEX)** (`বাংলাদেশ টেক্সটাইল বিশ্ববিদ্যালয়`), 92 Shaheed Tajuddin Ahmed Avenue, Tejgaon Industrial Area, Dhaka-1208, Bangladesh.

> **Transparency & Attribution Notice:** This is an independent academic/student-developed digital-twin initiative compiled from public BUTEX official sources (`butex.edu.bd`, `newsite.butex.edu.bd`), OpenStreetMap, Wikimedia Commons, and verified Google Open Location Codes. It is **not** an officially endorsed BUTEX website unless formally adopted. All approximate prototype boundaries and placeholder volumes are explicitly flagged — no building coordinates, heights, or architectural details are fabricated.

![BUTEX 3D illustrative architectural schematic](public/images/og-digital-twin.jpg)
*Illustrative digital-twin schematic graphic — not a documentary photograph or surveyed campus plan.*

## Live Demo (GitHub Pages)

`https://amirhasib26.github.io/butex-3d/`

Every push to `main` builds the static export via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) and publishes it to GitHub Pages.

---

## Features

- **Full-Screen Architectural 3D Viewport**: Built with **MapLibre GL JS v6** and a reusable **Three.js `CustomLayerInterface`** centered in real-world meters at BUTEX (`23.7604° N, 90.4001° E`).
- **Provisional Architectural Models**: Parametric buildings (floors, windows, entrances, roofs, close-range detail) for all four halls and the mapped campus buildings, described in [`src/data/building-specs.ts`](src/data/building-specs.ts). These are estimates, not surveyed architecture. A Blender `.glb` registered in [`src/data/model-registry.ts`](src/data/model-registry.ts) replaces the procedural model.
- **OpenStreetMap Live Sync**: Click **OSM Sync** in the UI (or run `npm run sync:osm`) to pull verified OpenStreetMap campus boundaries, building footprints, and pedestrian corridors directly from the Overpass API with `localStorage` caching.
- **Search & Bilingual Campus Directory**: Press `⌘K` / `Ctrl+K` to search facilities, Bengali names, all **5 Faculties / 15 Departments** (`YE`, `FE`, `WPE`, `DCE`, `ESE`, `TME`, `AE`, `TFD`, `TEM`, `IPE`, `HSS`, `TMDM`, `PHY`, `CHEM`, `MATH`), all **4 Residential Halls** (including updated official name **Bir Protik Captain Sitara Begum Hall**), and **10 Affiliated Colleges**.
- **Campus Wayfinding & Route Visualization**: Shortest-path Dijkstra routing across verified anchor nodes showing distance and estimated walking time.
- **Basemap & Atmosphere Modes**: Instant toggle between **Map** (CARTO Positron / Dark Matter) and **Satellite** (Esri World Imagery), plus **Day / Night** lighting affecting both MapLibre layers and Three.js directional/hemisphere illumination.
- **Interactive Camera & Orbit Tour**: Zoom, Isometric/Top-Down pitch toggle, reset north, recenter, and smooth orbit tour.
- **Resilient 2D Fallback & Loading States**: Automatic zero-WebGL interactive SVG 2D fallback plus inline drafting-grid styling so the app remains usable even when external raster tiles are slow or offline.
- **Mobile & Desktop Responsive**: Floating glass HUD on desktop; adaptive scrollable bottom sheet for facility inspection on mobile.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling**: Tailwind CSS v4 (`Space Grotesk`, `IBM Plex Mono`, `Noto Sans Bengali`)
- **Mapping & 3D**: MapLibre GL JS v6, Three.js (`GLTFLoader`)
- **Data**: GeoJSON (`public/data/`), OpenStreetMap Overpass API, centralized TypeScript landmark registry
- **Deployment**: GitHub + Vercel

---

## Project Structure

```text
├── docs/
│   ├── BLENDER_PIPELINE.md     # Blender → GLB → MapLibre meter/axis workflow
│   └── DATA_SOURCES.md         # Full coordinate provenance & attribution audit
├── public/
│   ├── data/                   # Static GeoJSON (boundary, landmarks, placeholder plinths, paths)
│   ├── images/                 # Illustrative OG graphic
│   └── models/                 # Drop Blender-exported *.glb building assets here
├── scripts/
│   ├── fetch-osm-campus.mjs    # CLI script to sync OSM footprints into public/data/
│   └── blender/
│       └── export_building_glb.py
├── src/
│   ├── app/                    # Next.js App Router layout, globals.css, page.tsx
│   ├── components/             # CampusApp, CampusMap3D, CampusFallback2D, HUD & panels
│   ├── data/                   # campus-data.ts, model-registry.ts, map-styles.ts
│   └── lib/                    # types.ts, geo.ts, osm-sync.ts, three-campus-layer.ts
├── .env.example
└── vercel.json
```

---

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional: Sync Real OpenStreetMap Footprints Locally

```bash
npm run sync:osm
```

This writes verified OpenStreetMap geometry (`© OpenStreetMap contributors, ODbL`) to `public/data/osm-*.geojson`.

### Lint & Production Build

```bash
npm run lint
npm run build
```

---

## Environment Variables

The application works **out of the box with zero API keys** using CARTO Positron / Dark Matter and Esri World Imagery (with full attribution). To upgrade tiles or point to a custom provider, copy `.env.example` to `.env.local`:

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_MAPTILER_KEY` | Optional MapTiler API key for MapTiler Streets/Dark/Satellite tiles |
| `NEXT_PUBLIC_MAP_TILE_URL` | Optional custom raster basemap URL (`{z}/{x}/{y}`) |
| `NEXT_PUBLIC_SATELLITE_TILE_URL` | Optional custom satellite tile URL (`{z}/{x}/{y}`) |
| `NEXT_PUBLIC_OVERPASS_API_URL` | Optional Overpass API mirror (defaults to `https://overpass-api.de/api/interpreter`) |

---

## Deploying to Vercel

1. Push this repository to GitHub (`amirhasib26/butex-3d`).
2. Import the repository in **Vercel** — `vercel.json` is pre-configured for native Next.js builds (`npm run build`).
3. (Optional) Add any environment variables from `.env.example` under **Project Settings → Environment Variables**.
4. Deploy. Every push to `main` triggers an automated production deployment.

---

## Progressive 3D Roadmap

- [x] Verified campus anchor coordinates, official university data, 15 departments, 4 halls
- [x] Full-screen MapLibre GL JS + Three.js custom layer prototype with translucent placeholder beacons
- [x] Live OpenStreetMap Overpass footprint sync + 2D SVG fallback
- [ ] Confirm the Osmani, Nazrul and Sitara hall positions, and pin Medical Center and Central Playground
- [ ] Match each building model to photographs or drawings
- [ ] Author and export Blender `.glb` models for Main Gate, Central Library, Academic Buildings, Auditorium, and Shaheed Aziz Hall (see [`docs/BLENDER_PIPELINE.md`](docs/BLENDER_PIPELINE.md))
- [ ] Integrate upcoming 50-year campus master plan layers once officially published

---

## License & Attribution

See [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md) for complete source URLs, Wikimedia Commons CC attributions, and map tile copyright notices.
