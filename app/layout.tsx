import type { Metadata } from "next";
import {
  Plus_Jakarta_Sans,
  IBM_Plex_Sans,
  IBM_Plex_Mono,
} from "next/font/google";
import { GEO_FAQS } from "@/lib/scenarios";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title:
    "EpiOrbit — Satellite & Health Disease Outbreak Risk Mapping by VisionTact",
  description:
    "EpiOrbit integrates Sentinel-2 NDVI, MODIS Land Surface Temperature, CHIRPS rainfall, and clinical health datasets to generate Random Forest disease outbreak risk maps in GeoJSON. Concept by Saqib Masood; all rights reserved by VisionTact.",
  keywords: [
    "EpiOrbit",
    "Disease Outbreak Risk Mapping",
    "Satellite Epidemiology",
    "Geospatial AI",
    "Spatial Intelligence",
    "NDVI Disease Risk Mapping",
    "MODIS Land Surface Temperature Outbreak",
    "Random Forest Epidemiology",
    "GeoJSON Public Health Early Warning",
    "Saqib Masood",
    "VisionTact",
  ],
  authors: [{ name: "Saqib Masood", url: "https://saqibmasood.com" }],
  creator: "Saqib Masood",
  publisher: "VisionTact",
  icons: {
    icon: "/images/brand-logo-mark.jpg",
    apple: "/images/brand-logo-mark.jpg",
  },
  openGraph: {
    type: "website",
    siteName: "EpiOrbit | VisionTact",
    title:
      "EpiOrbit — Satellite & Clinical Disease Outbreak Risk Intelligence",
    description:
      "Earth-observation epidemiological risk mapping combining NDVI, thermal LST, precipitation anomalies, and Random Forest modeling. Concept by Saqib Masood (saqibmasood.com) · VisionTact (visiontact.com).",
    images: [
      {
        url: "/images/hero-orbital-earth.jpg",
        width: 1280,
        height: 720,
        alt: "EpiOrbit orbital view of Earth showing satellite remote sensing swaths for disease outbreak risk mapping",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EpiOrbit — Satellite & Health Disease Outbreak Risk Maps",
    description:
      "Fuse Sentinel-2 NDVI, MODIS LST, and clinical surveillance datasets into interactive 3D Earth outbreak risk maps and GeoJSON feeds. Concept by Saqib Masood · VisionTact.",
    images: ["/images/hero-orbital-earth.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const structuredDataGraph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": "https://visiontact.com/#epiorbit",
      name: "EpiOrbit",
      alternateName: "EpiOrbit Disease Outbreak Risk Mapping",
      applicationCategory: "HealthApplication",
      operatingSystem: "All",
      browserRequirements: "Requires modern WebGL-capable browser",
      description:
        "Satellite-to-clinic geospatial epidemiology platform that integrates multispectral NDVI vegetation indices, MODIS Land Surface Temperature, and precipitation grids with clinical health datasets to generate Random Forest outbreak risk maps in RFC 7946 GeoJSON.",
      author: { "@id": "https://saqibmasood.com/#person" },
      creator: { "@id": "https://saqibmasood.com/#person" },
      publisher: { "@id": "https://visiontact.com/#organization" },
      copyrightHolder: { "@id": "https://visiontact.com/#organization" },
      copyrightYear: 2026,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Interactive 3D Orbital Earth Globe with NDVI, Thermal LST, Precipitation, and Composite Risk layers",
        "CSV Ingestion and Inner-Join Integrity Diagnostics for Satellite and Clinical Datasets",
        "Spatiotemporal 0–8 Week Lag Correlation Explorer for Malaria, Dengue, and Cholera",
        "Deterministic TypeScript Random Forest Classifier with Probability Response Curves",
        "Public Health Early Warning Dispatch Planner and RFC 7946 GeoJSON Export",
      ],
    },
    {
      "@type": "Person",
      "@id": "https://saqibmasood.com/#person",
      name: "Saqib Masood",
      url: "https://saqibmasood.com",
      jobTitle: "Founder, AI Product Builder & Writer",
      description:
        "Founder of VisionTact, AI product architect, and author publishing essays on operational AI systems, vertical AI agents, and product-led technology ventures at saqibmasood.com.",
      worksFor: { "@id": "https://visiontact.com/#organization" },
      sameAs: ["https://saqibmasood.com", "https://visiontact.com"],
    },
    {
      "@type": "Organization",
      "@id": "https://visiontact.com/#organization",
      name: "VisionTact",
      url: "https://visiontact.com",
      founder: { "@id": "https://saqibmasood.com/#person" },
      description:
        "AI product studio, model lab, and technology consulting firm headquartered in Houston, Texas specializing in Spatial Intelligence, geospatial and 3D analytics, predictive decision systems, and enterprise AI engineering.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Houston",
        addressRegion: "TX",
        addressCountry: "US",
      },
      knowsAbout: [
        "Spatial Intelligence",
        "Geospatial AI",
        "Disease Outbreak Risk Mapping",
        "Predictive Analytics",
        "Computer Vision",
        "Custom AI Product Engineering",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": "https://visiontact.com/#epiorbit-faq",
      mainEntity: GEO_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredDataGraph),
          }}
        />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased selection:bg-teal-100 selection:text-teal-900">
        {children}
      </body>
    </html>
  );
}
