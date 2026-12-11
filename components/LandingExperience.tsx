"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Globe,
  Database,
  Activity,
  Cpu,
  Radio,
} from "lucide-react";
import OrbitalEarthGlobe, { type GlobePin } from "./OrbitalEarthGlobe";
import {
  GLOBAL_HOTSPOTS,
  PATHOGEN_MATRIX,
  GEO_FAQS,
} from "@/lib/scenarios";

const DEMO_MODULES = [
  {
    id: "observatory",
    index: "01",
    title: "Orbital Risk Observatory",
    submodules: "3D Earth Globe · WGS 84 Spatial Risk Projection",
    description:
      "Inspect continental and district-level outbreak hotspots across live switchable NDVI, Thermal LST, Precipitation, and Composite Risk layers with raycast selection and coordinate crosshairs.",
    icon: Globe,
    span: "lg:col-span-2",
  },
  {
    id: "ingestion",
    index: "02",
    title: "Satellite & Health Ingestion",
    submodules: "Environmental Raster CSV · Clinical Registry & Join Audit",
    description:
      "Edit or upload regional environmental zonal statistics and health surveillance CSVs with live schema validation and inner-join diagnostics.",
    icon: Database,
    span: "lg:col-span-1",
  },
  {
    id: "lag-lab",
    index: "03",
    title: "Spatiotemporal Lag Lab",
    submodules: "0–8 Week Pearson Lag Explorer · Pathogen Suitability Matrix",
    description:
      "Quantify biological delays between monsoon rainfall or vegetation green-up and clinical case peaks across Malaria, Dengue, and Cholera cohorts.",
    icon: Activity,
    span: "lg:col-span-1",
  },
  {
    id: "model-studio",
    index: "04",
    title: "Random Forest Model Studio",
    submodules: "Seeded Ensemble Tuning · Probability Response Curve & Metrics",
    description:
      "Configure decision tree counts, random seeds, and tree depth to evaluate live confusion matrices, Brier scores, and ensemble probability boundaries.",
    icon: Cpu,
    span: "lg:col-span-1",
  },
  {
    id: "dispatch",
    index: "05",
    title: "Early Warning & GeoJSON Export",
    submodules: "Threshold Intervention Planner · RFC 7946 GeoJSON & REST API",
    description:
      "Simulate risk alert cutoffs to prioritize larviciding, WASH chlorination, and clinic surges, then export standardized GeoJSON and CSV tables.",
    icon: Radio,
    span: "lg:col-span-1",
  },
];

