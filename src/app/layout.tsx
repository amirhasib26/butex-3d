import type { Metadata, Viewport } from "next";
import {
  IBM_Plex_Mono,
  Noto_Sans_Bengali,
  Space_Grotesk,
} from "next/font/google";
import { withBasePath } from "@/lib/assets";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const notoSansBengali = Noto_Sans_Bengali({
  variable: "--font-noto-sans-bengali",
  subsets: ["bengali"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://butex-3d.vercel.app"
  ),
  title: "BUTEX 3D — Interactive Digital Campus",
  description:
    "Interactive architectural 3D digital twin for Bangladesh University of Textiles (BUTEX), Tejgaon, Dhaka. Explore verified campus anchors, OpenStreetMap footprints, faculties, departments, residential halls, and campus routes.",
  openGraph: {
    title: "BUTEX 3D — Interactive Digital Campus",
    description:
      "Full-screen 3D campus exploration experience for Bangladesh University of Textiles (BUTEX), Dhaka, built with Next.js, MapLibre GL JS, and Three.js.",
    images: [
      {
        url: withBasePath("/images/og-digital-twin.jpg"),
        width: 1408,
        height: 768,
        alt: "BUTEX 3D Digital Twin illustrative architectural schematic",
      },
    ],
    type: "website",
  },
  keywords: [
    "BUTEX",
    "Bangladesh University of Textiles",
    "BUTEX 3D",
    "Digital Campus",
    "Tejgaon Dhaka",
    "MapLibre",
    "Three.js",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0e171a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${ibmPlexMono.variable} ${notoSansBengali.variable} h-full antialiased`}
    >
      <body className="h-full overflow-hidden font-sans">{children}</body>
    </html>
  );
}
