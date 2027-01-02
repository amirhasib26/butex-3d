# Data Sources, Attribution & Accuracy Audit

BUTEX 3D strictly separates **verified facts/coordinates** from **approximate prototype geometry**.

## 1. Geographic Coordinates & Accuracy

| Landmark / Reference | Coordinates (WGS84) | Accuracy Tag | Source |
| --- | --- | --- | --- |
| Main Campus Center | `23.760400, 90.400100` | Verified Point | Wikipedia GeoHack (`23°45′37″N 90°24′00″E`) |
| BUTEX Main Gate | `23.760363, 90.399859` | Verified Point | Decoded Google Plus Code `Q96X+4WX` (`7MMGQ96X+4WX`) |
| BUTEX Auditorium | `23.760420, 90.399910` | Verified Sector | Shared compound code `Q96X+4WX` (~8 m display offset) |
| Central Library & E-Library | `23.760813, 90.400484` | Verified Point | Decoded Google Plus Code `QC62+85H` (`7MMGQC62+85H`) |
| Academic & Club Hub Anchor | `23.760688, 90.400797` | Verified Point | Decoded Google Plus Code `QC62+78F` (`7MMGQC62+78F`) |
| Shaheed Aziz Hall | `23.759538, 90.403484` | Verified Point | Decoded Google Plus Code `QC53+R99` (Latif Hostel Road) |
| DPI Jame Mosque (Context) | `23.760263, 90.401828` | Verified Point | Decoded Google Plus Code `QC62+4P4` (confirms east boundary) |
| Medical Center | Unpinned (`null`) | Pending Verification | Officially stated as ground floor of Academic Building near main entrance |
| G. M. A. G. Osmani Hall | `23.763610, 90.403450` | **Approximate** | Third-party directory listing ([WorldPlaces](https://bangladesh.worldplaces.me/places-in-dhaka/40021129-osmani-hall-butex.html)); 4 storeys officially stated |
| Syed Nazrul Islam Hall | `23.763354, 90.403346` | **Approximate** | Third-party directory listing ([yellowpages.net](https://www.yellowpages.net/phone-880-29114260-student-dormitory-Dhaka-BDEN260414.html)) |
| Bir Protik Captain Sitara Begum Hall | `23.761200, 90.401050` | **Estimate only** | No published position found; placed inside the approximate envelope |
| Central Playground | Unpinned (`null`) | Pending Verification | Wikipedia confirms centrally located open field; polygon pending OSM sync |

### Approximate Prototype Elements
- **Campus Boundary (`public/data/campus-boundary.geojson`)**: Schematic rectangular envelope (~11.6 acres) west of Dhaka Polytechnic Institute Jame Mosque (`90.401828° E`) and east of Shaheed Tajuddin Ahmed Avenue (`90.3997° E`). Replaced automatically by real OSM polygon when `OSM Sync` or `npm run sync:osm` is run.
- **Building models (`src/data/building-specs.ts`)**: Procedural and provisional. Footprints, floor counts (except Osmani Hall), colours, windows, entrances, roofs and orientation are estimates, not taken from photographs, drawings or a survey. No balconies are modelled because no reference supports them. The auditorium model is offset from its shared Plus Code so it does not sit on the gate and path. Boundary walls are omitted as none is verified. Trees and paved aprons are illustrative.
- **2D view plinths**: Octagonal markers at each mapped point; not footprints.
- **Conceptual Paths (`public/data/paths.geojson`)**: Schematic routing corridors connecting verified anchors until replaced by OSM pedestrian/road data.

## 2. Official University Sources
- [BUTEX Official Website](https://www.butex.edu.bd/)
- [BUTEX New Portal (Faculties, Departments, Halls)](https://newsite.butex.edu.bd/)
- [BUTEX Short History](https://www.butex.edu.bd/butex-a-short-history/) (`11.67 acres`, `86,800 sq. ft` academic/admin, `15 workshops`, `84,000 sq. ft` labs)
- [G. M. A. G. Osmani Hall](https://www.butex.edu.bd/g-m-a-g-osmani-hall/)
- [Shaheed Aziz Hall](https://www.butex.edu.bd/shaheed-aziz-hall/)
- [Syed Nazrul Islam Hall](https://www.butex.edu.bd/syed-nazrul-islam-hall/)
- [Bir Protik Captain Sitara Begum Hall](https://www.butex.edu.bd/bir-protik-captain-sitara-begum-hall/)
- [BUTEX Medical Center](https://www.butex.edu.bd/medical-center/)
- [BUTEX E-Library](https://www.butex.edu.bd/e-library/)
- [Bangladesh University of Textiles — Wikipedia](https://en.wikipedia.org/wiki/Bangladesh_University_of_Textiles) (notes `11.57 acres` minor variance vs official `11.67 acres`)

## 3. Imagery & Attribution
- **Wikimedia Commons**: Links point directly to original Creative Commons pages with full author/license attribution (`File:Butex_Arial_View.jpg`, CC BY-SA 4.0 by Blackpipets; `File:Osmani_hall,_BUTEX.jpg`, CC BY-SA 3.0 by Hasan).
- **Local Graphic (`public/images/og-digital-twin.jpg`)**: Generated architectural wireframe schematic used strictly for OpenGraph preview and the provenance modal — explicitly captioned as illustrative artwork, not a photograph.
- **Basemaps**:
  - OpenStreetMap contributors (`ODbL`)
  - CARTO Positron / Dark Matter
  - Esri World Imagery (Esri, Maxar, Earthstar Geographics)
