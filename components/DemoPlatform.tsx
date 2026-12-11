"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  Globe,
  Database,
  Activity,
  Cpu,
  Radio,
  Download,
  Play,
  RotateCcw,
  Upload,
  ArrowLeft,
  AlertCircle,
  ArrowUpDown,
} from "lucide-react";
import type { RiskPipelineOutput, RiskRegionResult } from "@/lib/risk-pipeline";
import { EPIDEMIOLOGICAL_SCENARIOS } from "@/lib/scenarios";
import OrbitalEarthGlobe, { type GlobePin } from "./OrbitalEarthGlobe";
import SpatialRiskMap from "./SpatialRiskMap";
import ModelResponseCurve from "./ModelResponseCurve";
import LagCorrelationLab from "./LagCorrelationLab";
import EarlyWarningDispatch from "./EarlyWarningDispatch";

type ModuleId =
  | "observatory"
  | "ingestion"
  | "lag-lab"
  | "model-studio"
  | "dispatch";

interface DemoPlatformProps {
  initialData: RiskPipelineOutput;
}

const MODULES: {
  id: ModuleId;
  code: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "observatory",
    code: "01",
    label: "Orbital Risk Observatory",
    subtitle: "3D Earth · WGS 84 Map",
    icon: Globe,
  },
  {
    id: "ingestion",
    code: "02",
    label: "Satellite & Health Data",
    subtitle: "CSV Editor · Join Audit",
    icon: Database,
  },
  {
    id: "lag-lab",
    code: "03",
    label: "Spatiotemporal Lag Lab",
    subtitle: "Lag Curves · Pathogens",
    icon: Activity,
  },
  {
    id: "model-studio",
    code: "04",
    label: "Random Forest Studio",
    subtitle: "Ensemble · Probability",
    icon: Cpu,
  },
  {
    id: "dispatch",
    code: "05",
    label: "Early Warning & Export",
    subtitle: "Field EWS · GeoJSON",
    icon: Radio,
  },
];