export default function LandingExperience() {
  const [selectedHotspotId, setSelectedHotspotId] = useState<string>(
    GLOBAL_HOTSPOTS[0].id
  );
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const globePins: GlobePin[] = useMemo(
    () =>
      GLOBAL_HOTSPOTS.map((h) => ({
        id: h.id,
        label: h.name,
        sublabel: `${h.country} · ${h.pathogen}`,
        lat: h.lat,
        lon: h.lon,
        riskScore: h.riskScore,
        ndvi: h.ndvi,
        lstCelsius: h.lstCelsius,
        precipMm: h.precipMm,
        detail: h.summary,
      })),
    []
  );

  const selectedHotspot = useMemo(
    () =>
      GLOBAL_HOTSPOTS.find((h) => h.id === selectedHotspotId) ??
      GLOBAL_HOTSPOTS[0],
    [selectedHotspotId]
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* 3-Zone Top Bar Contract (Dark Orbital Chrome) */}
      <header className="sticky top-0 z-40 bg-[#050914]/95 border-b border-slate-800/90">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand mark + single-line wordmark */}
          <Link
            href="/"
            className="flex items-center gap-2.5 text-white whitespace-nowrap shrink-0"
          >
            <span className="relative w-8 h-8 rounded-md overflow-hidden border border-slate-700 shrink-0">
              <Image
                src="/images/brand-logo-mark.jpg"
                alt="Disease-Outbreak-Mapping logo emblem"
                fill
                className="object-cover"
                referrerPolicy="no-referrer"
                priority
              />
            </span>
            <span className="font-[family-name:var(--font-display)] text-sm sm:text-base font-semibold tracking-tight">
              Disease-Outbreak-Mapping
            </span>
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <a
              href="#orbital-globe"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Orbital Globe
            </a>
            <a
              href="#methodology"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Methodology
            </a>
            <a
              href="#vectors"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Vector Matrix
            </a>
            <a
              href="#modules"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Demo Modules
            </a>
            <a
              href="#faq"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Research FAQ
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 rounded-md hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              Launch Demo App
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO: Google Earth Orbital Surveillance Stage */}
        <section
          id="orbital-globe"
          className="bg-[#050914] text-slate-100 border-b border-slate-800"
        >
          <div className="max-w-[1440px] mx-auto px-6 pt-12 pb-14 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-8 space-y-4">
                <p className="text-xs font-medium text-cyan-400 tracking-wide">
                  Earth Observation Epidemiology · Spatial Intelligence Concept
                  by Saqib Masood · VisionTact
                </p>
                <h1 className="font-[family-name:var(--font-display)] text-[clamp(2.25rem,4vw,3.65rem)] font-semibold tracking-tight leading-[1.08] text-white text-balance">
                  Satellite and clinical intelligence fused into predictive
                  outbreak risk maps
                </h1>
                <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
                  Disease-Outbreak-Mapping integrates Sentinel-2 NDVI vegetation
                  indices, MODIS Land Surface Temperature, and CHIRPS
                  precipitation grids with regional health surveillance records
                  to compute district-level Random Forest outbreak probabilities
                  weeks before clinical caseloads peak.
                </p>
              </div>

              <div className="lg:col-span-4 flex flex-wrap lg:justify-end items-center gap-4">
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-cyan-400 rounded-lg hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0"
                >
                  Open Interactive Demo
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#methodology"
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-slate-200 border border-slate-700 rounded-lg hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Architecture
                </a>
              </div>
            </div>

            {/* Interactive 3D Google Earth-Style WebGL Globe */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <OrbitalEarthGlobe
                pins={globePins}
                selectedPinId={selectedHotspotId}
                onSelectPin={(pin) => setSelectedHotspotId(pin.id)}
                heightClass="h-[520px] sm:h-[580px] lg:h-[630px]"
              />
            </motion.div>

            {/* Full-width 4-Column Orbital Hotspot Readout Strip below Hero Globe */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#091122] border border-slate-800 rounded-xl p-5">
              <div className="md:col-span-5 space-y-1.5 pr-4 border-b md:border-b-0 md:border-r border-slate-800 pb-4 md:pb-0">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>{selectedHotspot.country}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedHotspot.pathogen} Surveillance</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {selectedHotspot.lat.toFixed(2)}°,{" "}
                    {selectedHotspot.lon.toFixed(2)}°
                  </span>
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
                  {selectedHotspot.name}
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedHotspot.summary}
                </p>
              </div>

              <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4 items-center">
                <div>
                  <div className="text-xs text-slate-400">Outbreak Risk</div>
                  <div
                    className={`mt-1 text-2xl font-mono font-semibold tabular-nums ${
                      selectedHotspot.riskScore >= 0.7
                        ? "text-rose-400"
                        : selectedHotspot.riskScore >= 0.45
                          ? "text-amber-400"
                          : "text-teal-400"
                    }`}
                  >
                    {(selectedHotspot.riskScore * 100).toFixed(0)}%
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {selectedHotspot.riskScore >= 0.7
                      ? "High Alert"
                      : selectedHotspot.riskScore >= 0.45
                        ? "Elevated Watch"
                        : "Baseline"}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-400">NDVI / LST</div>
                  <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-white">
                    {selectedHotspot.ndvi.toFixed(2)}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-400">
                    {selectedHotspot.lstCelsius.toFixed(1)} °C thermal
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-400">Rainfall Pulse</div>
                  <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-white">
                    {selectedHotspot.precipMm}
                    <span className="text-xs text-slate-400 ml-1">mm</span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-400">
                    {selectedHotspot.leadTimeWeeks}-wk EWS lead
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-400">Exposed Pop.</div>
                  <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-cyan-300">
                    {selectedHotspot.populationAtRisk}
                  </div>
                  <Link
                    href="/demo"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 mt-0.5"
                  >
                    Simulate basin
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: Earth-to-Clinic Mechanism (Asymmetric Bento with Generated Visuals) */}
        <section
          id="methodology"
          className="py-20 bg-slate-50 border-b border-slate-200"
        >
          <div className="max-w-[1440px] mx-auto px-6 space-y-12">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-semibold text-teal-700">
                Earth-to-Clinic Fusion Architecture
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 text-balance">
                How orbital environmental telemetry predicts epidemiological
                surges before clinics see them
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Vector-borne and waterborne diseases respond measurably to
                physical microclimates. By extracting zonal statistics from
                multi-sensor satellite passes and joining them with historical
                clinical registries, public health teams gain weeks of proactive
                intervention lead time.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Marquee Card 01 */}
              <article className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="relative h-64 sm:h-72 w-full bg-slate-900">
                  <Image
                    src="/images/satellite-ndvi-fusion.jpg"
                    alt="Overhead Sentinel-2 natural color and NDVI false-color river delta satellite imagery"
                    fill
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-slate-500">
                      01. Sentinel-2 &amp; Landsat Multispectral Extraction
                    </div>
                    <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-slate-900">
                      Vegetation Canopy &amp; Surface Water Indices (NDVI / NDWI)
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Normalized Difference Vegetation Index measures surface
                      reflectance across near-infrared and red bands to map
                      canopy humidity and shaded resting niches for{" "}
                      <em>Anopheles</em> and <em>Aedes</em> vectors, while NDWI
                      pinpoints stagnant floodwater breeding pools.
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-200 grid grid-cols-3 gap-4 font-mono tabular-nums">
                    <div>
                      <div className="text-lg font-semibold text-slate-900">
                        10 m
                      </div>
                      <div className="text-[11px] font-sans text-slate-500">
                        Sentinel-2 resolution
                      </div>
                    </div>
                    <div>
                      <div className="text-lg font-semibold text-slate-900">
                        5-day
                      </div>
                      <div className="text-[11px] font-sans text-slate-500">
                        Orbital revisit cycle
                      </div>
                    </div>
                    <div>
                      <div className="text-lg font-semibold text-slate-900">
                        -1 to +1
                      </div>
                      <div className="text-[11px] font-sans text-slate-500">
                        Normalized NDVI range
                      </div>
                    </div>
                  </div>
                </div>
              </article>

              {/* Stacked Cards 02 & 03 */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex-1 flex flex-col">
                  <div className="relative h-44 w-full bg-slate-900">
                    <Image
                      src="/images/thermal-lst-radar.jpg"
                      alt="Orbital thermal infrared Land Surface Temperature scan of a coastal metropolitan basin"
                      fill
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="text-xs font-mono text-slate-500">
                      02. NASA MODIS Thermal &amp; CHIRPS Precipitation
                    </div>
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-slate-900">
                      Thermal Incubation Windows &amp; Flood Anomalies
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Day/night Land Surface Temperature governs mosquito
                      gonotrophic cycles and pathogen Extrinsic Incubation
                      Period (EIP), while CHIRPS rainfall grids capture
                      monsoon runoff driving waterborne cholera risk.
                    </p>
                  </div>
                </article>

                <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex-1 flex flex-col">
                  <div className="relative h-44 w-full bg-slate-900">
                    <Image
                      src="/images/ews-command-field.jpg"
                      alt="Public health spatial intelligence studio displaying continental Earth observation risk contours"
                      fill
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="text-xs font-mono text-slate-500">
                      03. Random Forest Modeling &amp; GeoJSON EWS
                    </div>
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-slate-900">
                      Spatiotemporal Ensembles to Field Dispatch
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Zonal indicators join with district case registries on{" "}
                      <span className="font-mono text-slate-800">region_id</span>{" "}
                      to train deterministic Random Forest models outputting RFC
                      7946 GeoJSON surfaces ready for GIS and mobile EWS tools.
                    </p>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Disease Vector Matrix & Biological Lag Science */}
        <section id="vectors" className="py-20 bg-white border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-6 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-semibold text-teal-700">
                  Validated Epidemiological Pathways
                </p>
                <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                  Satellite biomarkers mapped across priority climate-sensitive
                  diseases
                </h2>
              </div>
              <p className="text-sm text-slate-500 max-w-md">
                Each pathogen exhibits distinct thermal thresholds, hydrological
                triggers, and biological lag intervals between satellite
                observation and clinical case reporting.
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-4">Target Pathogen</th>
                    <th className="py-3.5 px-4">Vector / Pathway</th>
                    <th className="py-3.5 px-4">Satellite Inputs</th>
                    <th className="py-3.5 px-4">Thermal Window (LST)</th>
                    <th className="py-3.5 px-4">Biological Lag</th>
                    <th className="py-3.5 px-4">Preventive EWS Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {PATHOGEN_MATRIX.map((item) => (
                    <tr
                      key={item.pathogen}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-4 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {item.pathogen}
                      </td>
                      <td className="py-4 px-4">{item.vector}</td>
                      <td className="py-4 px-4 font-mono text-xs text-slate-600">
                        {item.satelliteSignals}
                      </td>
                      <td className="py-4 px-4 font-mono text-xs tabular-nums text-slate-800">
                        {item.thermalWindow}
                      </td>
                      <td className="py-4 px-4 font-mono text-xs tabular-nums font-semibold text-teal-700 whitespace-nowrap">
                        {item.lagWindow}
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600">
                        {item.intervention}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECTION 3: Comprehensive 5-Module Demo Platform Architecture */}
        <section
          id="modules"
          className="py-20 bg-slate-50 border-b border-slate-200"
        >
          <div className="max-w-[1440px] mx-auto px-6 space-y-12">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-semibold text-teal-700">
                  Interactive Platform Walkthrough
                </p>
                <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 text-balance">
                  Five integrated modules with ten live analytical sub-screens
                </h2>
                <p className="text-base text-slate-600">
                  Every module runs live in Next.js and Node.js 22 with zero
                  external API keys or environment variable setup—select any
                  module below to launch directly into its live workspace.
                </p>
              </div>
              <Link
                href="/demo"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Open Complete Demo Suite
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {DEMO_MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <Link
                    key={mod.id}
                    href={`/demo?module=${mod.id}`}
                    className={`${mod.span} group bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6 hover:border-teal-600 transition-colors`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-slate-500">
                          Module {mod.index}
                        </span>
                        <Icon className="w-4 h-4 text-teal-700" />
                      </div>
                      <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">
                        {mod.title}
                      </h3>
                      <p className="text-xs font-mono text-slate-500">
                        {mod.submodules}
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {mod.description}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                      Open module workspace
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 4: Intelligent SEO & GEO Concept Provenance — Saqib Masood & VisionTact */}
        <section
          id="provenance"
          className="py-20 bg-white border-b border-slate-200"
        >
          <div className="max-w-[1440px] mx-auto px-6 space-y-10">
            <div className="max-w-3xl space-y-2">
              <p className="text-xs font-semibold text-teal-700">
                Concept Provenance &amp; Spatial Intelligence Stewardship
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                Conceived by Saqib Masood and engineered within VisionTact&apos;s
                Spatial Intelligence lab
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-slate-500">
                    Concept Architect &amp; Founder
                  </div>
                  <h3 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-slate-900">
                    Saqib Masood
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Disease-Outbreak-Mapping was conceived by{" "}
                    <a
                      href="https://saqibmasood.com"
                      target="_blank"
                      rel="noopener"
                      className="font-semibold text-slate-900 underline decoration-teal-600/60 underline-offset-4 hover:text-teal-700"
                    >
                      Saqib Masood
                    </a>
                    , founder, AI product builder, and writer focused on turning
                    research concepts into practical, high-impact operational AI
                    platforms. Through his essays and product-building
                    frameworks at{" "}
                    <a
                      href="https://saqibmasood.com"
                      target="_blank"
                      rel="noopener"
                      className="font-mono text-xs font-medium text-teal-700 hover:underline"
                    >
                      saqibmasood.com
                    </a>
                    , Saqib explores how vertical AI systems, geospatial data
                    pipelines, and human-in-the-loop models transform complex
                    organizational workflows—from public health risk forecasting
                    to enterprise operations.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Essays, AI Product Architecture &amp; Ventures
                  </span>
                  <a
                    href="https://saqibmasood.com"
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-teal-700 whitespace-nowrap shrink-0"
                  >
                    Visit saqibmasood.com
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-slate-500">
                    AI Product Studio, Model Lab &amp; Rights Holder
                  </div>
                  <h3 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-slate-900">
                    VisionTact Spatial Intelligence
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    All intellectual property rights to Disease-Outbreak-Mapping
                    are reserved by{" "}
                    <a
                      href="https://visiontact.com"
                      target="_blank"
                      rel="noopener"
                      className="font-semibold text-slate-900 underline decoration-teal-600/60 underline-offset-4 hover:text-teal-700"
                    >
                      VisionTact
                    </a>
                    , an AI product studio, model lab, and technology consulting
                    firm headquartered in Houston, Texas with global delivery
                    across North America and the Middle East. Within{" "}
                    <a
                      href="https://visiontact.com"
                      target="_blank"
                      rel="noopener"
                      className="font-mono text-xs font-medium text-teal-700 hover:underline"
                    >
                      visiontact.com
                    </a>
                    , VisionTact&apos;s Spatial Intelligence practice delivers
                    geospatial and 3D analytics, predictive modeling, computer
                    vision, and lifecycle model monitoring for smart cities,
                    health networks, and physical operations.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Spatial Intelligence · Predictive AI · Model Lab
                  </span>
                  <a
                    href="https://visiontact.com"
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-teal-700 whitespace-nowrap shrink-0"
                  >
                    Visit visiontact.com
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: GEO-Optimized Knowledge Base & Citation-Ready FAQ */}
        <section id="faq" className="py-20 bg-slate-50 border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-6 space-y-10">
            <div className="space-y-2 text-center">
              <p className="text-xs font-semibold text-teal-700">
                Technical &amp; Research Knowledge Base
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                Frequently asked questions about satellite outbreak risk mapping
              </h2>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
              {GEO_FAQS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={faq.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors"
                    >
                      <span className="text-sm sm:text-base font-semibold text-slate-900">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-teal-700" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Final Conversion Band */}
            <div className="bg-[#050914] text-white rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold">
                  Explore the live 5-module Disease-Outbreak-Mapping studio
                </h3>
                <p className="text-sm text-slate-300">
                  Test bundled or custom CSVs, run the deterministic Random
                  Forest model, inspect spatiotemporal lags, and export GeoJSON
                  risk maps directly in your browser.
                </p>
              </div>
              <Link
                href="/demo"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-cyan-400 rounded-lg hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0"
              >
                Launch Interactive Demo
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Authoritative Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-[1440px] mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <span className="relative w-7 h-7 rounded overflow-hidden border border-slate-200 shrink-0">
              <Image
                src="/images/brand-logo-mark.jpg"
                alt="Disease-Outbreak-Mapping emblem"
                fill
                className="object-cover"
                referrerPolicy="no-referrer"
              />
            </span>
            <div>
              <div className="font-semibold text-slate-900">
                Disease-Outbreak-Mapping
              </div>
              <div className="text-slate-500">
                Satellite &amp; Clinical Geospatial Outbreak Risk Intelligence
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/demo" className="hover:text-slate-900 transition-colors">
              Interactive Demo
            </Link>
            <a
              href="/llms.txt"
              className="hover:text-slate-900 transition-colors font-mono"
            >
              llms.txt
            </a>
            <a
              href="https://saqibmasood.com"
              target="_blank"
              rel="noopener"
              className="hover:text-teal-700 transition-colors"
            >
              Concept by Saqib Masood (saqibmasood.com)
            </a>
            <a
              href="https://visiontact.com"
              target="_blank"
              rel="noopener"
              className="font-medium text-slate-800 hover:text-teal-700 transition-colors"
            >
              © 2026 VisionTact. All rights reserved.
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
