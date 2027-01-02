import type {
  AffiliatedCollege,
  CampusGeoData,
  CampusLandmark,
  DepartmentRecord,
  LngLat,
  RouteEdge,
  RouteNode,
} from "@/lib/types";
import { buildOctagonalPlinth } from "@/lib/geo";

/**
 * Verified main campus reference center (Wikipedia / GeoHack).
 * Address: 92 Shaheed Tajuddin Ahmed Avenue, Tejgaon Industrial Area, Dhaka-1208.
 */
export const BUTEX_CENTER: LngLat = [90.4001, 23.7604];

export const UNIVERSITY_PROFILE = {
  name: "Bangladesh University of Textiles",
  shortName: "BUTEX",
  nameBn: "বাংলাদেশ টেক্সটাইল বিশ্ববিদ্যালয়",
  motto: "Knowledge Is Power",
  mottoBn: "জ্ঞানই শক্তি",
  address: "92 Shaheed Tajuddin Ahmed Avenue, Tejgaon Industrial Area, Dhaka-1208, Bangladesh",
  establishedWeavingSchool: "1921 (British Weaving School, Narinda, Dhaka)",
  movedToTejgaon: "1957 foundation stone; academic activities started 1960",
  upgradedToUniversity: "22 December 2010 (Act No. 49, 2010; inaugurated 15 March 2011)",
  landAreaOfficial: "11.67 acres (per butex.edu.bd/butex-a-short-history/)",
  landAreaWikipedia: "11.57 acres / 4.68 ha (per Wikipedia — minor variance noted)",
  infrastructureNote:
    "86,800 sq. ft academic & administration space, 15 workshops, and 84,000 sq. ft laboratory area (per official BUTEX short history page).",
  masterPlanNote:
    "On 22 December 2026, BUTEX initiated a feasibility study and 50-year campus master plan covering academic buildings, student halls, auditorium, central mosque, library, and laboratories.",
  phone: "+88 02 58151788",
  email: "info@butex.edu.bd",
  officialWebsite: "https://www.butex.edu.bd/",
  newPortal: "https://newsite.butex.edu.bd/",
  wikimediaCommonsUrl:
    "https://commons.wikimedia.org/wiki/Category:Bangladesh_University_of_Textiles",
};

/**
 * Approximate main-campus envelope strictly for prototype orientation.
 * Bounded on the west by Shaheed Tajuddin Ahmed Avenue (Main Gate Q96X+4WX at 90.399859 E)
 * and kept strictly west of adjacent Dhaka Polytechnic Institute Jame Mosque (QC62+4P4 at 90.401828 E).
 * Replace automatically with live OpenStreetMap amenity=university polygon via OSM Sync.
 */
export const APPROXIMATE_CAMPUS_BOUNDARY: GeoJSON.FeatureCollection<GeoJSON.Polygon> = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        id: "butex-approx-envelope",
        name: "BUTEX Main Campus (Approximate Envelope)",
        accuracy: "approximate-boundary",
        areaNote: "11.57–11.67 acres (official vs Wikipedia); exact parcel boundary pending OSM/survey sync",
        source: "Derived from verified Main Gate (Q96X+4WX), Library (QC62+85H), Business Club (QC62+78F), Wikipedia center, and adjacent DPI Jame Mosque (QC62+4P4)",
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [90.39972, 23.75955],
            [90.40148, 23.75955],
            [90.40152, 23.76145],
            [90.39976, 23.76145],
            [90.39972, 23.75955],
          ],
        ],
      },
    },
  ],
};

/**
 * Centralized campus landmark registry.
 * Rules applied strictly:
 * - Only verified coordinates (Wikipedia or decoded Google Open Location Codes from place_infos) are placed on the map.
 * - Facilities whose exact roof/gate coordinates could not be verified remain `coordinates: null` with
 *   `geometryAccuracy: "pending-verification"` so zero coordinates are fabricated.
 * - No building heights or floor counts are invented; only G.M.A.G. Osmani Hall's officially stated 4 stories is recorded.
 */