export default function DemoPlatform({ initialData }: DemoPlatformProps) {
  const searchParams = useSearchParams();
  const [activeModule, setActiveModule] = useState<ModuleId>("observatory");

  // Sub-module states
  const [obsSubTab, setObsSubTab] = useState<"globe" | "projection">("globe");
  const [ingSubTab, setIngSubTab] = useState<"env" | "health">("env");
  const [lagSubTab, setLagSubTab] = useState<"explorer" | "matrix">("explorer");
  const [modelSubTab, setModelSubTab] = useState<"tuning" | "curve">("tuning");
  const [dispatchSubTab, setDispatchSubTab] = useState<"planner" | "export">(
    "planner"
  );

  // Scenario & pipeline state
  const [scenarioId, setScenarioId] = useState<string>(
    EPIDEMIOLOGICAL_SCENARIOS[0].id
  );
  const [result, setResult] = useState<RiskPipelineOutput>(initialData);
  const [healthCsv, setHealthCsv] = useState(initialData.healthCsv);
  const [envCsv, setEnvCsv] = useState(initialData.envCsv);
  const [nEstimators, setNEstimators] = useState(
    initialData.summary.nEstimators
  );
  const [randomState, setRandomState] = useState(
    initialData.summary.randomState
  );
  const [maxDepth, setMaxDepth] = useState<number | null>(
    initialData.summary.maxDepth
  );

  const [selectedRegionId, setSelectedRegionId] = useState<number | null>(
    initialData.regions[0]?.region_id ?? null
  );
  const [sortField, setSortField] = useState<
    "region_id" | "env_index" | "cases" | "risk_score"
  >("risk_score");
  const [sortAsc, setSortAsc] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync deep-link ?module=... from landing page
  useEffect(() => {
    const mod = searchParams.get("module") as ModuleId | null;
    if (mod && MODULES.some((m) => m.id === mod)) {
      setActiveModule(mod);
    }
  }, [searchParams]);

  const activeScenario = useMemo(
    () =>
      EPIDEMIOLOGICAL_SCENARIOS.find((s) => s.id === scenarioId) ??
      EPIDEMIOLOGICAL_SCENARIOS[0],
    [scenarioId]
  );

  const globePins: GlobePin[] = useMemo(
    () =>
      result.regions.map((r) => ({
        id: String(r.region_id),
        label: `Region ${r.region_id}`,
        sublabel: `${activeScenario.pathogen} · ${r.cases} cases`,
        lat: r.lat,
        lon: r.lon,
        riskScore: r.risk_score,
        ndvi: r.env_index,
        lstCelsius: activeScenario.avgLstCelsius,
        precipMm: activeScenario.avgPrecipMm,
      })),
    [result.regions, activeScenario]
  );

  const meanEnvIndex = useMemo(() => {
    if (result.regions.length === 0) return 0;
    return (
      result.regions.reduce((acc, r) => acc + r.env_index, 0) /
      result.regions.length
    );
  }, [result.regions]);

  const sortedRegions = useMemo(() => {
    const copy = [...result.regions];
    copy.sort((a, b) => {
      const diff = a[sortField] - b[sortField];
      return sortAsc ? diff : -diff;
    });
    return copy;
  }, [result.regions, sortField, sortAsc]);

  const runPipeline = async (override?: {
    health?: string;
    env?: string;
    estimators?: number;
    seed?: number;
    depth?: number | null;
  }) => {
    setIsRunning(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/risk-mapping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          healthCsv: override?.health ?? healthCsv,
          envCsv: override?.env ?? envCsv,
          nEstimators: override?.estimators ?? nEstimators,
          randomState: override?.seed ?? randomState,
          maxDepth:
            override && "depth" in override ? override.depth : maxDepth,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Pipeline execution failed.");
      }
      setResult(data as RiskPipelineOutput);
      if (
        !data.regions.some(
          (r: RiskRegionResult) => r.region_id === selectedRegionId
        )
      ) {
        setSelectedRegionId(data.regions[0]?.region_id ?? null);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to run risk pipeline."
      );
    } finally {
      setIsRunning(false);
    }
  };

  const handleSelectScenario = async (newId: string) => {
    const found = EPIDEMIOLOGICAL_SCENARIOS.find((s) => s.id === newId);
    if (!found) return;
    setScenarioId(found.id);
    setHealthCsv(found.healthCsv);
    setEnvCsv(found.envCsv);
    await runPipeline({
      health: found.healthCsv,
      env: found.envCsv,
      estimators: nEstimators,
      seed: randomState,
      depth: maxDepth,
    });
  };

  const handleResetScenario = async () => {
    setHealthCsv(activeScenario.healthCsv);
    setEnvCsv(activeScenario.envCsv);
    setNEstimators(10);
    setRandomState(0);
    setMaxDepth(null);
    await runPipeline({
      health: activeScenario.healthCsv,
      env: activeScenario.envCsv,
      estimators: 10,
      seed: 0,
      depth: null,
    });
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      if (ingSubTab === "health") {
        setHealthCsv(content.trim());
      } else {
        setEnvCsv(content.trim());
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleDownloadGeoJson = () => {
    const blob = new Blob([JSON.stringify(result.geojson, null, 2)], {
      type: "application/geo+json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeScenario.id}_risk_map.geojson`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSort = (
    field: "region_id" | "env_index" | "cases" | "risk_score"
  ) => {
    if (sortField === field) {
      setSortAsc((p) => !p);
    } else {
      setSortField(field);
      setSortAsc(field === "region_id");
    }
  };

  const { summary } = result;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#050914] text-white border-b border-slate-800">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-white whitespace-nowrap shrink-0"
            >
              <span className="relative w-7 h-7 rounded overflow-hidden border border-slate-700 shrink-0">
                <Image
                  src="/images/brand-logo-mark.jpg"
                  alt="Disease-Outbreak-Mapping logo"
                  fill
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </span>
              <span className="font-[family-name:var(--font-display)] text-sm sm:text-base font-semibold tracking-tight">
                Disease-Outbreak-Mapping
              </span>
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-5 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Landing Page
            </Link>
            <label htmlFor="global-scenario-select" className="sr-only">
              Active Epidemiological Basin Scenario
            </label>
            <select
              id="global-scenario-select"
              value={scenarioId}
              onChange={(e) => handleSelectScenario(e.target.value)}
              className="h-8 px-3 rounded-md bg-slate-900 border border-slate-700 text-slate-100 text-xs font-medium focus:outline-none focus:border-cyan-400"
            >
              {EPIDEMIOLOGICAL_SCENARIOS.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadGeoJson}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 rounded-md hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download GeoJSON
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 space-y-6">
        {/* Mobile Scenario Switcher */}
        <div className="md:hidden flex items-center gap-2">
          <select
            aria-label="Select scenario"
            value={scenarioId}
            onChange={(e) => handleSelectScenario(e.target.value)}
            className="flex-1 h-9 px-3 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-900"
          >
            {EPIDEMIOLOGICAL_SCENARIOS.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.name}
              </option>
            ))}
          </select>
        </div>

        {/* 4-Column Empirical Summary Telemetry Strip */}
        <section
          aria-label="Active scenario metrics"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Joined Regions</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
                {summary.regionCount}
              </span>
              <span className="text-xs font-mono text-slate-500">districts</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1">
              {activeScenario.pathogen} · NDVI {summary.envMin.toFixed(2)}–
              {summary.envMax.toFixed(2)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Mean Case Threshold</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
                {summary.casesMean.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-500">cases</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1">
              Min {summary.casesMin} · Max {summary.casesMax} reported
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">High-Risk Districts</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-mono font-semibold tabular-nums text-rose-700">
                {summary.highRiskCount}
              </span>
              <span className="text-xs font-mono text-slate-500">
                / {summary.regionCount}
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1">
              Accuracy {(summary.trainingAccuracy * 100).toFixed(1)}% · Brier{" "}
              {summary.brierScore.toFixed(3)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Mean Outbreak Score</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-mono font-semibold tabular-nums text-teal-700">
                {summary.meanRiskScore.toFixed(3)}
              </span>
              <span className="text-xs font-mono text-slate-500">P(high)</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1">
              {summary.nEstimators} trees · seed {summary.randomState}
            </div>
          </div>
        </section>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Main 5-Module Split Architecture */}
        <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
          {/* Left Module Navigation Rail */}
          <aside className="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5">
            <div className="px-3 py-2 border-b border-slate-100">
              <div className="text-xs font-semibold text-slate-900">
                Analysis Modules
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                5 modules · 10 interactive screens
              </div>
            </div>

            <nav aria-label="Demo modules" className="space-y-1 pt-1">
              {MODULES.map((mod) => {
                const Icon = mod.icon;
                const isActive = activeModule === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveModule(mod.id)}
                    className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                      isActive
                        ? "bg-slate-900 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        isActive ? "text-cyan-400" : "text-slate-500"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {mod.code}. {mod.label}
                      </div>
                      <div
                        className={`text-[11px] truncate ${
                          isActive ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {mod.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 mt-2 border-t border-slate-200 px-2 space-y-2">
              <button
                type="button"
                onClick={() => runPipeline()}
                disabled={isRunning}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-60 transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                {isRunning ? "Running RF Model..." : "Run Pipeline"}
              </button>
              <button
                type="button"
                onClick={handleResetScenario}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Scenario Defaults
              </button>
            </div>
          </aside>

          {/* Right Active Module Workspace */}
          <main className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 min-w-0">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-5"
            >
              {/* MODULE 01: ORBITAL RISK OBSERVATORY */}
              {activeModule === "observatory" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                      <button
                        type="button"
                        onClick={() => setObsSubTab("globe")}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          obsSubTab === "globe"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        1A. 3D Orbital Earth Globe
                      </button>
                      <button
                        type="button"
                        onClick={() => setObsSubTab("projection")}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          obsSubTab === "projection"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        1B. WGS 84 Spatial Risk Projection
                      </button>
                    </div>
                    <span className="text-xs text-slate-500">
                      {activeScenario.satelliteSources.join(" · ")}
                    </span>
                  </div>

                  {obsSubTab === "globe" ? (
                    <div className="space-y-4">
                      <OrbitalEarthGlobe
                        pins={globePins}
                        selectedPinId={
                          selectedRegionId !== null
                            ? String(selectedRegionId)
                            : null
                        }
                        onSelectPin={(pin) =>
                          setSelectedRegionId(Number(pin.id))
                        }
                        heightClass="h-[480px] sm:h-[520px]"
                      />
                      <p className="text-xs text-slate-500">
                        Active pins reflect real-time outputs from the Random
                        Forest model for{" "}
                        <strong className="text-slate-800">
                          {activeScenario.name}
                        </strong>
                        . Switch layers in the bottom dock or click a beacon to
                        focus the camera.
                      </p>
                    </div>
                  ) : (
                    <SpatialRiskMap
                      regions={result.regions}
                      selectedRegionId={selectedRegionId}
                      onSelectRegion={setSelectedRegionId}
                      casesMean={summary.casesMean}
                    />
                  )}
                </div>
              )}

              {/* MODULE 02: SATELLITE & HEALTH DATA INGESTION */}
              {activeModule === "ingestion" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                      <button
                        type="button"
                        onClick={() => setIngSubTab("env")}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          ingSubTab === "env"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        2A. Satellite Environmental CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => setIngSubTab("health")}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          ingSubTab === "health"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        2B. Clinical Registry &amp; Join Audit
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100 transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload {ingSubTab === "env" ? "Env" : "Health"} CSV
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleCsvUpload}
                        className="hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-slate-900">
                          {ingSubTab === "env"
                            ? "Environmental Zonal Statistics (env_index, lat, lon)"
                            : "Clinical Surveillance Records (region_id, lat, lon, cases)"}
                        </h2>
                        <span className="text-[11px] font-mono text-slate-500">
                          {ingSubTab === "env"
                            ? `${summary.envRowCount} rows`
                            : `${summary.healthRowCount} rows`}
                        </span>
                      </div>

                      <textarea
                        aria-label="CSV Dataset Editor"
                        value={ingSubTab === "env" ? envCsv : healthCsv}
                        onChange={(e) =>
                          ingSubTab === "env"
                            ? setEnvCsv(e.target.value)
                            : setHealthCsv(e.target.value)
                        }
                        rows={12}
                        spellCheck={false}
                        className="w-full p-3.5 rounded-lg border border-slate-300 bg-slate-50 font-mono text-xs leading-relaxed text-slate-800 focus:outline-none focus:bg-white focus:border-teal-700 resize-y"
                      />

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-500">
                          Edit any row directly and recompute to propagate
                          changes across all 5 modules.
                        </span>
                        <button
                          type="button"
                          onClick={() => runPipeline()}
                          disabled={isRunning}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Validate &amp; Re-Run
                        </button>
                      </div>
                    </div>

                    {/* Inner-Join Diagnostic Card */}
                    <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-4">
                      <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2">
                        Schema &amp; Inner-Join Integrity Audit
                      </h3>
                      <dl className="space-y-3 text-xs">
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Join Key</dt>
                          <dd className="font-mono font-semibold text-slate-900">
                            region_id (INNER JOIN)
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Health Records</dt>
                          <dd className="font-mono tabular-nums text-slate-900">
                            {summary.healthRowCount} rows
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-500">
                            Satellite Env Records
                          </dt>
                          <dd className="font-mono tabular-nums text-slate-900">
                            {summary.envRowCount} rows
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-500">
                            Matched Modeling Rows
                          </dt>
                          <dd className="font-mono tabular-nums font-semibold text-teal-700">
                            {summary.regionCount} matched
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Unmatched Keys</dt>
                          <dd className="font-mono tabular-nums text-slate-700">
                            {summary.unmatchedRegionIds.length === 0
                              ? "0 (100% integrity)"
                              : summary.unmatchedRegionIds.join(", ")}
                          </dd>
                        </div>
                      </dl>

                      <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 leading-relaxed">
                        <strong>Active Satellite Provenance:</strong>{" "}
                        {activeScenario.satelliteSources.join(", ")}. Target
                        label is dynamically derived as{" "}
                        <span className="font-mono text-slate-900">
                          cases &gt; {summary.casesMean.toFixed(2)}
                        </span>
                        .
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 03: SPATIOTEMPORAL LAG & CORRELATION LAB */}
              {activeModule === "lag-lab" && (
                <LagCorrelationLab
                  scenario={activeScenario}
                  activeSubTab={lagSubTab}
                  onChangeSubTab={setLagSubTab}
                  meanEnvIndex={meanEnvIndex}
                />
              )}

              {/* MODULE 04: RANDOM FOREST MODEL STUDIO */}
              {activeModule === "model-studio" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                      <button
                        type="button"
                        onClick={() => setModelSubTab("tuning")}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          modelSubTab === "tuning"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        4A. Ensemble Tuning &amp; Confusion Matrix
                      </button>
                      <button
                        type="button"
                        onClick={() => setModelSubTab("curve")}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          modelSubTab === "curve"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        4B. Probability Curve &amp; Prediction Audit
                      </button>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      Gini CART Bagging · {summary.nEstimators} estimators
                    </span>
                  </div>

                  {modelSubTab === "tuning" ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      {/* Hyperparameter Controls */}
                      <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-5">
                        <h3 className="text-sm font-semibold text-slate-900">
                          Hyperparameter Configuration
                        </h3>

                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <label
                              htmlFor="rf-trees-slider"
                              className="font-medium text-slate-700"
                            >
                              n_estimators (Decision Trees)
                            </label>
                            <span className="font-mono font-semibold tabular-nums text-slate-900">
                              {nEstimators}
                            </span>
                          </div>
                          <input
                            id="rf-trees-slider"
                            type="range"
                            min={1}
                            max={100}
                            value={nEstimators}
                            onChange={(e) =>
                              setNEstimators(Number(e.target.value))
                            }
                            className="w-full accent-teal-700 cursor-pointer"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label
                              htmlFor="rf-seed-input"
                              className="block text-xs font-medium text-slate-700"
                            >
                              random_state
                            </label>
                            <input
                              id="rf-seed-input"
                              type="number"
                              min={0}
                              max={9999}
                              value={randomState}
                              onChange={(e) =>
                                setRandomState(Number(e.target.value) || 0)
                              }
                              className="w-full h-9 px-2.5 rounded-md border border-slate-300 bg-white font-mono text-xs text-slate-900"
                            />
                          </div>

                          <div className="space-y-1">
                            <label
                              htmlFor="rf-depth-select"
                              className="block text-xs font-medium text-slate-700"
                            >
                              max_depth
                            </label>
                            <select
                              id="rf-depth-select"
                              value={
                                maxDepth === null ? "auto" : String(maxDepth)
                              }
                              onChange={(e) =>
                                setMaxDepth(
                                  e.target.value === "auto"
                                    ? null
                                    : Number(e.target.value)
                                )
                              }
                              className="w-full h-9 px-2.5 rounded-md border border-slate-300 bg-white font-mono text-xs text-slate-900"
                            >
                              <option value="auto">Unlimited</option>
                              <option value="1">1 (Stump)</option>
                              <option value="2">2</option>
                              <option value="3">3</option>
                              <option value="5">5</option>
                            </select>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => runPipeline()}
                          disabled={isRunning}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60"
                        >
                          <Play className="w-3.5 h-3.5" />
                          {isRunning
                            ? "Retraining Forest..."
                            : "Retrain Random Forest"}
                        </button>
                      </div>

                      {/* Confusion Matrix & Evaluation Diagnostics */}
                      <div className="lg:col-span-7 space-y-4">
                        <div className="grid grid-cols-3 gap-3">
                          <div className="p-3.5 border border-slate-200 rounded-lg">
                            <div className="text-[11px] text-slate-500">
                              Precision
                            </div>
                            <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                              {(summary.precision * 100).toFixed(1)}%
                            </div>
                          </div>
                          <div className="p-3.5 border border-slate-200 rounded-lg">
                            <div className="text-[11px] text-slate-500">
                              Recall (Sensitivity)
                            </div>
                            <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                              {(summary.recall * 100).toFixed(1)}%
                            </div>
                          </div>
                          <div className="p-3.5 border border-slate-200 rounded-lg">
                            <div className="text-[11px] text-slate-500">
                              Brier Score
                            </div>
                            <div className="text-xl font-mono font-semibold tabular-nums text-teal-700 mt-0.5">
                              {summary.brierScore.toFixed(4)}
                            </div>
                          </div>
                        </div>

                        <div className="border border-slate-200 rounded-lg p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-semibold text-slate-900">
                              2×2 Classification Confusion Matrix
                            </h4>
                            {summary.primarySplitThreshold !== null && (
                              <span className="text-[11px] font-mono text-slate-500">
                                Avg Root Split: env_index ={" "}
                                {summary.primarySplitThreshold.toFixed(3)}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-3 font-mono tabular-nums text-center">
                            <div className="p-4 rounded-md bg-teal-50 border border-teal-200">
                              <div className="text-[11px] font-sans text-teal-800">
                                True Positive (High Risk Detected)
                              </div>
                              <div className="text-2xl font-bold text-teal-900 mt-1">
                                {summary.confusionMatrix.tp}
                              </div>
                            </div>
                            <div className="p-4 rounded-md bg-amber-50 border border-amber-200">
                              <div className="text-[11px] font-sans text-amber-800">
                                False Positive (Over-Alert)
                              </div>
                              <div className="text-2xl font-bold text-amber-900 mt-1">
                                {summary.confusionMatrix.fp}
                              </div>
                            </div>
                            <div className="p-4 rounded-md bg-rose-50 border border-rose-200">
                              <div className="text-[11px] font-sans text-rose-800">
                                False Negative (Missed Surge)
                              </div>
                              <div className="text-2xl font-bold text-rose-900 mt-1">
                                {summary.confusionMatrix.fn}
                              </div>
                            </div>
                            <div className="p-4 rounded-md bg-slate-100 border border-slate-200">
                              <div className="text-[11px] font-sans text-slate-700">
                                True Negative (Baseline Confirmed)
                              </div>
                              <div className="text-2xl font-bold text-slate-900 mt-1">
                                {summary.confusionMatrix.tn}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <ModelResponseCurve
                        decisionCurve={result.decisionCurve}
                        regions={result.regions}
                        casesMean={summary.casesMean}
                        primarySplitThreshold={summary.primarySplitThreshold}
                      />

                      <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 font-medium text-slate-600">
                              <th className="py-2.5 px-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("region_id")}
                                  className="inline-flex items-center gap-1 hover:text-slate-900"
                                >
                                  Region ID <ArrowUpDown className="w-3 h-3" />
                                </button>
                              </th>
                              <th className="py-2.5 px-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("env_index")}
                                  className="inline-flex items-center gap-1 hover:text-slate-900"
                                >
                                  Env Index <ArrowUpDown className="w-3 h-3" />
                                </button>
                              </th>
                              <th className="py-2.5 px-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("cases")}
                                  className="inline-flex items-center gap-1 hover:text-slate-900"
                                >
                                  Cases <ArrowUpDown className="w-3 h-3" />
                                </button>
                              </th>
                              <th className="py-2.5 px-3">Target (&gt;Mean)</th>
                              <th className="py-2.5 px-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("risk_score")}
                                  className="inline-flex items-center gap-1 hover:text-slate-900"
                                >
                                  Risk Score <ArrowUpDown className="w-3 h-3" />
                                </button>
                              </th>
                              <th className="py-2.5 px-3">Risk Level</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                            {sortedRegions.map((row) => (
                              <tr key={row.region_id} className="hover:bg-slate-50">
                                <td className="py-2.5 px-3 font-semibold text-slate-900">
                                  {row.region_id}
                                </td>
                                <td className="py-2.5 px-3">
                                  {row.env_index.toFixed(2)}
                                </td>
                                <td className="py-2.5 px-3">{row.cases}</td>
                                <td className="py-2.5 px-3 font-sans">
                                  {row.above_mean ? "Yes" : "No"}
                                </td>
                                <td className="py-2.5 px-3 font-semibold">
                                  {row.risk_score.toFixed(4)}
                                </td>
                                <td
                                  className={`py-2.5 px-3 font-sans font-semibold ${
                                    row.risk_level === "High"
                                      ? "text-rose-700"
                                      : row.risk_level === "Moderate"
                                        ? "text-amber-700"
                                        : "text-teal-700"
                                  }`}
                                >
                                  {row.risk_level}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MODULE 05: EARLY WARNING DISPATCH & GEOJSON EXPORT */}
              {activeModule === "dispatch" && (
                <EarlyWarningDispatch
                  result={result}
                  scenario={activeScenario}
                  activeSubTab={dispatchSubTab}
                  onChangeSubTab={setDispatchSubTab}
                  onDownloadGeoJson={handleDownloadGeoJson}
                />
              )}
            </motion.div>
          </main>
        </div>
      </div>

      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            Disease-Outbreak-Mapping Interactive Studio · Node.js 22 &amp;
            Next.js 15
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://saqibmasood.com"
              target="_blank"
              rel="noopener"
              className="hover:text-teal-700 transition-colors"
            >
              Concept by Saqib Masood
            </a>
            <a
              href="https://visiontact.com"
              target="_blank"
              rel="noopener"
              className="font-medium text-slate-700 hover:text-teal-700 transition-colors"
            >
              © 2026 VisionTact. All rights reserved.
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