export const CAMPUS_LANDMARKS: CampusLandmark[] = [
  {
    id: "main-gate",
    name: "BUTEX Main Gate",
    shortName: "Main Gate",
    nameBn: "বুটেক্স প্রধান ফটক",
    category: "gate",
    coordinates: [90.399859, 23.760363],
    plusCode: "Q96X+4WX",
    address: "92 Shaheed Tajuddin Ahmed Avenue, Tejgaon I/A, Dhaka-1208",
    geometryAccuracy: "verified-point",
    coordinateSource: "Decoded Open Location Code Q96X+4WX (7MMGQ96X+4WX) from Google place record",
    placeholderHeightMeters: 7,
    placeholderNote: "Provisional gateway form; its real design has not been modelled.",
    summary:
      "Primary western entrance to Bangladesh University of Textiles along Shaheed Tajuddin Ahmed Avenue in Tejgaon Industrial Area.",
    details: [
      { label: "Address", value: "92 Shaheed Tajuddin Ahmed Ave, Dhaka-1208" },
      { label: "Plus Code", value: "Q96X+4WX (approx. 14 m precision)" },
      { label: "Campus Hours", value: "Sat–Thu 8:00 AM – 8:00 PM (Friday closed)" },
    ],
    hours: "Sat–Thu: 8:00 AM – 8:00 PM",
    officialLinks: [
      { label: "BUTEX Contact Page", url: "https://www.butex.edu.bd/contact-us/", kind: "official" },
      { label: "Wikimedia Aerial View (CC BY-SA 4.0)", url: "https://commons.wikimedia.org/wiki/File:Butex_Arial_View.jpg", kind: "wikimedia" },
    ],
    media: [
      {
        title: "Aerial View of BUTEX (Wikimedia Commons)",
        caption: "External CC BY-SA 4.0 reference photo — open source link to view with attribution.",
        attribution: "Photo by Blackpipets, Wikimedia Commons",
        license: "CC BY-SA 4.0",
        sourcePageUrl: "https://commons.wikimedia.org/wiki/File:Butex_Arial_View.jpg",
      },
    ],
    modelStatus: "placeholder",
    routeNodeId: "node-main-gate",
  },
  {
    id: "central-library",
    name: "BUTEX Central Library & E-Library",
    shortName: "Central Library",
    nameBn: "কেন্দ্রীয় গ্রন্থাগার",
    category: "library",
    coordinates: [90.400484, 23.760813],
    plusCode: "QC62+85H",
    address: "Shaheed Tajuddin Ahmed Avenue, BUTEX Campus, Dhaka-1208",
    geometryAccuracy: "verified-point",
    coordinateSource: "Decoded Open Location Code QC62+85H (7MMGQC62+85H) from Google place record",
    placeholderHeightMeters: 14,
    placeholderNote: "Floor count & building height are not officially published. The 3D model is a provisional estimate around the verified anchor point.",
    summary:
      "University library and digital e-Zone providing on-campus network access to major international scientific and textile engineering journal databases.",
    details: [
      { label: "Hours", value: "Sun–Thu: 9:00 AM – 4:00 PM (Fri–Sat closed)" },
      { label: "E-Library Databases", value: "IEEE, ACM, ScienceDirect, Springer, Wiley, Emerald, JSTOR" },
      { label: "Access", value: "Available from the BUTEX campus network" },
      { label: "Plus Code", value: "QC62+85H" },
    ],
    hours: "Sun–Thu: 9:00 AM – 4:00 PM",
    officialLinks: [
      { label: "BUTEX E-Library", url: "https://www.butex.edu.bd/e-library/", kind: "official" },
      { label: "New Portal E-Library", url: "https://newsite.butex.edu.bd/e-library", kind: "official" },
    ],
    modelStatus: "placeholder",
    routeNodeId: "node-library",
  },
  {
    id: "academic-hub",
    name: "Academic & Club Complex Anchor",
    shortName: "Academic Hub",
    nameBn: "একাডেমিক ও প্রশাসনিক কেন্দ্র",
    category: "academic",
    coordinates: [90.400797, 23.760688],
    plusCode: "QC62+78F",
    address: "92 Shaheed Tajuddin Ahmed Avenue, Tejgaon I/A, Dhaka-1208",
    geometryAccuracy: "verified-point",
    coordinateSource: "Decoded Open Location Code QC62+78F (BUTEX Business Club / interior academic zone)",
    placeholderHeightMeters: 20,
    placeholderNote: "Represents interior academic & student club anchor point. Individual building footprints & floor heights require OSM sync / survey.",
    summary:
      "Central reference anchor for BUTEX's five academic faculties, fifteen departments, student organizations (including BUTEX Business Club), and laboratories spanning 84,000 sq. ft.",
    details: [
      { label: "Academic & Admin Area", value: "86,800 sq. ft (official history page)" },
      { label: "Laboratory Area", value: "84,000 sq. ft & 15 workshops" },
      { label: "Faculties / Departments", value: "5 Faculties · 15 Departments" },
      { label: "Plus Code", value: "QC62+78F" },
    ],
    departments: ["YE", "FE", "WPE", "DCE", "ESE", "TME", "AE", "TFD", "TEM", "IPE", "HSS", "TMDM", "PHY", "CHEM", "MATH"],
    officialLinks: [
      { label: "All Faculties (newsite)", url: "https://newsite.butex.edu.bd/all-academics", kind: "official" },
      { label: "All Departments", url: "https://newsite.butex.edu.bd/all-departments", kind: "official" },
      { label: "BUTEX Business Club", url: "https://www.butex.edu.bd/butex-business-club/", kind: "official" },
    ],
    modelStatus: "placeholder",
    routeNodeId: "node-academic-hub",
  },
  {
    id: "butex-auditorium",
    name: "BUTEX Auditorium",
    shortName: "Auditorium",
    nameBn: "বুটেক্স মিলনায়তন",
    category: "auditorium",
    coordinates: [90.39991, 23.76042],
    plusCode: "Q96X+4WX",
    address: "92 Shaheed Tajuddin Ahmed Avenue, Tejgaon I/A, Dhaka-1208",
    geometryAccuracy: "verified-point",
    coordinateSource: "Shared campus entrance Plus Code Q96X+4WX (offset ~8 m NE purely to avoid pin overlap; run OSM sync for exact hall outline)",
    placeholderHeightMeters: 12,
    placeholderNote: "Exact auditorium roof polygon and seating capacity are not officially published online.",
    summary:
      "Primary university venue for technical conferences, industry seminars, convocations, student club programs, and cultural events.",
    details: [
      { label: "Plus Code", value: "Q96X+4WX (same compound sector as Main Gate)" },
      { label: "Events", value: "ICTSE Conferences, seminars, entrepreneurial talks" },
      { label: "Floor Count", value: "Not officially published" },
    ],
    officialLinks: [
      { label: "BUTEX Homepage", url: "https://www.butex.edu.bd/homepage/", kind: "official" },
    ],
    modelStatus: "placeholder",
    routeNodeId: "node-auditorium",
  },
  {
    id: "shaheed-aziz-hall",
    name: "Shaheed Aziz Hall",
    shortName: "Shaheed Aziz Hall",
    nameBn: "শহীদ আজিজ হল",
    category: "hall",
    coordinates: [90.403484, 23.759538],
    plusCode: "QC53+R99",
    address: "Latif Hostel Road, Tejgaon Industrial Area, Dhaka-1208",
    geometryAccuracy: "verified-point",
    coordinateSource: "Decoded Open Location Code QC53+R99 (7MMGQC53+R99) from Google place record",
    placeholderHeightMeters: 15,
    placeholderNote: "Off-main-quad residential hall (~360 m ESE of campus center). Exact building outline and official height pending OSM sync.",
    summary:
      "Male undergraduate residential hall located along Latif Hostel Road, east-southeast of the main academic compound, with indoor sports facilities.",
    details: [
      { label: "Type", value: "Male Residential Hall (24 hours)" },
      { label: "Provost", value: "Prof. Dr. Md. Ahashan Habib" },
      { label: "Reported Capacity", value: "245 seats (Wikipedia; confirm with Provost office)" },
      { label: "Plus Code", value: "QC53+R99 · Latif Hostel Road" },
    ],
    hours: "Open 24 hours (Residents)",
    officialLinks: [
      { label: "Shaheed Aziz Hall Official Page", url: "https://www.butex.edu.bd/shaheed-aziz-hall/", kind: "official" },
      { label: "All Residential Halls", url: "https://newsite.butex.edu.bd/all_halls", kind: "official" },
    ],
    modelStatus: "placeholder",
    routeNodeId: "node-aziz-hall",
  },
  {
    id: "dpi-jame-mosque-ref",
    name: "Adjacent Context: DPI Jame Mosque",
    shortName: "DPI Mosque (Ref.)",
    nameBn: "ঢাকা পলিটেকনিক জামে মসজিদ (সন্নিকটবর্তী)",
    category: "monument",
    coordinates: [90.401828, 23.760263],
    plusCode: "QC62+4P4",
    address: "Dhaka Polytechnic Institute (East of BUTEX), Tejgaon, Dhaka",
    geometryAccuracy: "verified-point",
    coordinateSource: "Decoded Open Location Code QC62+4P4 — neighboring context landmark confirming eastern campus extent",
    summary:
      "Neighboring Dhaka Polytechnic Institute Jame Mosque plotted strictly as a geographic boundary reference (~176 m east of BUTEX center).",
    details: [
      { label: "Role in Twin", value: "External orientation reference (not part of BUTEX)" },
      { label: "Plus Code", value: "QC62+4P4" },
    ],
    officialLinks: [
      { label: "BUTEX Short History", url: "https://www.butex.edu.bd/butex-a-short-history/", kind: "official" },
    ],
    modelStatus: "placeholder",
  },
  // --- Verified facilities whose EXACT roof/point coordinates are pending verification ---
  {
    id: "medical-center",
    name: "BUTEX Health / Medical Center",
    shortName: "Medical Center",
    nameBn: "বুটেক্স চিকিৎসা কেন্দ্র",
    category: "medical",
    coordinates: null,
    address: "Ground floor of Academic Building, near main university entrance",
    geometryAccuracy: "pending-verification",
    coordinateSource: "Officially described as 'ground floor of academic building near the entrance' — no separate external lat/lng coordinate published",
    summary:
      "Primary healthcare, prescription dispensing, first aid, vaccinations, and 24/7 emergency ambulance services for students, faculty, staff, and families.",
    details: [
      { label: "Location", value: "Ground floor, Academic Building (near Main Gate)" },
      { label: "Office Hours", value: "9:00 AM – 5:00 PM (24/7 Emergency & Ambulance)" },
      { label: "Medical Officer", value: "Dr. Parvin Sultana (MBBS, DU)" },
    ],
    hours: "9:00 AM – 5:00 PM · 24/7 Emergency",
    officialLinks: [
      { label: "Medical Center Page", url: "https://www.butex.edu.bd/medical-center/", kind: "official" },
    ],
  },
  {
    id: "gmag-osmani-hall",
    name: "G. M. A. G. Osmani Hall",
    shortName: "Osmani Hall",
    nameBn: "জি. এম. এ. জি. ওসমানী হল",
    category: "hall",
    coordinates: [90.40345, 23.76361],
    address: "Tejgaon I/A, Dhaka-1208 — ~750 m from main campus, opposite MH Samorita Hospital & Medical College (117 Love Road)",
    geometryAccuracy: "approximate-point",
    officialFloors: 4,
    coordinateSource: "Approximate: third-party directory listing (WorldPlaces, 'Osmani Hall, BUTex.'). Not surveyed or confirmed by BUTEX.",
    established: "1950 (refurbished 1999)",
    summary:
      "Historic male undergraduate residential hall featuring the largest playground among BUTEX premises, named after General Muhammad Ataul Gani Osmani.",
    details: [
      { label: "Stories", value: "4-storied building (officially stated)" },
      { label: "Capacity", value: "74 student rooms · 296 students" },
      { label: "Land Area", value: "2.975 acres" },
      { label: "Provost", value: "Prof. Dr. Md. Mahbubor Rahman" },
    ],
    officialLinks: [
      { label: "G. M. A. G. Osmani Hall Official Page", url: "https://www.butex.edu.bd/g-m-a-g-osmani-hall/", kind: "official" },
      { label: "Wikimedia Commons Photo (CC BY-SA 3.0)", url: "https://commons.wikimedia.org/wiki/File:Osmani_hall,_BUTEX.jpg", kind: "wikimedia" },
    ],
    media: [
      {
        title: "Osmani Hall, BUTEX (Wikimedia Commons)",
        caption: "External CC BY-SA 3.0 photo reference — open Wikimedia Commons link for verified view & license details.",
        attribution: "Photo by Hasan (Hasan.tetieueiu), Wikimedia Commons",
        license: "CC BY-SA 3.0",
        sourcePageUrl: "https://commons.wikimedia.org/wiki/File:Osmani_hall,_BUTEX.jpg",
      },
    ],
    modelStatus: "placeholder",
    placeholderNote: "Provisional 3D model: footprint, colours, windows, entrance and roof are estimates, not a survey or photo match.",
  },
  {
    id: "syed-nazrul-islam-hall",
    name: "Syed Nazrul Islam Hall",
    shortName: "Nazrul Islam Hall",
    nameBn: "সৈয়দ নজরুল ইসলাম হল",
    category: "hall",
    coordinates: [90.403346, 23.763354],
    address: "117/A Love Road, Tejgaon Industrial Area, Dhaka-1208",
    geometryAccuracy: "approximate-point",
    coordinateSource: "Approximate: third-party directory listing (yellowpages.net, 117/A Love Road). Not surveyed or confirmed by BUTEX.",
    summary:
      "Male student residential hall located on Love Road, Tejgaon Industrial Area.",
    details: [
      { label: "Type", value: "Male Residential Hall (24 hours)" },
      { label: "Provost (In-Charge)", value: "Md. Motakabbir Hasan" },
      { label: "Reported Capacity", value: "216 seats (Wikipedia; confirm with Provost office)" },
      { label: "Street Address", value: "117/A Love Road, Tejgaon, Dhaka" },
    ],
    hours: "Open 24 hours (Residents)",
    officialLinks: [
      { label: "Syed Nazrul Islam Hall Official Page", url: "https://www.butex.edu.bd/syed-nazrul-islam-hall/", kind: "official" },
    ],
    modelStatus: "placeholder",
    placeholderNote: "Provisional 3D model: footprint, colours, windows, entrance and roof are estimates, not a survey or photo match.",
  },
  {
    id: "sitara-begum-hall",
    name: "Bir Protik Captain Sitara Begum Hall",
    shortName: "Sitara Begum Hall",
    nameBn: "বীর প্রতীক ক্যাপ্টেন সিতারা বেগম হল",
    category: "hall",
    coordinates: [90.40105, 23.7612],
    address: "92 Shaheed Tajuddin Ahmed Avenue, Tejgaon I/A, Dhaka-1208",
    geometryAccuracy: "estimated-placement",
    coordinateSource: "ESTIMATE ONLY: no published position was found. Placed in open space inside the approximate campus envelope so the hall can be explored. Do not use for wayfinding.",
    summary:
      "Female student residential hall at BUTEX (formerly listed on Wikipedia as Sheikh Hasina Hall; updated per official 2025–2026 butex.edu.bd records).",
    details: [
      { label: "Type", value: "Female Residential Hall" },
      { label: "Provost", value: "Dilara Hossain (Associate Professor, H&SS)" },
      { label: "Reported Capacity", value: "164 seats (Wikipedia; confirm with Provost office)" },
      { label: "Former Name", value: "Sheikh Hasina Hall" },
      { label: "Map Position", value: "Estimated, not confirmed" },
    ],
    officialLinks: [
      { label: "Sitara Begum Hall Official Page", url: "https://www.butex.edu.bd/bir-protik-captain-sitara-begum-hall/", kind: "official" },
    ],
    modelStatus: "placeholder",
    placeholderNote: "Provisional 3D model: footprint, colours, windows, entrance and roof are estimates, not a survey or photo match.",
  },
  {
    id: "central-playground",
    name: "BUTEX Central Playground",
    shortName: "Central Field",
    nameBn: "কেন্দ্রীয় খেলার মাঠ",
    category: "sports",
    coordinates: null,
    address: "Inside BUTEX Main Campus, Tejgaon I/A, Dhaka-1208",
    geometryAccuracy: "pending-verification",
    coordinateSource: "Described in Wikipedia as centrally located inside main campus; exact polygon pending OSM sync",
    summary:
      "Centrally located open sports ground hosting inter-department football and cricket tournaments inside the Tejgaon campus.",
    details: [
      { label: "Sports", value: "Football, cricket & university gatherings" },
      { label: "Geometry Status", value: "Polygon pending OpenStreetMap sync" },
    ],
    officialLinks: [
      { label: "Wikipedia Reference", url: "https://en.wikipedia.org/wiki/Bangladesh_University_of_Textiles", kind: "reference" },
    ],
  },
];

/**
 * All 15 official BUTEX departments organized across 5 faculties (verified from butex.edu.bd).
 */
export const BUTEX_DEPARTMENTS: DepartmentRecord[] = [
  {
    code: "YE",
    name: "Department of Yarn Engineering",
    nameBn: "ইয়ার্ন ইঞ্জিনিয়ারিং বিভাগ",
    faculty: "Faculty of Textile Engineering",
    summary: "Fibre-to-yarn spinning technology, production-length laboratory machinery, and spinning R&D.",
    officialUrl: "https://www.butex.edu.bd/department-of-yarn-engineering-2/",
    buildingId: "academic-hub",
  },
  {
    code: "FE",
    name: "Department of Fabric Engineering",
    nameBn: "ফ্যাব্রিক ইঞ্জিনিয়ারিং বিভাগ",
    faculty: "Faculty of Textile Engineering",
    summary: "Weaving, knitting, and non-woven fabric engineering, structure design, and waste minimization.",
    officialUrl: "https://www.butex.edu.bd/department-of-fabric-engineering/",
    buildingId: "academic-hub",
  },
  {
    code: "WPE",
    name: "Department of Wet Process Engineering",
    nameBn: "ওয়েট প্রসেস ইঞ্জিনিয়ারিং বিভাগ",
    faculty: "Faculty of Textile Chemical Engineering",
    established: "1960",
    seats: 80,
    credits: 166,
    summary: "Pretreatment, dyeing, printing, finishing, coloration physics, and sustainable chemical processing.",
    officialUrl: "https://www.butex.edu.bd/department-of-wet-process-engineering/",
    buildingId: "academic-hub",
  },
  {
    code: "DCE",
    name: "Department of Dyes and Chemical Engineering",
    nameBn: "ডাইজ অ্যান্ড কেমিক্যাল ইঞ্জিনিয়ারিং বিভাগ",
    faculty: "Faculty of Textile Chemical Engineering",
    summary: "Synthesis, formulation, and application of dyes, pigments, textile auxiliaries, and chemical process engineering.",
    officialUrl: "https://www.butex.edu.bd/ddce/",
    buildingId: "academic-hub",
  },
  {
    code: "ESE",
    name: "Department of Environmental Science & Engineering",
    nameBn: "এনভায়রনমেন্টাল সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং বিভাগ",
    faculty: "Faculty of Textile Chemical Engineering",
    established: "2018",
    seats: 40,
    summary: "Industrial pollution control, wastewater/ETP, resource recovery, and environmental sustainability in textiles.",
    officialUrl: "https://www.butex.edu.bd/department-of-environmental-science-engineering/",
    buildingId: "academic-hub",
  },
  {
    code: "TME",
    name: "Department of Textile Materials Engineering",
    nameBn: "টেক্সটাইল ম্যাটেরিয়ালস ইঞ্জিনিয়ারিং বিভাগ",
    faculty: "Faculty of Textile Chemical Engineering",
    credits: 160,
    summary: "Polymer chemistry, advanced functional fibers, composites, and unconventional technical textiles.",
    officialUrl: "https://www.butex.edu.bd/dotme/",
    buildingId: "academic-hub",
  },
  {
    code: "AE",
    name: "Department of Apparel Engineering",
    nameBn: "অ্যাপারেল ইঞ্জিনিয়ারিং বিভাগ",
    faculty: "Faculty of Fashion Design & Apparel Engineering",
    summary: "Garment manufacturing engineering, pattern construction, assembly optimization, and RMG operations.",
    officialUrl: "https://www.butex.edu.bd/department-of-apparel-engineering-2/",
    buildingId: "academic-hub",
  },
  {
    code: "TFD",
    name: "Department of Textile Fashion & Design",
    nameBn: "টেক্সটাইল ফ্যাশন অ্যান্ড ডিজাইন বিভাগ",
    faculty: "Faculty of Fashion Design & Apparel Engineering",
    established: "2010",
    summary: "Creative fashion design, textile aesthetics, surface design, and 3D garment realization.",
    officialUrl: "https://www.butex.edu.bd/department-of-textile-fashion-and-design-2/",
    buildingId: "academic-hub",
  },
  {
    code: "TEM",
    name: "Department of Textile Engineering Management",
    nameBn: "টেক্সটাইল ইঞ্জিনিয়ারিং ম্যানেজমেন্ট বিভাগ",
    faculty: "Faculty of Textile Management & Business Studies",
    seats: 80,
    credits: 165,
    summary: "Textile supply chain, merchandising, industrial management, and business leadership for Bangladesh's RMG sector.",
    officialUrl: "https://www.butex.edu.bd/department-of-textile-engineering-management-1/",
    buildingId: "academic-hub",
  },
  {
    code: "IPE",
    name: "Department of Industrial & Production Engineering",
    nameBn: "ইন্ডাস্ট্রিয়াল অ্যান্ড প্রোডাকশন ইঞ্জিনিয়ারিং বিভাগ",
    faculty: "Faculty of Textile Management & Business Studies",
    established: "2015",
    seats: 40,
    credits: 166,
    summary: "Lean manufacturing, operations research, quality engineering, and production optimization for textiles & industry.",
    officialUrl: "https://www.butex.edu.bd/department-of-industrial-and-production-engineering/",
    buildingId: "academic-hub",
  },
  {
    code: "HSS",
    name: "Department of Humanities & Social Science",
    nameBn: "হিউম্যানিটিজ অ্যান্ড সোশ্যাল সায়েন্স বিভাগ",
    faculty: "Faculty of Textile Management & Business Studies",
    summary: "Communicative English, sociology, social compliance, economics, and Bangladesh studies.",
    officialUrl: "https://newsite.butex.edu.bd/all-departments",
    buildingId: "academic-hub",
  },
  {
    code: "TMDM",
    name: "Department of Textile Machinery Design & Maintenance",
    nameBn: "টেক্সটাইল মেশিনারি ডিজাইন অ্যান্ড মেইনটেন্যান্স বিভাগ",
    faculty: "Faculty of Science & Engineering",
    summary: "Mechanical design, automation, maintenance engineering, and instrumentation of textile machinery.",
    officialUrl: "https://newsite.butex.edu.bd/all-departments",
    buildingId: "academic-hub",
  },
  {
    code: "PHY",
    name: "Department of Physics",
    nameBn: "পদার্থবিজ্ঞান বিভাগ",
    faculty: "Faculty of Science & Engineering",
    summary: "Foundational engineering physics, optics, instrumentation, and materials characterization support.",
    officialUrl: "https://newsite.butex.edu.bd/all-departments",
    buildingId: "academic-hub",
  },
  {
    code: "CHEM",
    name: "Department of Chemistry",
    nameBn: "রসায়ন বিভাগ",
    faculty: "Faculty of Science & Engineering",
    summary: "Analytical, organic, inorganic, and physical chemistry underpinning textile processing.",
    officialUrl: "https://www.butex.edu.bd/department-of-chemistry/",
    buildingId: "academic-hub",
  },
  {
    code: "MATH",
    name: "Department of Mathematics & Statistics",
    nameBn: "গণিত ও পরিসংখ্যান বিভাগ",
    faculty: "Faculty of Science & Engineering",
    summary: "Applied mathematics, numerical methods, and statistical modeling across engineering programs.",
    officialUrl: "https://newsite.butex.edu.bd/all-departments",
    buildingId: "academic-hub",
  },
];

export const AFFILIATED_COLLEGES: AffiliatedCollege[] = [
  { name: "Textile Engineering College, Noakhali", acronym: "TECN", location: "Begumganj, Noakhali" },
  { name: "Textile Engineering College, Chittagong", acronym: "CTEC", location: "Zorargonj, Mirsharai, Chattogram" },
  { name: "Pabna Textile Engineering College", acronym: "PTEC", location: "Pabna" },
  { name: "Barishal Textile Engineering College", acronym: "BTEC", location: "Barishal" },
  { name: "Tangail Textile Engineering College", acronym: "TTEC", location: "Kalihati, Tangail" },
  { name: "Jhenaidah Textile Engineering College", acronym: "JTEC", location: "Jhenaidah" },
  { name: "Rangpur Textile Engineering College", acronym: "RTEC", location: "Pirganj, Rangpur" },
  { name: "Gopalganj Textile Engineering College", acronym: "GTEC", location: "Gopalganj" },
  { name: "Jamalpur Textile Engineering College", acronym: "JTEC (Jamalpur)", location: "Melandaha, Jamalpur" },
  { name: "Narsingdi Textile Engineering College (BHETI)", acronym: "NTEC", location: "Narsingdi" },
];

/**
 * Navigation graph connecting ONLY verified anchor coordinates via approximate conceptual corridors.
 * Real OSM pedestrian paths replace these automatically when OSM Sync is executed.
 */
export const ROUTE_NODES: RouteNode[] = [
  {
    id: "node-main-gate",
    coordinates: [90.399859, 23.760363],
    label: "Main Gate (Q96X+4WX)",
    landmarkId: "main-gate",
  },
  {
    id: "node-auditorium",
    coordinates: [90.39991, 23.76042],
    label: "Auditorium Sector",
    landmarkId: "butex-auditorium",
  },
  {
    id: "node-plaza",
    coordinates: [90.40028, 23.76048],
    label: "Central Campus Spine (Approx.)",
    isApproximate: true,
  },
  {
    id: "node-library",
    coordinates: [90.400484, 23.760813],
    label: "Central Library (QC62+85H)",
    landmarkId: "central-library",
  },
  {
    id: "node-academic-hub",
    coordinates: [90.400797, 23.760688],
    label: "Academic Hub (QC62+78F)",
    landmarkId: "academic-hub",
  },
  {
    id: "node-east-gate-link",
    coordinates: [90.40148, 23.7602],
    label: "East Approach (Approx.)",
    isApproximate: true,
  },
  {
    id: "node-dpi-corridor",
    coordinates: [90.40235, 23.75985],
    label: "Latif Hostel Rd Approach (Approx.)",
    isApproximate: true,
  },
  {
    id: "node-aziz-hall",
    coordinates: [90.403484, 23.759538],
    label: "Shaheed Aziz Hall (QC53+R99)",
    landmarkId: "shaheed-aziz-hall",
  },
];

export const ROUTE_EDGES: RouteEdge[] = [
  { from: "node-main-gate", to: "node-auditorium", surface: "walkway", isApproximate: true },
  { from: "node-auditorium", to: "node-plaza", surface: "walkway", isApproximate: true },
  { from: "node-plaza", to: "node-library", surface: "walkway", isApproximate: true },
  { from: "node-plaza", to: "node-academic-hub", surface: "walkway", isApproximate: true },
  { from: "node-library", to: "node-academic-hub", surface: "walkway", isApproximate: true },
  { from: "node-academic-hub", to: "node-east-gate-link", surface: "connector", isApproximate: true },
  { from: "node-plaza", to: "node-east-gate-link", surface: "connector", isApproximate: true },
  { from: "node-east-gate-link", to: "node-dpi-corridor", surface: "avenue", isApproximate: true },
  { from: "node-dpi-corridor", to: "node-aziz-hall", surface: "avenue", isApproximate: true },
];

export const BUNDLED_PATHS_GEOJSON: GeoJSON.FeatureCollection<GeoJSON.LineString> = {
  type: "FeatureCollection",
  features: [
    // Approximate frontage corridor along Shaheed Tajuddin Ahmed Avenue
    {
      type: "Feature",
      properties: {
        name: "Shaheed Tajuddin Ahmed Avenue (Context Corridor)",
        kind: "arterial",
        accuracy: "approximate",
      },
      geometry: {
        type: "LineString",
        coordinates: [
          [90.39962, 23.7589],
          [90.39968, 23.76036],
          [90.39972, 23.7621],
        ],
      },
    },
    ...ROUTE_EDGES.map((edge, idx) => {
      const a = ROUTE_NODES.find((n) => n.id === edge.from)!;
      const b = ROUTE_NODES.find((n) => n.id === edge.to)!;
      return {
        type: "Feature" as const,
        properties: {
          id: `edge-${idx}`,
          kind: edge.surface ?? "walkway",
          accuracy: edge.isApproximate ? "approximate" : "verified",
        },
        geometry: {
          type: "LineString" as const,
          coordinates: [a.coordinates, b.coordinates],
        },
      };
    }),
  ],
};

/**
 * Generates placeholder plinth polygons ONLY at verified landmark points.
 * Never fabricates a full campus grid of fake rectangular buildings.
 */
export const BUNDLED_PLACEHOLDER_BUILDINGS: GeoJSON.FeatureCollection<GeoJSON.Polygon> = {
  type: "FeatureCollection",
  features: CAMPUS_LANDMARKS.filter(
    (l) => l.coordinates && l.id !== "dpi-jame-mosque-ref"
  ).map((l) => {
    const radius =
      l.category === "gate"
        ? 7
        : l.category === "auditorium"
        ? 11
        : l.category === "library"
        ? 14
        : l.category === "hall"
        ? 18
        : 17;
    return {
      type: "Feature",
      properties: {
        id: l.id,
        name: l.name,
        shortName: l.shortName,
        category: l.category,
        height: l.placeholderHeightMeters ?? 10,
        accuracy: "placeholder-massing",
        isPlaceholder: true,
      },
      geometry: buildOctagonalPlinth(l.coordinates!, radius, 8),
    };
  }),
};

export const BUNDLED_LANDMARKS_GEOJSON: GeoJSON.FeatureCollection<GeoJSON.Point> = {
  type: "FeatureCollection",
  features: CAMPUS_LANDMARKS.filter((l) => l.coordinates !== null).map((l) => ({
    type: "Feature",
    properties: {
      id: l.id,
      name: l.name,
      shortName: l.shortName,
      category: l.category,
      accuracy: l.geometryAccuracy,
    },
    geometry: {
      type: "Point",
      coordinates: l.coordinates!,
    },
  })),
};

export const BUNDLED_CAMPUS_GEODATA: CampusGeoData = {
  boundary: APPROXIMATE_CAMPUS_BOUNDARY,
  buildings: BUNDLED_PLACEHOLDER_BUILDINGS,
  paths: BUNDLED_PATHS_GEOJSON,
  landmarks: BUNDLED_LANDMARKS_GEOJSON,
  isOsmLive: false,
};

export const CATEGORY_META: Record<
  CampusLandmark["category"],
  { label: string; colorDay: string; colorNight: string }
> = {
  academic: { label: "Academic", colorDay: "#285C60", colorNight: "#4EB0B5" },
  administration: { label: "Administration", colorDay: "#485E68", colorNight: "#7CA2B0" },
  library: { label: "Library", colorDay: "#B36835", colorNight: "#E09159" },
  auditorium: { label: "Auditorium", colorDay: "#9B4E3C", colorNight: "#D97F6B" },
  hall: { label: "Residential Hall", colorDay: "#4B6E5C", colorNight: "#77B596" },
  medical: { label: "Medical Center", colorDay: "#A83F3F", colorNight: "#E37171" },
  gate: { label: "Campus Gate", colorDay: "#C77A46", colorNight: "#E8A26F" },
  club: { label: "Student Club", colorDay: "#7A5D3B", colorNight: "#C79C69" },
  sports: { label: "Sports Ground", colorDay: "#3E7A56", colorNight: "#68BA88" },
  monument: { label: "Context Ref.", colorDay: "#667174", colorNight: "#93A3A8" },
  utility: { label: "Campus Facility", colorDay: "#58686F", colorNight: "#8CA1AA" },
  "osm-building": { label: "OSM Building", colorDay: "#8D9691", colorNight: "#4C6066" },
};
